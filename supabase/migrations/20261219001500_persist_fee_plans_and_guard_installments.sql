CREATE OR REPLACE FUNCTION public.save_student_fee_plan(
  p_student_id uuid,
  p_gross_fee numeric,
  p_discount_amount numeric,
  p_discount_note text,
  p_net_payable numeric,
  p_plan_type text,
  p_reminders_active boolean,
  p_rows jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $$
DECLARE
  v_account public.student_fee_accounts%ROWTYPE;
  v_batch_id uuid;
  v_rows_total numeric(12,2);
  v_row jsonb;
  v_number integer := 0;
  v_amount numeric(12,2);
  v_due_date date;
  v_status text;
BEGIN
  IF auth.uid() IS NULL OR NOT (private.has_role('super_admin') OR private.has_role('batch_admin')) THEN
    RAISE EXCEPTION 'Admin permission required.' USING ERRCODE = '42501';
  END IF;
  IF p_gross_fee IS NULL OR p_gross_fee <= 0
     OR p_discount_amount IS NULL OR p_discount_amount < 0
     OR p_discount_amount > p_gross_fee
     OR p_net_payable IS NULL
     OR abs((p_gross_fee - p_discount_amount) - p_net_payable) > 0.01 THEN
    RAISE EXCEPTION 'Fee and discount totals are invalid.' USING ERRCODE = '22023';
  END IF;
  IF p_plan_type IS NULL OR p_plan_type NOT IN ('6_month_monthly','2_part_split','3_part_split','custom') THEN
    RAISE EXCEPTION 'Invalid installment plan type.' USING ERRCODE = '22023';
  END IF;
  IF jsonb_typeof(p_rows) <> 'array' OR jsonb_array_length(p_rows) NOT BETWEEN 1 AND 24 THEN
    RAISE EXCEPTION 'An installment plan must contain between 1 and 24 rows.' USING ERRCODE = '22023';
  END IF;

  SELECT s.batch_id INTO v_batch_id FROM public.students s WHERE s.id = p_student_id;
  IF v_batch_id IS NULL THEN
    RAISE EXCEPTION 'Student record not found.' USING ERRCODE = '22023';
  END IF;
  IF private.has_role('batch_admin') AND NOT private.has_role('super_admin')
     AND v_batch_id IS DISTINCT FROM private.assigned_batch_id() THEN
    RAISE EXCEPTION 'Student is outside the assigned batch.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_account
  FROM public.student_fee_accounts fa
  WHERE fa.student_id = p_student_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Student fee account not found.' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.fee_payments fp
    WHERE fp.fee_account_id = v_account.id AND fp.reversed_at IS NULL
  ) THEN
    RAISE EXCEPTION 'An installment plan cannot be replaced after a payment has been recorded. Reverse or reconcile payments first.' USING ERRCODE = 'P0001';
  END IF;

  SELECT COALESCE(SUM((value->>'amount')::numeric), 0)
  INTO v_rows_total
  FROM jsonb_array_elements(p_rows) AS rows(value);
  IF abs(v_rows_total - p_net_payable) > 0.01 THEN
    RAISE EXCEPTION 'Installment amounts must equal the net payable fee.' USING ERRCODE = '22023';
  END IF;

  DELETE FROM public.fee_installments WHERE fee_account_id = v_account.id;
  UPDATE public.student_fee_accounts
  SET total_fee = p_net_payable,
      discount_total = p_discount_amount,
      discount_note = NULLIF(BTRIM(COALESCE(p_discount_note, '')), ''),
      duration_months = jsonb_array_length(p_rows),
      installment_amount = ROUND(v_rows_total / jsonb_array_length(p_rows), 2),
      plan_type = p_plan_type,
      reminders_active = COALESCE(p_reminders_active, false),
      updated_at = now()
  WHERE id = v_account.id;

  FOR v_row IN SELECT value FROM jsonb_array_elements(p_rows) AS rows(value) LOOP
    v_number := v_number + 1;
    v_amount := (v_row->>'amount')::numeric;
    v_due_date := (v_row->>'dueDate')::date;
    v_status := COALESCE(v_row->>'status', 'pending');
    IF v_amount IS NULL OR v_amount <= 0 OR v_due_date IS NULL OR v_status NOT IN ('pending','waived') THEN
      RAISE EXCEPTION 'Installment row % is invalid. Paid status must come from a recorded receipt.', v_number USING ERRCODE = '22023';
    END IF;
    INSERT INTO public.fee_installments (
      fee_account_id, installment_number, due_date, amount_due, status, paid_amount, paid_at
    ) VALUES (
      v_account.id, v_number, v_due_date, v_amount,
      CASE WHEN v_status = 'waived' THEN 'waived' ELSE 'scheduled' END,
      0, NULL
    );
  END LOOP;

  RETURN v_account.id;
END;
$$;

REVOKE ALL ON FUNCTION public.save_student_fee_plan(uuid,numeric,numeric,text,numeric,text,boolean,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_student_fee_plan(uuid,numeric,numeric,text,numeric,text,boolean,jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION private.guard_fee_installment_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $$
BEGIN
  -- Internal payment/reversal triggers update paid_amount and status atomically.
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;
  IF NEW.id IS DISTINCT FROM OLD.id
    OR NEW.fee_account_id IS DISTINCT FROM OLD.fee_account_id
    OR NEW.installment_number IS DISTINCT FROM OLD.installment_number
    OR NEW.due_date IS DISTINCT FROM OLD.due_date
    OR NEW.amount_due IS DISTINCT FROM OLD.amount_due
    OR NEW.paid_amount IS DISTINCT FROM OLD.paid_amount
    OR NEW.paid_at IS DISTINCT FROM OLD.paid_at THEN
    RAISE EXCEPTION 'Installment financial values are controlled by the fee plan and payment ledger.' USING ERRCODE = '42501';
  END IF;
  IF NEW.status = 'paid' AND COALESCE(NEW.paid_amount,0) + 0.005 < NEW.amount_due THEN
    RAISE EXCEPTION 'An installment can only be marked paid by a recorded receipt.' USING ERRCODE = '42501';
  END IF;
  IF NEW.status = 'waived' AND COALESCE(NEW.paid_amount,0) > 0 THEN
    RAISE EXCEPTION 'An installment with recorded payments cannot be waived.' USING ERRCODE = '42501';
  END IF;
  IF NEW.status IN ('scheduled','overdue') AND COALESCE(NEW.paid_amount,0) > 0 THEN
    RAISE EXCEPTION 'A partially paid installment cannot be reset.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS fee_installments_guard_update ON public.fee_installments;
CREATE TRIGGER fee_installments_guard_update
  BEFORE UPDATE ON public.fee_installments
  FOR EACH ROW EXECUTE FUNCTION private.guard_fee_installment_update();

REVOKE EXECUTE ON FUNCTION private.guard_fee_installment_update() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.guard_fee_installment_update() TO authenticated;
