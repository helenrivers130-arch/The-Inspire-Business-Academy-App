DROP POLICY IF EXISTS fee_payments_batch_admin_insert ON public.fee_payments;
CREATE POLICY fee_payments_batch_admin_insert
  ON public.fee_payments FOR INSERT TO authenticated
  WITH CHECK (
    private.has_role('batch_admin')
    AND recorded_by = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = fee_payments.student_id
        AND s.batch_id = (SELECT private.assigned_batch_id())
    )
  );
