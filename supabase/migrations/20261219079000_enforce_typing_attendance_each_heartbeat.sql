-- Re-check attendance and academy calendar on every heartbeat, not only on page load.
create or replace function public.heartbeat_student_typing_session(
  p_session_id uuid,
  p_sequence integer,
  p_typed_text text,
  p_finish boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id uuid;
  v_session public.typing_sessions%rowtype;
  v_passage text;
  v_now timestamptz := now();
  v_local timestamp;
  v_today date;
  v_elapsed integer;
  v_increment integer := 0;
  v_active integer;
  v_typed_chars integer;
  v_correct_chars integer := 0;
  v_errors integer;
  v_wpm numeric(6,2);
  v_accuracy numeric(5,2);
  v_status text;
  v_i integer;
  v_expired_status text;
  v_block_reason text;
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

  if p_session_id is null or p_sequence is null or p_sequence < 1
     or p_typed_text is null or char_length(p_typed_text) > 5000 then
    return jsonb_build_object('ok', false, 'code', 'INVALID_HEARTBEAT', 'reason', 'Typing activity payload is invalid.');
  end if;

  select * into v_session
  from public.typing_sessions
  where id = p_session_id and student_id = v_student_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'SESSION_NOT_FOUND', 'reason', 'Typing session was not found.');
  end if;

  if v_session.status <> 'in_progress' then
    return jsonb_build_object('ok', false, 'code', 'SESSION_CLOSED', 'reason', 'Typing session is already closed.',
      'activeSeconds', v_session.active_seconds, 'status', v_session.status);
  end if;

  v_local := v_now at time zone 'Asia/Karachi';
  v_today := v_local::date;

  if extract(isodow from v_local)::integer not between 1 and 5
     or exists (select 1 from public.holidays h where h.holiday_date = v_today)
     or exists (
       select 1 from public.attendance a
       where a.student_id = v_student_id
         and a.attendance_date = v_today
         and a.status in ('absent', 'leave', 'holiday')
     ) then
    update public.typing_sessions
    set status = 'incomplete', ended_at = v_now, last_heartbeat_at = v_now
    where id = v_session.id;
    return jsonb_build_object('ok', false, 'code', 'SLOT_BLOCKED', 'reason', 'Attendance ya academy calendar ki wajah se typing session band kar diya gaya.',
      'activeSeconds', v_session.active_seconds, 'status', 'incomplete');
  end if;

  if v_now > coalesce(v_session.slot_ends_at, v_session.started_at + interval '20 minutes') then
    v_expired_status := case when v_session.active_seconds >= 720 then 'completed' else 'incomplete' end;
    update public.typing_sessions
    set status = v_expired_status, ended_at = v_now, last_heartbeat_at = v_now
    where id = v_session.id;
    return jsonb_build_object('ok', false, 'code', 'SLOT_EXPIRED', 'reason', '20-minute typing slot has ended.',
      'activeSeconds', v_session.active_seconds, 'status', v_expired_status);
  end if;

  if p_sequence <= v_session.last_client_sequence then
    return jsonb_build_object('ok', false, 'code', 'STALE_HEARTBEAT', 'reason', 'Heartbeat sequence is stale.',
      'activeSeconds', v_session.active_seconds, 'status', v_session.status);
  end if;

  select content into v_passage
  from public.typing_lessons
  where id = v_session.lesson_id;

  if v_passage is null then
    return jsonb_build_object('ok', false, 'code', 'LESSON_NOT_FOUND', 'reason', 'The assigned typing lesson is no longer available.');
  end if;

  v_typed_chars := char_length(p_typed_text);
  if v_typed_chars > char_length(v_passage) then
    return jsonb_build_object('ok', false, 'code', 'TEXT_TOO_LONG', 'reason', 'Typed text exceeds the assigned passage.');
  end if;

  for v_i in 1..v_typed_chars loop
    if substr(p_typed_text, v_i, 1) = substr(v_passage, v_i, 1) then
      v_correct_chars := v_correct_chars + 1;
    end if;
  end loop;

  v_elapsed := greatest(0, floor(extract(epoch from (v_now - coalesce(v_session.last_heartbeat_at, v_session.started_at))))::integer);
  if p_typed_text is distinct from coalesce(v_session.last_typed_text, '')
     and v_elapsed between 4 and 15 then
    v_increment := least(v_elapsed, 10);
  end if;

  v_active := least(1200, v_session.active_seconds + v_increment);
  v_errors := v_typed_chars - v_correct_chars;
  v_accuracy := case when v_typed_chars > 0 then round((v_correct_chars::numeric / v_typed_chars::numeric) * 100, 2) else 0 end;
  v_wpm := case when v_active > 0 then round((v_correct_chars::numeric / 5) / (v_active::numeric / 60), 2) else 0 end;
  v_status := case when p_finish then case when v_active >= 720 then 'completed' else 'incomplete' end else 'in_progress' end;

  update public.typing_sessions
  set active_seconds = v_active,
      last_heartbeat_at = v_now,
      last_client_sequence = p_sequence,
      last_typed_text = p_typed_text,
      correct_chars = v_correct_chars,
      typed_chars = v_typed_chars,
      server_wpm = v_wpm,
      accuracy_percent = v_accuracy,
      error_count = v_errors,
      score = round(v_wpm * v_accuracy / 100, 2),
      status = v_status,
      ended_at = case when p_finish then v_now else null end
  where id = v_session.id;

  insert into public.typing_heartbeats (session_id, received_at, client_sequence, accepted_active_seconds, integrity_flags)
  values (
    v_session.id, v_now, p_sequence, v_increment,
    jsonb_build_object(
      'text_changed', p_typed_text is distinct from coalesce(v_session.last_typed_text, ''),
      'elapsed_seconds', v_elapsed,
      'typed_chars', v_typed_chars,
      'finish', p_finish
    )
  );

  return jsonb_build_object(
    'ok', true,
    'sessionId', v_session.id,
    'activeSeconds', v_active,
    'acceptedSeconds', v_increment,
    'status', v_status,
    'wpm', v_wpm,
    'accuracy', v_accuracy,
    'errors', v_errors,
    'finished', p_finish
  );
end;
$$;

revoke all on function public.heartbeat_student_typing_session(uuid, integer, text, boolean) from public, anon;
grant execute on function public.heartbeat_student_typing_session(uuid, integer, text, boolean) to authenticated;
