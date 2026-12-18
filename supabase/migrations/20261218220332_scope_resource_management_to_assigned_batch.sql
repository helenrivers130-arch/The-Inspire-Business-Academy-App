DROP POLICY IF EXISTS resources_admin_manage ON public.resources;
CREATE POLICY resources_admin_manage
ON public.resources FOR ALL TO authenticated
USING (
  private.has_role('super_admin')
  OR (
    private.has_role('batch_admin')
    AND visibility = 'batch'
    AND batch_id = (SELECT private.assigned_batch_id())
  )
)
WITH CHECK (
  private.has_role('super_admin')
  OR (
    private.has_role('batch_admin')
    AND visibility = 'batch'
    AND batch_id = (SELECT private.assigned_batch_id())
  )
);
