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
  IF NEW.reversed_by IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Reversal actor must match the authenticated user.' USING ERRCODE = '42501';
  END IF;
  IF NEW.reversed_at > now() + interval '1 minute' THEN
    RAISE EXCEPTION 'Reversal timestamp cannot be in the future.' USING ERRCODE = '22023';
  END IF;
  IF char_length(NEW.reversal_reason) > 500 THEN
    RAISE EXCEPTION 'Reversal reason is too long.' USING ERRCODE = '22023';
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

REVOKE EXECUTE ON FUNCTION private.guard_fee_payment_update() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.guard_fee_payment_update() TO authenticated;
