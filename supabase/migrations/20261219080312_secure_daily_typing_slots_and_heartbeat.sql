-- Daily Typing: server-timed batch slots, heartbeat accounting and persisted curriculum.
-- Forward-only. Existing session rows and published lessons are never deleted or overwritten.

alter table public.typing_sessions
  add column if not exists slot_ends_at timestamptz,
  add column if not exists last_heartbeat_at timestamptz,
  add column if not exists last_client_sequence integer not null default 0,
  add column if not exists correct_chars integer not null default 0,
  add column if not exists typed_chars integer not null default 0;

update public.typing_sessions
set last_heartbeat_at = coalesce(last_heartbeat_at, started_at)
where last_heartbeat_at is null;

alter table public.typing_sessions
  alter column last_heartbeat_at set default now(),
  alter column last_heartbeat_at set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'typing_sessions_valid_character_counts'
      and conrelid = 'public.typing_sessions'::regclass
  ) then
    alter table public.typing_sessions
      add constraint typing_sessions_valid_character_counts
      check (correct_chars >= 0 and typed_chars >= correct_chars);
  end if;
end;
$$;

create index if not exists typing_sessions_batch_date_status_idx
  on public.typing_sessions (batch_id, session_date, status);

alter table public.typing_heartbeats enable row level security;
revoke all on public.typing_heartbeats from public, anon, authenticated;
grant all on public.typing_heartbeats to service_role;

-- Student-facing curriculum copied from the existing academy curriculum constants.
-- ON CONFLICT DO NOTHING intentionally preserves any admin-edited lesson content.
insert into public.typing_lessons
  (lesson_number, language, title, content, target_wpm, is_published, display_order)
values
  (1, 'en', 'Lesson 01: Home Row Foundations (ASDF JKL;)', 'asdf jkl; asdf jkl; dad fad lad sad ask fall flask all fall dad asks a lad.', 25, true, 1),
  (2, 'ur', 'سبق 02: اردو حروفِ تہجی کی بنیادی مشق', 'السلام علیکم صادق آباد کی جدید ڈیجیٹل اکیڈمی میں خوش آمدید۔ محنت سے کامیابی ملتی ہے۔', 20, true, 2),
  (3, 'en', 'Lesson 03: Top Row & Business Vocabulary', 'power write report quarter quote type work order team project export verify.', 30, true, 3),
  (4, 'ur', 'سبق 04: دفتری اور کاروباری اردو الفاظ', 'دفتری خط و کتابت، رسید نمبر، ماہانہ فیس اور طلبہ کی حاضری کا ریکارڈ درست رکھیں۔', 24, true, 4),
  (5, 'en', 'Lesson 05: Numbers, Punctuation & Invoice Rows', 'Invoice #1042: 12 Excel sheets verified for Rs. 25,000/- on Friday morning.', 32, true, 5),
  (6, 'ur', 'سبق 06: تیز رفتاری اور درستگی کا توازن', 'روزانہ باقاعدگی سے بیس منٹ کی ٹائپنگ مشق آپ کی رفتار اور معیار دونوں کو بہتر بناتی ہے۔', 26, true, 6),
  (7, 'en', 'Lesson 07: Home Row Speed & Business Correspondence', 'Consistent daily typing builds workplace accuracy. Clear formatting in Word and Excel helps teams deliver reliable client reports every afternoon without rushed errors.', 38, true, 7),
  (8, 'ur', 'سبق 08: مکمل اردو پیراگراف اور رموزِ اوقاف', 'انسپائر بزنس اکیڈمی میں طلبہ انگریزی اور اردو دونوں زبانوں میں پیشہ ورانہ مہارت حاصل کرتے ہیں۔', 30, true, 8),
  (9, 'en', 'Lesson 09: Web & AI Prompt Engineering Fluency', 'Build responsive TypeScript components, verify accessible contrast ratios, and keep server-side secrets completely protected before production deployment.', 42, true, 9),
  (10, 'ur', 'سبق 10: حتمی دو لسانی مہارت اور اسناد کی تیاری', 'عملی تعلیم، نظم و ضبط اور مسلسل محنت کے ذریعے ہر طالب علم باعزت روزگار کے قابل بن سکتا ہے۔', 34, true, 10)
on conflict (lesson_number, language) do nothing;

create or replace function public.get_student_typing_status()
returns jsonb
language plpgsql
stable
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
  v_slot_start := (v_today + v_batch.start_time) at time zone 'Asia/Karachi';
  v_slot_end := v_slot_start + interval '20 minutes';

  select a.status into v_attendance
  from public.attendance a
  where a.student_id = v_student.id and a.attendance_date = v_today
  limit 1;

  select * into v_session
  from public.typing_sessions
  where student_id = v_student.id and session_date = v_today
  limit 1;

  if found then
    v_can_resume := v_session.status = 'in_progress' and v_now <= v_slot_end;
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

  v_lesson_number := least(v_completed + 1, 10);
  select * into v_lesson
  from public.typing_lessons
  where lesson_number = v_lesson_number and is_published = true
  order by display_order
  limit 1;

  if v_reason is null and not v_can_resume then
    if extract(isodow from v_local)::integer not between 1 and 5 then
      v_reason := 'Daily Typing Monday se Friday tak hoti hai; weekend par slot band hai.';
    elsif exists (select 1 from public.holidays h where h.holiday_date = v_today) then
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

  -- Serialize same-student start requests so double clicks cannot create competing sessions.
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
    'session', jsonb_build_object('id', v_session.id, 'status', v_session.status, 'activeSeconds', v_session.active_seconds),
    'lesson', v_status->'lesson'
  );
end;
$$;

create or replace function public.heartbeat_student_typing_session(
  p_session_id uuid,
  p_sequence integer,
  p_is_active boolean,
  p_correct_chars integer,
  p_typed_chars integer,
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
  v_now timestamptz := now();
  v_elapsed integer;
  v_increment integer := 0;
  v_active integer;
  v_wpm numeric(6,2);
  v_accuracy numeric(5,2);
  v_errors integer;
  v_status text;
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
     or p_correct_chars is null or p_typed_chars is null
     or p_correct_chars < 0 or p_typed_chars < p_correct_chars or p_typed_chars > 100000
     or p_correct_chars > 100000 then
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

  if v_now > coalesce(v_session.slot_ends_at, v_session.started_at + interval '20 minutes') then
    update public.typing_sessions
    set status = 'incomplete', ended_at = v_now, last_heartbeat_at = v_now
    where id = v_session.id;
    return jsonb_build_object('ok', false, 'code', 'SLOT_EXPIRED', 'reason', '20-minute typing slot has ended.',
      'activeSeconds', v_session.active_seconds, 'status', 'incomplete');
  end if;

  if p_sequence <= v_session.last_client_sequence then
    return jsonb_build_object('ok', false, 'code', 'STALE_HEARTBEAT', 'reason', 'Heartbeat sequence is stale.',
      'activeSeconds', v_session.active_seconds, 'status', v_session.status);
  end if;

  v_elapsed := greatest(0, floor(extract(epoch from (v_now - coalesce(v_session.last_heartbeat_at, v_session.started_at))))::integer);
  if p_is_active and v_elapsed between 4 and 15 then
    v_increment := least(v_elapsed, 10);
  end if;

  v_active := least(1200, v_session.active_seconds + v_increment);
  v_errors := p_typed_chars - p_correct_chars;
  v_accuracy := case when p_typed_chars > 0 then round((p_correct_chars::numeric / p_typed_chars::numeric) * 100, 2) else 0 end;
  v_wpm := case when v_active > 0 then round((p_correct_chars::numeric / 5) / (v_active::numeric / 60), 2) else 0 end;
  v_status := case when p_finish then case when v_active >= 720 then 'completed' else 'incomplete' end else 'in_progress' end;

  update public.typing_sessions
  set active_seconds = v_active,
      last_heartbeat_at = v_now,
      last_client_sequence = p_sequence,
      correct_chars = p_correct_chars,
      typed_chars = p_typed_chars,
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
    jsonb_build_object('client_active', coalesce(p_is_active, false), 'elapsed_seconds', v_elapsed, 'finish', p_finish)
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

revoke all on function public.get_student_typing_status() from public, anon;
revoke all on function public.start_student_typing_session() from public, anon;
revoke all on function public.heartbeat_student_typing_session(uuid, integer, boolean, integer, integer, boolean) from public, anon;
grant execute on function public.get_student_typing_status() to authenticated;
grant execute on function public.start_student_typing_session() to authenticated;
grant execute on function public.heartbeat_student_typing_session(uuid, integer, boolean, integer, integer, boolean) to authenticated;

revoke insert, update, delete on public.typing_sessions from public, anon, authenticated;
