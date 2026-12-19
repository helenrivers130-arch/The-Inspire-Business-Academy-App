create or replace function private.touch_student_admin_note_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists student_admin_notes_touch_updated_at on public.student_admin_notes;
create trigger student_admin_notes_touch_updated_at
before update on public.student_admin_notes
for each row execute function private.touch_student_admin_note_updated_at();

revoke all on function private.touch_student_admin_note_updated_at() from public, anon, authenticated;
