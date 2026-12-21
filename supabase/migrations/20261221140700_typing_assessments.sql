create table if not exists public.typing_assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  lesson_id uuid not null references public.typing_lessons(id) on delete cascade,
  typing_session_id uuid not null references public.typing_sessions(id) on delete cascade,
  answers jsonb not null check (jsonb_typeof(answers) = 'object'),
  mcq_score numeric(8,2) not null default 0 check (mcq_score >= 0),
  mcq_max_score numeric(8,2) not null default 0 check (mcq_max_score >= 0),
  manual_score numeric(8,2) check (manual_score is null or manual_score >= 0),
  manual_max_score numeric(8,2) not null default 0 check (manual_max_score >= 0),
  total_score numeric(8,2) check (total_score is null or total_score >= 0),
  status text not null check (status in ('pending_review','auto_graded','reviewed')),
  teacher_feedback text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint typing_assessment_one_per_student_lesson unique (student_id, lesson_id),
  constraint typing_assessment_one_per_session unique (typing_session_id),
  constraint typing_assessment_manual_within_max check (manual_score is null or manual_score <= manual_max_score),
  constraint typing_assessment_total_within_max check (total_score is null or total_score <= mcq_max_score + manual_max_score)
);

alter table public.typing_assessment_attempts enable row level security;
revoke all on public.typing_assessment_attempts from public, anon, authenticated;
grant select on public.typing_assessment_attempts to authenticated;
grant update (manual_score, total_score, status, teacher_feedback, reviewed_by, reviewed_at)
  on public.typing_assessment_attempts to authenticated;

create policy typing_assessment_student_or_admin_read
on public.typing_assessment_attempts for select to authenticated
using (
  student_id = private.current_student_id()
  or private.has_role('super_admin')
  or (
    private.has_role('batch_admin')
    and exists (
      select 1 from public.students s
      where s.id = typing_assessment_attempts.student_id
        and s.batch_id = private.assigned_batch_id()
    )
  )
);

create policy typing_assessment_admin_review
on public.typing_assessment_attempts for update to authenticated
using (
  private.has_role('super_admin')
  or (
    private.has_role('batch_admin')
    and exists (
      select 1 from public.students s
      where s.id = typing_assessment_attempts.student_id
        and s.batch_id = private.assigned_batch_id()
    )
  )
)
with check (
  private.has_role('super_admin')
  or (
    private.has_role('batch_admin')
    and exists (
      select 1 from public.students s
      where s.id = typing_assessment_attempts.student_id
        and s.batch_id = private.assigned_batch_id()
    )
  )
);

create index typing_assessment_attempts_student_idx
  on public.typing_assessment_attempts(student_id, submitted_at desc);
create index typing_assessment_attempts_lesson_idx
  on public.typing_assessment_attempts(lesson_id, submitted_at desc);

create or replace function public.get_student_typing_assessment(p_lesson_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id uuid;
  v_lesson public.typing_lessons%rowtype;
  v_attempt public.typing_assessment_attempts%rowtype;
  v_questions jsonb;
begin
  if (select auth.uid()) is null then
    raise exception 'Please sign in again.';
  end if;
  v_student_id := private.current_student_id();
  if v_student_id is null then
    raise exception 'Active student account required.';
  end if;

  select * into v_lesson
  from public.typing_lessons
  where id = p_lesson_id and is_published = true;
  if not found then raise exception 'Published typing lesson not found.'; end if;

  select * into v_attempt
  from public.typing_assessment_attempts
  where student_id = v_student_id and lesson_id = p_lesson_id;

  if v_attempt.id is null and not exists (
    select 1 from public.typing_sessions ts
    where ts.student_id = v_student_id
      and ts.lesson_id = p_lesson_id
      and ts.status = 'completed'
      and ts.active_seconds >= 720
  ) then
    raise exception 'Complete the verified 12-minute typing session before starting its assessment.';
  end if;

  select jsonb_agg(
    jsonb_build_object(
      'id', q.id,
      'questionType', q.question_type,
      'prompt', q.prompt,
      'options', q.options,
      'maxScore', q.max_score,
      'displayOrder', q.display_order
    ) order by q.display_order
  ) into v_questions
  from public.typing_questions q
  where q.lesson_id = p_lesson_id;

  if coalesce(jsonb_array_length(v_questions), 0) <> 10 then
    raise exception 'This lesson does not have exactly 10 published assessment questions yet.';
  end if;

  return jsonb_build_object(
    'ok', true,
    'lesson', jsonb_build_object('id', v_lesson.id, 'lessonNumber', v_lesson.lesson_number, 'title', v_lesson.title),
    'questions', v_questions,
    'attempt', case when v_attempt.id is null then null else jsonb_build_object(
      'id', v_attempt.id,
      'answers', v_attempt.answers,
      'mcqScore', v_attempt.mcq_score,
      'mcqMaxScore', v_attempt.mcq_max_score,
      'manualScore', v_attempt.manual_score,
      'manualMaxScore', v_attempt.manual_max_score,
      'totalScore', v_attempt.total_score,
      'status', v_attempt.status,
      'teacherFeedback', v_attempt.teacher_feedback,
      'submittedAt', v_attempt.submitted_at,
      'reviewedAt', v_attempt.reviewed_at
    ) end
  );
end;
$$;

create or replace function public.submit_student_typing_assessment(
  p_lesson_id uuid,
  p_typing_session_id uuid,
  p_answers jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id uuid;
  v_question record;
  v_answer text;
  v_mcq_score numeric(8,2) := 0;
  v_mcq_max numeric(8,2) := 0;
  v_manual_max numeric(8,2) := 0;
  v_count integer := 0;
  v_manual_count integer := 0;
  v_status text;
  v_attempt_id uuid;
begin
  if (select auth.uid()) is null then raise exception 'Please sign in again.'; end if;
  v_student_id := private.current_student_id();
  if v_student_id is null then raise exception 'Active student account required.'; end if;
  if jsonb_typeof(p_answers) is distinct from 'object'
     or jsonb_object_length(p_answers) <> 10 then
    raise exception 'Please answer all 10 assessment questions.';
  end if;

  if not exists (
    select 1 from public.typing_sessions ts
    where ts.id = p_typing_session_id
      and ts.student_id = v_student_id
      and ts.lesson_id = p_lesson_id
      and ts.status = 'completed'
      and ts.active_seconds >= 720
  ) then
    raise exception 'A verified completed typing session is required for this lesson.';
  end if;

  for v_question in
    select q.id, q.question_type, q.options, q.answer_key, q.max_score
    from public.typing_questions q
    where q.lesson_id = p_lesson_id
    order by q.display_order
  loop
    v_count := v_count + 1;
    v_answer := nullif(btrim(p_answers->>v_question.id::text), '');
    if v_answer is null then raise exception 'Every question needs an answer.'; end if;

    if v_question.question_type = 'mcq' then
      v_mcq_max := v_mcq_max + v_question.max_score;
      if not exists (
        select 1 from jsonb_array_elements(v_question.options) opt
        where opt->>'key' = v_answer
      ) then raise exception 'An MCQ answer does not match its options.'; end if;
      if v_answer = v_question.answer_key->>'correctKey' then
        v_mcq_score := v_mcq_score + v_question.max_score;
      end if;
    else
      v_manual_count := v_manual_count + 1;
      v_manual_max := v_manual_max + v_question.max_score;
    end if;
  end loop;

  if v_count <> 10 then raise exception 'This lesson must contain exactly 10 assessment questions.'; end if;

  v_status := case when v_manual_count > 0 then 'pending_review' else 'auto_graded' end;
  insert into public.typing_assessment_attempts (
    student_id, lesson_id, typing_session_id, answers,
    mcq_score, mcq_max_score, manual_max_score,
    total_score, status
  ) values (
    v_student_id, p_lesson_id, p_typing_session_id, p_answers,
    v_mcq_score, v_mcq_max, v_manual_max,
    case when v_manual_count = 0 then v_mcq_score else null end,
    v_status
  )
  returning id into v_attempt_id;

  return jsonb_build_object(
    'ok', true,
    'attemptId', v_attempt_id,
    'mcqScore', v_mcq_score,
    'mcqMaxScore', v_mcq_max,
    'manualMaxScore', v_manual_max,
    'totalScore', case when v_manual_count = 0 then v_mcq_score else null end,
    'status', v_status
  );
end;
$$;

create or replace function public.review_typing_assessment(
  p_attempt_id uuid,
  p_manual_score numeric,
  p_teacher_feedback text default null
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_attempt public.typing_assessment_attempts%rowtype;
begin
  if (select auth.uid()) is null
     or not (private.has_role('super_admin') or private.has_role('batch_admin')) then
    raise exception 'Admin permission required.';
  end if;
  select * into v_attempt
  from public.typing_assessment_attempts
  where id = p_attempt_id
  for update;
  if not found then raise exception 'Assessment attempt not found or outside your access scope.'; end if;
  if p_manual_score is null or p_manual_score < 0 or p_manual_score > v_attempt.manual_max_score then
    raise exception 'Manual score must be between 0 and the available manual marks.';
  end if;
  if v_attempt.manual_max_score = 0 then raise exception 'This assessment has no manually marked questions.'; end if;

  update public.typing_assessment_attempts
  set manual_score = p_manual_score,
      total_score = v_attempt.mcq_score + p_manual_score,
      status = 'reviewed',
      teacher_feedback = nullif(btrim(p_teacher_feedback), ''),
      reviewed_by = (select auth.uid()),
      reviewed_at = now()
  where id = p_attempt_id;

  return jsonb_build_object('ok', true, 'totalScore', v_attempt.mcq_score + p_manual_score);
end;
$$;

revoke all on function public.get_student_typing_assessment(uuid) from public, anon;
revoke all on function public.submit_student_typing_assessment(uuid, uuid, jsonb) from public, anon;
revoke all on function public.review_typing_assessment(uuid, numeric, text) from public, anon;
grant execute on function public.get_student_typing_assessment(uuid) to authenticated;
grant execute on function public.submit_student_typing_assessment(uuid, uuid, jsonb) to authenticated;
grant execute on function public.review_typing_assessment(uuid, numeric, text) to authenticated;
