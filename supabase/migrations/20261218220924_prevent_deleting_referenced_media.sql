DROP POLICY IF EXISTS media_objects_soft_delete_scoped ON public.media_objects;
CREATE POLICY media_objects_soft_delete_scoped
ON public.media_objects FOR UPDATE TO authenticated
USING (
  uploaded_by = (SELECT auth.uid())
  OR owner_student_id = (SELECT private.current_student_id())
  OR private.has_role('super_admin')
  OR (
    private.has_role('batch_admin')
    AND (
      EXISTS (
        SELECT 1 FROM public.students s
        WHERE s.id = media_objects.owner_student_id
          AND s.batch_id = (SELECT private.assigned_batch_id())
      )
      OR (purpose = 'resource' AND batch_id = (SELECT private.assigned_batch_id()))
    )
  )
)
WITH CHECK (
  deleted_at IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.diary_entries d WHERE d.image_object_id = media_objects.id)
  AND NOT EXISTS (SELECT 1 FROM public.diary_entry_media dm WHERE dm.media_object_id = media_objects.id)
  AND NOT EXISTS (SELECT 1 FROM public.resources r WHERE r.object_id = media_objects.id)
  AND NOT EXISTS (SELECT 1 FROM public.portfolio_projects p WHERE p.image_object_id = media_objects.id)
  AND NOT EXISTS (SELECT 1 FROM public.expenses e WHERE e.receipt_object_id = media_objects.id)
  AND (
    uploaded_by = (SELECT auth.uid())
    OR owner_student_id = (SELECT private.current_student_id())
    OR private.has_role('super_admin')
    OR (
      private.has_role('batch_admin')
      AND (
        EXISTS (
          SELECT 1 FROM public.students s
          WHERE s.id = media_objects.owner_student_id
            AND s.batch_id = (SELECT private.assigned_batch_id())
        )
        OR (purpose = 'resource' AND batch_id = (SELECT private.assigned_batch_id()))
      )
    )
  )
);
