-- Batch Admins may see profile contact details only for students in their one assigned batch.
create policy profiles_batch_admin_assigned_students_read
on public.profiles for select to authenticated
using (
  private.has_role('batch_admin')
  and exists (
    select 1
    from public.students s
    where s.user_id = profiles.id
      and s.batch_id = private.assigned_batch_id()
  )
);
