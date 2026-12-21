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
  if v_attempt.status <> 'pending_review' then
    raise exception 'This assessment has already been reviewed or does not require manual marking.';
  end if;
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
