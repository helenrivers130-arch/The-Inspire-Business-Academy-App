CREATE OR REPLACE FUNCTION public.start_student_typing_session()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_status jsonb;
  v_student_id uuid;
  v_lesson_id uuid;
  v_today date;
  v_slot_end timestamptz;
  v_session public.typing_sessions%rowtype;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'code', 'UNAUTHENTICATED', 'reason', 'Please sign in again.');
  end if;

  select id into v_student_id
  from public.students
  where user_id = auth.uid() and status = 'active'
  limit 1;

  if v_student_id is null then
    return jsonb_build_object('ok', false, 'code', 'ACTIVE_STUDENT_REQUIRED', 'reason', 'An active student record is required.');
  end if;

  perform 1 from public.students where id = v_student_id for update;

  v_status := public.get_student_typing_status();
  if coalesce((v_status->>'ok')::boolean, false) is not true then
    return v_status;
  end if;

  if coalesce((v_status->>'canResume')::boolean, false) then
    return jsonb_build_object('ok', true, 'session', v_status->'session', 'lesson', v_status->'lesson', 'slotEnd', v_status->'slotEnd', 'resumed', true);
  end if;

  if coalesce((v_status->>'canStart')::boolean, false) is not true then
    return v_status;
  end if;

  v_today := (v_status->>'today')::date;
  v_slot_end := (v_status->>'slotEnd')::timestamptz;
  v_lesson_id := (v_status->'lesson'->>'id')::uuid;

  if v_lesson_id is null then
    return jsonb_build_object('ok', false, 'code', 'LESSON_NOT_AVAILABLE', 'reason', 'Typing lesson is not published yet.');
  end if;

  insert into public.typing_sessions
    (student_id, batch_id, lesson_id, language, session_date, started_at, slot_ends_at, last_heartbeat_at, status)
  select v_student_id, s.batch_id, v_lesson_id, l.language, v_today, now(), v_slot_end, now(), 'in_progress'
  from public.students s
  join public.typing_lessons l on l.id = v_lesson_id
  where s.id = v_student_id
  on conflict (student_id, session_date) do nothing;

  select * into v_session
  from public.typing_sessions
  where student_id = v_student_id and session_date = v_today
  limit 1;

  if v_session.id is null then
    return jsonb_build_object('ok', false, 'code', 'SESSION_CREATE_FAILED', 'reason', 'Typing session could not be started. Please retry.');
  end if;

  if v_session.status <> 'in_progress' then
    return jsonb_build_object('ok', false, 'code', 'SESSION_ALREADY_RECORDED', 'reason', 'Aaj ka typing slot pehle hi record ho chuka hai.');
  end if;

  return jsonb_build_object(
    'ok', true,
    'resumed', false,
    'session', jsonb_build_object(
      'id', v_session.id,
      'status', v_session.status,
      'activeSeconds', v_session.active_seconds,
      'lastSequence', v_session.last_client_sequence
    ),
    'lesson', v_status->'lesson',
    'slotEnd', v_status->'slotEnd'
  );
end;
$function$
;

revoke all on function public.start_student_typing_session() from public, anon;
grant execute on function public.start_student_typing_session() to authenticated;
