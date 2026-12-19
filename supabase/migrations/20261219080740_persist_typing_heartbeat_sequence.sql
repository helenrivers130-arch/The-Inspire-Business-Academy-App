-- Include the persisted heartbeat sequence in status/start responses so reloads can resume safely.
create or replace function public.get_student_typing_status()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_student public.students%rowtype;
  v_batch public.batches%rowtype;
  v_session public.typing_sessions%rowtype;
  v_lesson public.typing_lessons%rowtype;
  v_now timestamptz := now();
  v_local timestamp;
  v_today date;
  v_slot_start timestamptz;
  v_slot_end timestamptz;
  v_attendance text;
  v_completed integer := 0;
  v_lesson_number integer := 1;
  v_reason text;
  v_can_start boolean := false;
  v_can_resume boolean := false;
  v_is_holiday boolean := false;
  v_is_weekday boolean := false;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'code', 'UNAUTHENTICATED', 'reason', 'Please sign in again.');
  end if;

  select * into v_student
  from public.students
  where user_id = auth.uid() and status = 'active'
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'ACTIVE_STUDENT_REQUIRED', 'reason', 'An active student record is required.');
  end if;

  select * into v_batch
  from public.batches
  where id = v_student.batch_id and is_active = true;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'ACTIVE_BATCH_REQUIRED', 'reason', 'Your assigned batch is not active.');
  end if;

  v_local := v_now at time zone 'Asia/Karachi';
  v_today := v_local::date;
  v_is_weekday := extract(isodow from v_local)::integer between 1 and 5;
  v_slot_start := (v_today + v_batch.start_time) at time zone 'Asia/Karachi';
  v_slot_end := v_slot_start + interval '20 minutes';

  select a.status into v_attendance
  from public.attendance a
  where a.student_id = v_student.id and a.attendance_date = v_today
  limit 1;

  select exists (select 1 from public.holidays h where h.holiday_date = v_today)
  into v_is_holiday;

  select * into v_session
  from public.typing_sessions
  where student_id = v_student.id and session_date = v_today
  limit 1;

  if v_session.id is not null then
    v_slot_end := coalesce(v_session.slot_ends_at, v_slot_end);
    v_slot_start := v_slot_end - interval '20 minutes';

    if v_session.status = 'in_progress' and (
      v_now > v_slot_end
      or v_now < v_slot_start
      or not v_is_weekday
      or v_is_holiday
      or v_attendance in ('absent', 'leave', 'holiday')
    ) then
      update public.typing_sessions
      set status = 'incomplete', ended_at = v_now
      where id = v_session.id and status = 'in_progress'
      returning * into v_session;
    end if;

    v_can_resume := v_session.status = 'in_progress'
      and v_now >= v_slot_start
      and v_now <= v_slot_end
      and v_is_weekday
      and not v_is_holiday
      and coalesce(v_attendance, 'present') not in ('absent', 'leave', 'holiday');

    if v_session.status = 'completed' then
      v_reason := 'Aaj ka typing slot complete aur record ho chuka hai.';
    elsif v_session.status = 'incomplete' then
      v_reason := 'Aaj ka typing slot incomplete record ho chuka hai; dobara start nahi ho sakta.';
    elsif not v_can_resume then
      v_reason := 'Aaj ka 20-minute typing slot band ho chuka hai.';
    end if;
  end if;

  select count(*)::integer into v_completed
  from public.typing_sessions
  where student_id = v_student.id and status = 'completed' and active_seconds >= 720;

  if v_session.id is not null then
    select * into v_lesson
    from public.typing_lessons
    where id = v_session.lesson_id;
  else
    v_lesson_number := least(v_completed + 1, 10);
    select * into v_lesson
    from public.typing_lessons
    where lesson_number = v_lesson_number and is_published = true
    order by display_order
    limit 1;
  end if;

  if v_reason is null and not v_can_resume then
    if not v_is_weekday then
      v_reason := 'Daily Typing Monday se Friday tak hoti hai; weekend par slot band hai.';
    elsif v_is_holiday then
      v_reason := 'Aaj academy holiday hai; typing slot band hai.';
    elsif v_attendance in ('absent', 'leave', 'holiday') then
      v_reason := 'Aaj ki attendance ' || v_attendance || ' mark hai; typing slot available nahi.';
    elsif v_now < v_slot_start then
      v_reason := 'Aapka typing slot abhi start nahi hua.';
    elsif v_now > v_slot_end then
      v_reason := 'Aapka 20-minute typing slot khatam ho chuka hai.';
    elsif v_now > v_slot_end - interval '12 minutes' then
      v_reason := 'Late arrival: slot mein 12 minutes se kam waqt baqi hai, is liye aaj typing start nahi ho sakti.';
    else
      v_can_start := true;
    end if;
  end if;

  return jsonb_build_object(
    'ok', true,
    'today', v_today,
    'timezone', 'Asia/Karachi',
    'batchNumber', v_batch.batch_number,
    'slotStart', v_slot_start,
    'slotEnd', v_slot_end,
    'canStart', v_can_start,
    'canResume', v_can_resume,
    'reason', v_reason,
    'attendanceStatus', v_attendance,
    'completedLessons', v_completed,
    'lesson', case when v_lesson.id is null then null else jsonb_build_object(
      'id', v_lesson.id,
      'lessonNumber', v_lesson.lesson_number,
      'language', v_lesson.language,
      'title', v_lesson.title,
      'content', v_lesson.content,
      'targetWpm', v_lesson.target_wpm
    ) end,
    'session', case when v_session.id is null then null else jsonb_build_object(
      'id', v_session.id,
      'status', v_session.status,
      'activeSeconds', v_session.active_seconds,
      'wpm', v_session.server_wpm,
      'accuracy', v_session.accuracy_percent,
      'errors', v_session.error_count,
      'lastSequence', v_session.last_client_sequence,
      'startedAt', v_session.started_at,
      'endedAt', v_session.ended_at
    ) end
  );
end;
$$;

create or replace function public.start_student_typing_session()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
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
    return jsonb_build_object('ok', true, 'session', v_status->'session', 'lesson', v_status->'lesson', 'resumed', true);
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
    'lesson', v_status->'lesson'
  );
end;
$$;

revoke all on function public.get_student_typing_status() from public, anon;
revoke all on function public.start_student_typing_session() from public, anon;
grant execute on function public.get_student_typing_status() to authenticated;
grant execute on function public.start_student_typing_session() to authenticated;
