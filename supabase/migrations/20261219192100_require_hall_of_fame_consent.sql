drop policy if exists hall_of_fame_admin_insert on public.hall_of_fame;
create policy hall_of_fame_admin_insert on public.hall_of_fame for insert to authenticated
with check (
  private.has_active_showcase_consent(student_id) and (
    private.has_role('super_admin') or
    (private.has_role('batch_admin') and exists (
      select 1 from public.students s where s.id = hall_of_fame.student_id and s.batch_id = private.assigned_batch_id()
    ))
  )
);
