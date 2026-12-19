-- Prevent curriculum edits from changing the passage underneath an active student session.
create or replace function private.guard_typing_lesson_edit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.typing_sessions ts
    where ts.lesson_id = old.id and ts.status = 'in_progress'
  ) then
    raise exception 'Typing lesson cannot be edited while a student session is in progress.';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

drop trigger if exists typing_lessons_active_session_guard on public.typing_lessons;
create trigger typing_lessons_active_session_guard
before update or delete on public.typing_lessons
for each row execute function private.guard_typing_lesson_edit();

revoke all on function private.guard_typing_lesson_edit() from public, anon, authenticated;
