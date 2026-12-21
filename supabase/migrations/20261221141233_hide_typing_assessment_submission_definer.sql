alter function public.submit_student_typing_assessment(uuid, uuid, jsonb) set schema private;

create function public.submit_student_typing_assessment(
  p_lesson_id uuid,
  p_typing_session_id uuid,
  p_answers jsonb
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.submit_student_typing_assessment(p_lesson_id, p_typing_session_id, p_answers);
$$;

revoke all on function public.submit_student_typing_assessment(uuid, uuid, jsonb) from public, anon;
grant execute on function public.submit_student_typing_assessment(uuid, uuid, jsonb) to authenticated;
grant execute on function private.submit_student_typing_assessment(uuid, uuid, jsonb) to authenticated;
