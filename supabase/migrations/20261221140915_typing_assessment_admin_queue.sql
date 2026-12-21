create or replace function public.get_admin_typing_assessment_review_queue()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rows jsonb;
begin
  if (select auth.uid()) is null
     or not (private.has_role('super_admin') or private.has_role('batch_admin')) then
    raise exception 'Admin permission required.';
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', a.id,
      'studentId', a.student_id,
      'studentName', s.full_name,
      'studentCode', s.student_code,
      'batchNumber', b.batch_number,
      'lessonId', a.lesson_id,
      'lessonNumber', l.lesson_number,
      'lessonTitle', l.title,
      'answers', a.answers,
      'mcqScore', a.mcq_score,
      'mcqMaxScore', a.mcq_max_score,
      'manualMaxScore', a.manual_max_score,
      'manualScore', a.manual_score,
      'totalScore', a.total_score,
      'status', a.status,
      'teacherFeedback', a.teacher_feedback,
      'submittedAt', a.submitted_at,
      'manualQuestions', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'id', q.id,
          'questionType', q.question_type,
          'prompt', q.prompt,
          'maxScore', q.max_score,
          'studentAnswer', a.answers->>q.id::text
        ) order by q.display_order), '[]'::jsonb)
        from public.typing_questions q
        where q.lesson_id = a.lesson_id and q.question_type in ('short','long')
      )
    ) order by a.submitted_at asc
  ), '[]'::jsonb) into v_rows
  from public.typing_assessment_attempts a
  join public.students s on s.id = a.student_id
  join public.batches b on b.id = s.batch_id
  join public.typing_lessons l on l.id = a.lesson_id
  where a.status = 'pending_review'
    and (
      private.has_role('super_admin')
      or (private.has_role('batch_admin') and s.batch_id = private.assigned_batch_id())
    );

  return jsonb_build_object('ok', true, 'attempts', v_rows);
end;
$$;

revoke all on function public.get_admin_typing_assessment_review_queue() from public, anon;
grant execute on function public.get_admin_typing_assessment_review_queue() to authenticated;
