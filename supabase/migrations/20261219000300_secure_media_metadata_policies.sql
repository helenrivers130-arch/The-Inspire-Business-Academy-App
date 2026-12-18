-- Restrict media metadata creation and soft deletion to the verified owner/admin scope.
create policy media_objects_insert_scoped
on public.media_objects for insert to authenticated
with check (
  uploaded_by = (select auth.uid())
  and (
    (
      owner_student_id = (select private.current_student_id())
      and bucket = 'inspire-academy-private'
      and visibility = 'private'
    )
    or private.has_role('super_admin')
    or (
      private.has_role('batch_admin')
      and bucket = 'inspire-academy-private'
      and visibility = 'private'
      and exists (
        select 1 from public.students s
        where s.id = media_objects.owner_student_id
          and s.batch_id = (select private.assigned_batch_id())
      )
    )
  )
);

create policy media_objects_soft_delete_scoped
on public.media_objects for update to authenticated
using (
  uploaded_by = (select auth.uid())
  or owner_student_id = (select private.current_student_id())
  or private.has_role('super_admin')
  or (
    private.has_role('batch_admin')
    and exists (
      select 1 from public.students s
      where s.id = media_objects.owner_student_id
        and s.batch_id = (select private.assigned_batch_id())
    )
  )
)
with check (
  deleted_at is not null
  and (
    uploaded_by = (select auth.uid())
    or owner_student_id = (select private.current_student_id())
    or private.has_role('super_admin')
    or (
      private.has_role('batch_admin')
      and exists (
        select 1 from public.students s
        where s.id = media_objects.owner_student_id
          and s.batch_id = (select private.assigned_batch_id())
      )
    )
  )
);

-- Limit client updates to the soft-delete marker; metadata is immutable after upload.
revoke update on public.media_objects from authenticated;
grant update (deleted_at) on public.media_objects to authenticated;
