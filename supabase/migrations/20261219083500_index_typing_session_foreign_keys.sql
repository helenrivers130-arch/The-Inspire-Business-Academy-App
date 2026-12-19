-- Cover the new typing foreign keys for efficient history and heartbeat lookups.
create index if not exists typing_sessions_lesson_id_idx
  on public.typing_sessions (lesson_id);

create index if not exists typing_heartbeats_session_id_idx
  on public.typing_heartbeats (session_id);
