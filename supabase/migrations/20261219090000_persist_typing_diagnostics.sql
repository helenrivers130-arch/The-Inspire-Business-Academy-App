-- Persist coaching-only keyboard diagnostics alongside server-authoritative typing scores.
-- These fields never contribute to WPM, accuracy, completion or ranking calculations.

alter table public.typing_sessions
  add column if not exists weak_keys text[] not null default '{}'::text[],
  add column if not exists weak_fingers text[] not null default '{}'::text[],
  add column if not exists layout_confusion_count integer not null default 0
    check (layout_confusion_count >= 0);

comment on column public.typing_sessions.weak_keys is
  'Client-derived coaching telemetry only; never used for official score or ranking.';
comment on column public.typing_sessions.weak_fingers is
  'Client-derived coaching telemetry only; never used for official score or ranking.';
comment on column public.typing_sessions.layout_confusion_count is
  'Client-derived layout confusion counter; never used for official score or ranking.';

create or replace function public.heartbeat_student_typing_session(
  p_session_id uuid,
  p_sequence integer,
  p_typed_text text,
  p_finish boolean default false,
  p_weak_keys text[] default '{}'::text[],
  p_weak_fingers text[] default '{}'::text[],
  p_layout_confusion_count integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
  v_student_id uuid;
  v_weak_keys text[] := '{}'::text[];
  v_weak_fingers text[] := '{}'::text[];
  v_layout_confusion_count integer := greatest(0, least(coalesce(p_layout_confusion_count, 0), 100000));
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'code', 'UNAUTHENTICATED', 'reason', 'Please sign in again.');
  end if;

  if coalesce(cardinality(p_weak_keys), 0) > 64
     or coalesce(cardinality(p_weak_fingers), 0) > 32 then
    return jsonb_build_object('ok', false, 'code', 'INVALID_DIAGNOSTICS', 'reason', 'Typing diagnostics payload is too large.');
  end if;

  select id into v_student_id
  from public.students
  where user_id = auth.uid() and status = 'active'
  limit 1;

  if v_student_id is null then
    return jsonb_build_object('ok', false, 'code', 'ACTIVE_STUDENT_REQUIRED', 'reason', 'An active student record is required.');
  end if;

  select coalesce(array_agg(item), '{}'::text[]) into v_weak_keys
  from (
    select distinct left(btrim(value), 8) as item
    from unnest(coalesce(p_weak_keys, '{}'::text[])) as value
    where btrim(value) <> ''
    order by item
    limit 24
  ) as sanitized_keys;

  select coalesce(array_agg(item), '{}'::text[]) into v_weak_fingers
  from (
    select distinct left(btrim(value), 24) as item
    from unnest(coalesce(p_weak_fingers, '{}'::text[])) as value
    where btrim(value) <> ''
    order by item
    limit 16
  ) as sanitized_fingers;

  -- Invoke the original four-argument RPC. It remains the sole authority for
  -- session ownership, attendance, slot timing, active seconds and scoring.
  v_result := public.heartbeat_student_typing_session(
    p_session_id, p_sequence, p_typed_text, p_finish
  );

  if coalesce((v_result ->> 'ok')::boolean, false) then
    update public.typing_sessions
    set weak_keys = v_weak_keys,
        weak_fingers = v_weak_fingers,
        layout_confusion_count = v_layout_confusion_count
    where id = p_session_id
      and student_id = v_student_id;
    return v_result || jsonb_build_object(
      'weakKeys', v_weak_keys,
      'weakFingers', v_weak_fingers,
      'layoutConfusionCount', v_layout_confusion_count
    );
  end if;

  return v_result;
end;
$$;

revoke all on function public.heartbeat_student_typing_session(uuid, integer, text, boolean, text[], text[], integer) from public, anon;
grant execute on function public.heartbeat_student_typing_session(uuid, integer, text, boolean, text[], text[], integer) to authenticated;
