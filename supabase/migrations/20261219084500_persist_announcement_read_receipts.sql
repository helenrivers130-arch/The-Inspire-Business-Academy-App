create table if not exists public.announcement_reads (
  id uuid primary key default gen_random_uuid(),
  announcement_id uuid not null references public.announcements(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  read_at timestamptz not null default now(),
  constraint announcement_reads_unique_user unique (announcement_id, user_id)
);

create index if not exists announcement_reads_user_read_idx
  on public.announcement_reads (user_id, read_at desc);

alter table public.announcement_reads enable row level security;
revoke all on public.announcement_reads from anon, authenticated;
grant select, insert on public.announcement_reads to authenticated;

drop policy if exists announcement_reads_select_own on public.announcement_reads;
create policy announcement_reads_select_own
on public.announcement_reads for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists announcement_reads_insert_own on public.announcement_reads;
create policy announcement_reads_insert_own
on public.announcement_reads for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.announcements a
    where a.id = announcement_id
  )
);

