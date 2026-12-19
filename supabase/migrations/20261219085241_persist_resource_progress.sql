create table if not exists public.resource_progress (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.resources(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  opened_at timestamptz,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint resource_progress_unique_user unique (resource_id, user_id),
  constraint resource_progress_completed_requires_open check (completed_at is null or opened_at is not null)
);

create index if not exists resource_progress_user_updated_idx
  on public.resource_progress (user_id, updated_at desc);

alter table public.resource_progress enable row level security;
revoke all on public.resource_progress from anon, authenticated;
grant select, insert, update on public.resource_progress to authenticated;

drop policy if exists resource_progress_select_own on public.resource_progress;
create policy resource_progress_select_own
on public.resource_progress for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists resource_progress_insert_own on public.resource_progress;
create policy resource_progress_insert_own
on public.resource_progress for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.resources r where r.id = resource_id)
);

drop policy if exists resource_progress_update_own on public.resource_progress;
create policy resource_progress_update_own
on public.resource_progress for update to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.resources r where r.id = resource_id)
);
