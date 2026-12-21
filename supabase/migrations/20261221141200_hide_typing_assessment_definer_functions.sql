grant usage on schema private to authenticated;

alter function public.get_student_typing_assessment(uuid) set schema private;
alter function public.get_admin_typing_assessment_review_queue() set schema private;

create function public.get_student_typing_assessment(p_lesson_id uuid)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.get_student_typing_assessment(p_lesson_id);
$$;

create function public.get_admin_typing_assessment_review_queue()
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.get_admin_typing_assessment_review_queue();
$$;

revoke all on function public.get_student_typing_assessment(uuid) from public, anon;
revoke all on function public.get_admin_typing_assessment_review_queue() from public, anon;
grant execute on function public.get_student_typing_assessment(uuid) to authenticated;
grant execute on function public.get_admin_typing_assessment_review_queue() to authenticated;
grant execute on function private.get_student_typing_assessment(uuid) to authenticated;
grant execute on function private.get_admin_typing_assessment_review_queue() to authenticated;
