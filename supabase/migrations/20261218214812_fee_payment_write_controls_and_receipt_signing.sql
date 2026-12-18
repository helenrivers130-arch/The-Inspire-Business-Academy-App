ALTER TABLE public.fee_payments
  ADD COLUMN IF NOT EXISTS installment_id uuid REFERENCES public.fee_installments(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS installment_label text,
  ADD COLUMN IF NOT EXISTS verification_nonce text,
  ADD COLUMN IF NOT EXISTS verification_hash text;

ALTER TABLE public.fee_installments
  ADD COLUMN IF NOT EXISTS paid_amount numeric(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS paid_at timestamptz;

CREATE SEQUENCE IF NOT EXISTS public.fee_receipt_seq START 1;

CREATE UNIQUE INDEX IF NOT EXISTS fee_payments_verification_nonce_key
  ON public.fee_payments (verification_nonce)
  WHERE verification_nonce IS NOT NULL;

DROP POLICY IF EXISTS fee_payments_admin_manage ON public.fee_payments;

CREATE POLICY fee_payments_super_admin_insert
  ON public.fee_payments FOR INSERT TO authenticated
  WITH CHECK (private.has_role('super_admin'));

CREATE POLICY fee_payments_batch_admin_insert
  ON public.fee_payments FOR INSERT TO authenticated
  WITH CHECK (
    private.has_role('batch_admin')
    AND recorded_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = fee_payments.student_id
        AND s.batch_id = private.assigned_batch_id()
    )
  );

CREATE POLICY fee_payments_super_admin_update
  ON public.fee_payments FOR UPDATE TO authenticated
  USING (private.has_role('super_admin'))
  WITH CHECK (private.has_role('super_admin'));

REVOKE DELETE ON public.fee_payments FROM anon, authenticated, public;
GRANT SELECT, INSERT, UPDATE ON public.fee_payments TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.fee_receipt_seq TO authenticated;

CREATE OR REPLACE FUNCTION private.prepare_fee_payment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public, private, extensions
AS $$
DECLARE
  v_batch_id uuid;
  v_account public.student_fee_accounts%ROWTYPE;
  v_total_due numeric(12,2);
  v_total_paid numeric(12,2);
  v_installment public.fee_installments%ROWTYPE;
  v_installment_remaining numeric(12,2);
  v_hash_input text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authenticated admin session required.' USING ERRCODE = '42501';
  END IF;
  IF NOT (private.has_role('super_admin') OR private.has_role('batch_admin')) THEN
    RAISE EXCEPTION 'Admin permission required.' USING ERRCODE = '42501';
  END IF;
  IF NEW.amount IS NULL OR NEW.amount <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be greater than zero.' USING ERRCODE = '22023';
  END IF;
  IF NEW.payment_method NOT IN ('cash', 'bank_transfer', 'jazzcash', 'easypaisa') THEN
    RAISE EXCEPTION 'Unsupported payment method.' USING ERRCODE = '22023';
  END IF;

  SELECT s.batch_id INTO v_batch_id
  FROM public.students s WHERE s.id = NEW.student_id;
  IF v_batch_id IS NULL THEN
    RAISE EXCEPTION 'Student record not found.' USING ERRCODE = '22023';
  END IF;
  IF private.has_role('batch_admin')
     AND NOT private.has_role('super_admin')
     AND v_batch_id IS DISTINCT FROM private.assigned_batch_id() THEN
    RAISE EXCEPTION 'Student is outside the assigned batch.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_account
  FROM public.student_fee_accounts fa
  WHERE fa.id = NEW.fee_account_id AND fa.student_id = NEW.student_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Fee account does not match the selected student.' USING ERRCODE = '22023';
  END IF;

  v_total_due := v_account.total_fee
    + CASE WHEN NOT v_account.fee_includes_admission THEN v_account.admission_fee ELSE 0 END
    + v_account.adjustment_total;
  SELECT COALESCE(SUM(fp.amount), 0) INTO v_total_paid
  FROM public.fee_payments fp
  WHERE fp.student_id = NEW.student_id AND fp.reversed_at IS NULL;
  IF NEW.amount > GREATEST(0, v_total_due - v_total_paid) + 0.005 THEN
    RAISE EXCEPTION 'Payment exceeds the remaining fee balance.' USING ERRCODE = '22023';
  END IF;

  IF NEW.installment_id IS NOT NULL THEN
    SELECT * INTO v_installment
    FROM public.fee_installments fi
    WHERE fi.id = NEW.installment_id AND fi.fee_account_id = v_account.id
    FOR UPDATE;
    IF NOT FOUND OR v_installment.status = 'waived' THEN
      RAISE EXCEPTION 'Selected installment is not payable.' USING ERRCODE = '22023';
    END IF;
    v_installment_remaining := GREATEST(0, v_installment.amount_due - COALESCE(v_installment.paid_amount, 0));
    IF NEW.amount > v_installment_remaining + 0.005 THEN
      RAISE EXCEPTION 'Payment exceeds the selected installment balance.' USING ERRCODE = '22023';
    END IF;
    NEW.installment_label := COALESCE(NULLIF(BTRIM(NEW.installment_label), ''), 'Installment ' || v_installment.installment_number::text);
  ELSE
    NEW.installment_label := COALESCE(NULLIF(BTRIM(NEW.installment_label), ''), 'General payment');
  END IF;

  IF NEW.paid_at IS NULL THEN NEW.paid_at := now(); END IF;
  NEW.recorded_by := auth.uid();
  NEW.receipt_number := 'IBA-RCP-' ||
    to_char(NEW.paid_at AT TIME ZONE 'Asia/Karachi', 'YYYY') || '-' ||
    lpad(nextval('public.fee_receipt_seq')::text, 6, '0');
  NEW.verification_nonce := gen_random_uuid()::text;
  v_hash_input := concat_ws(
    '|', NEW.verification_nonce, NEW.receipt_number, NEW.student_id::text,
    to_char(NEW.amount, 'FM999999999999990.00'),
    to_char(NEW.paid_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US')
  );
  NEW.verification_hash := encode(extensions.digest(convert_to(v_hash_input, 'UTF8'), 'sha256'), 'hex');
  NEW.reversed_at := NULL;
  NEW.reversal_reason := NULL;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION private.sync_fee_installment_on_payment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public, private
AS $$
DECLARE
  v_installment public.fee_installments%ROWTYPE;
  v_paid numeric(12,2);
BEGIN
  IF NEW.installment_id IS NULL THEN RETURN NEW; END IF;
  SELECT * INTO v_installment FROM public.fee_installments WHERE id = NEW.installment_id FOR UPDATE;
  v_paid := COALESCE(v_installment.paid_amount, 0) + NEW.amount;
  UPDATE public.fee_installments
  SET paid_amount = v_paid,
      status = CASE WHEN v_paid + 0.005 >= amount_due THEN 'paid' ELSE 'partial' END,
      paid_at = CASE WHEN v_paid + 0.005 >= amount_due THEN NEW.paid_at ELSE NULL END,
      updated_at = now()
  WHERE id = NEW.installment_id;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION private.guard_fee_payment_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public, private
AS $$
DECLARE
  v_installment public.fee_installments%ROWTYPE;
  v_paid numeric(12,2);
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
    OR NEW.fee_account_id IS DISTINCT FROM OLD.fee_account_id
    OR NEW.student_id IS DISTINCT FROM OLD.student_id
    OR NEW.amount IS DISTINCT FROM OLD.amount
    OR NEW.paid_at IS DISTINCT FROM OLD.paid_at
    OR NEW.payment_method IS DISTINCT FROM OLD.payment_method
    OR NEW.reference IS DISTINCT FROM OLD.reference
    OR NEW.receipt_number IS DISTINCT FROM OLD.receipt_number
    OR NEW.recorded_by IS DISTINCT FROM OLD.recorded_by
    OR NEW.notes IS DISTINCT FROM OLD.notes
    OR NEW.installment_id IS DISTINCT FROM OLD.installment_id
    OR NEW.installment_label IS DISTINCT FROM OLD.installment_label
    OR NEW.verification_nonce IS DISTINCT FROM OLD.verification_nonce
    OR NEW.verification_hash IS DISTINCT FROM OLD.verification_hash THEN
    RAISE EXCEPTION 'Fee receipts are immutable; use the reversal workflow.' USING ERRCODE = '42501';
  END IF;
  IF OLD.reversed_at IS NOT NULL THEN
    RAISE EXCEPTION 'A reversed fee payment cannot be changed again.' USING ERRCODE = '42501';
  END IF;
  IF NEW.reversed_at IS NULL OR NULLIF(BTRIM(NEW.reversal_reason), '') IS NULL THEN
    RAISE EXCEPTION 'A reversal timestamp and reason are required.' USING ERRCODE = '22023';
  END IF;
  IF NOT private.has_role('super_admin') THEN
    RAISE EXCEPTION 'Only the Super Admin can reverse a fee payment.' USING ERRCODE = '42501';
  END IF;
  IF OLD.installment_id IS NOT NULL THEN
    SELECT * INTO v_installment FROM public.fee_installments WHERE id = OLD.installment_id FOR UPDATE;
    IF FOUND AND v_installment.status <> 'waived' THEN
      v_paid := GREATEST(0, COALESCE(v_installment.paid_amount, 0) - OLD.amount);
      UPDATE public.fee_installments
      SET paid_amount = v_paid,
          status = CASE WHEN v_paid <= 0 THEN 'scheduled' ELSE 'partial' END,
          paid_at = NULL,
          updated_at = now()
      WHERE id = OLD.installment_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS fee_payments_prepare_insert ON public.fee_payments;
CREATE TRIGGER fee_payments_prepare_insert
  BEFORE INSERT ON public.fee_payments
  FOR EACH ROW EXECUTE FUNCTION private.prepare_fee_payment();
DROP TRIGGER IF EXISTS fee_payments_sync_installment ON public.fee_payments;
CREATE TRIGGER fee_payments_sync_installment
  AFTER INSERT ON public.fee_payments
  FOR EACH ROW EXECUTE FUNCTION private.sync_fee_installment_on_payment();
DROP TRIGGER IF EXISTS fee_payments_guard_update ON public.fee_payments;
CREATE TRIGGER fee_payments_guard_update
  BEFORE UPDATE ON public.fee_payments
  FOR EACH ROW EXECUTE FUNCTION private.guard_fee_payment_update();

GRANT EXECUTE ON FUNCTION private.prepare_fee_payment() TO authenticated;
GRANT EXECUTE ON FUNCTION private.sync_fee_installment_on_payment() TO authenticated;
GRANT EXECUTE ON FUNCTION private.guard_fee_payment_update() TO authenticated;
