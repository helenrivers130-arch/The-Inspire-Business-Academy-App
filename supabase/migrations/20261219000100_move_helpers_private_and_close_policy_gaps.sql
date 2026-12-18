-- Keep SECURITY DEFINER authorization helpers outside exposed API schemas.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

alter function public.has_role(text) set schema private;
alter function public.assigned_batch_id() set schema private;
alter function public.current_student_id() set schema private;

alter function private.has_role(text) set search_path = '';
alter function private.assigned_batch_id() set search_path = '';
alter function private.current_student_id() set search_path = '';

revoke all on function private.has_role(text) from public, anon;
revoke all on function private.assigned_batch_id() from public, anon;
revoke all on function private.current_student_id() from public, anon;
grant execute on function private.has_role(text) to authenticated, service_role;
grant execute on function private.assigned_batch_id() to authenticated, service_role;
grant execute on function private.current_student_id() to authenticated, service_role;

-- Replace the one policy that still evaluates auth.uid() per row.
drop policy if exists students_isolation_select on public.students;
create policy students_isolation_select
on public.students for select to authenticated
using (
  user_id = (select auth.uid())
  or private.has_role('super_admin')
  or (
    private.has_role('batch_admin')
    and batch_id = (select private.assigned_batch_id())
  )
);

-- Students can read their own diary entries; all diary writes remain Worker-controlled.
create policy diary_entries_student_read
on public.diary_entries for select to authenticated
using (student_id = (select private.current_student_id()));

-- Explicit deny policies document the intended server-only access boundary.
create policy activation_tokens_deny_client
on public.activation_tokens for all to anon, authenticated
using (false)
with check (false);

create policy typing_heartbeats_deny_client
on public.typing_heartbeats for all to anon, authenticated
using (false)
with check (false);
