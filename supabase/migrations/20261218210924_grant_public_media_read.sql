-- Public media rows remain filtered by the media_objects_public_read RLS policy.
grant select on public.media_objects to anon;
