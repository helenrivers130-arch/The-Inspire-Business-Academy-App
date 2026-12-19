-- Wrap auth.uid() in a scalar subquery so it is evaluated once per statement.
drop policy if exists student_admin_notes_admin_insert on public.student_admin_notes;
create policy student_admin_notes_admin_insert
on public.student_admin_notes for insert to authenticated
with check (
  created_by = (select auth.uid())
  and (
    private.has_role('super_admin')
    or (
      private.has_role('batch_admin')
      and exists (
        select 1 from public.students s
        where s.id = student_admin_notes.student_id
          and s.batch_id = private.assigned_batch_id()
      )
    )
  )
);

drop policy if exists student_award_badges_admin_insert on public.student_award_badges;
create policy student_award_badges_admin_insert
on public.student_award_badges for insert to authenticated
with check (
  awarded_by = (select auth.uid())
  and (
    private.has_role('super_admin')
    or (
      private.has_role('batch_admin')
      and exists (
        select 1 from public.students s
        where s.id = student_award_badges.student_id
          and s.batch_id = private.assigned_batch_id()
      )
    )
  )
);
