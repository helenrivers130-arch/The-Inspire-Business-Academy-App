ALTER TABLE public.media_objects
  ADD COLUMN IF NOT EXISTS batch_id uuid REFERENCES public.batches(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS media_objects_batch_id_idx ON public.media_objects(batch_id);

DROP POLICY IF EXISTS media_objects_insert_scoped ON public.media_objects;
CREATE POLICY media_objects_insert_scoped
ON public.media_objects FOR INSERT TO authenticated
WITH CHECK (
  uploaded_by = (SELECT auth.uid())
  AND (
    (
      owner_student_id = (SELECT private.current_student_id())
      AND bucket = 'inspire-academy-private'
      AND visibility = 'private'
    )
    OR private.has_role('super_admin')
    OR (
      private.has_role('batch_admin')
      AND bucket = 'inspire-academy-private'
      AND visibility = 'private'
      AND (
        (
          owner_student_id IS NOT NULL
          AND EXISTS (
            SELECT 1 FROM public.students s
            WHERE s.id = media_objects.owner_student_id
              AND s.batch_id = (SELECT private.assigned_batch_id())
          )
        )
        OR (
          purpose = 'resource'
          AND owner_student_id IS NULL
          AND batch_id = (SELECT private.assigned_batch_id())
        )
      )
    )
  )
);

DROP POLICY IF EXISTS media_objects_scoped_read ON public.media_objects;
CREATE POLICY media_objects_scoped_read
ON public.media_objects FOR SELECT TO authenticated
USING (
  (bucket = 'inspire-academy-public' AND visibility = 'public')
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
      OR (
        purpose = 'resource'
        AND batch_id = (SELECT private.assigned_batch_id())
      )
    )
  )
  OR (
    purpose = 'resource'
    AND EXISTS (
      SELECT 1
      FROM public.resources r
      WHERE r.object_id = media_objects.id
        AND r.published_at IS NOT NULL
        AND r.published_at <= now()
        AND (
          (r.visibility = 'student' AND (SELECT private.current_student_id()) IS NOT NULL)
          OR (
            r.visibility = 'batch'
            AND EXISTS (
              SELECT 1 FROM public.students s
              WHERE s.id = (SELECT private.current_student_id())
                AND s.batch_id = r.batch_id
            )
          )
        )
    )
  )
);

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
