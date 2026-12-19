drop policy if exists syllabus_signoffs_admin_manage on public.syllabus_student_signoffs;
create policy syllabus_signoffs_admin_manage on public.syllabus_student_signoffs for all to authenticated
using (
  private.has_role('super_admin') or
  (private.has_role('batch_admin') and exists (
    select 1 from public.students s where s.id = syllabus_student_signoffs.student_id and s.batch_id = private.assigned_batch_id()
  ))
)
with check (
  signed_by = (select auth.uid()) and (
    private.has_role('super_admin') or
    (private.has_role('batch_admin') and exists (
      select 1 from public.students s where s.id = syllabus_student_signoffs.student_id and s.batch_id = private.assigned_batch_id()
    ))
  )
);
