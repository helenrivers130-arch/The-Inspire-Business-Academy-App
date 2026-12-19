-- Persist portfolio metadata and require explicit, active showcase consent for public reads.
alter table public.portfolio_projects
  add column if not exists category text,
  add column if not exists media_type text,
  add column if not exists image_url text;

alter table public.portfolio_projects
  drop constraint if exists portfolio_projects_media_type_check;
alter table public.portfolio_projects
  add constraint portfolio_projects_media_type_check
  check (media_type is null or media_type in ('photo', 'video', 'link'));

alter table public.portfolio_projects
  drop constraint if exists portfolio_projects_image_url_https_check;
alter table public.portfolio_projects
  add constraint portfolio_projects_image_url_https_check
  check (image_url is null or image_url like 'https://%');

create index if not exists portfolio_projects_student_created_idx
  on public.portfolio_projects (student_id, created_at desc);
create index if not exists portfolio_projects_image_object_id_idx
  on public.portfolio_projects (image_object_id);

grant select on public.portfolio_projects to anon, authenticated;
grant insert, update, delete on public.portfolio_projects to authenticated;

drop policy if exists portfolio_projects_student_delete on public.portfolio_projects;
create policy portfolio_projects_student_delete
on public.portfolio_projects for delete to authenticated
using (student_id = private.current_student_id());

drop policy if exists portfolio_projects_public_showcase_read on public.portfolio_projects;
create policy portfolio_projects_public_showcase_read
on public.portfolio_projects for select to anon, authenticated
using (
  visibility = 'public'
  and exists (
    select 1 from public.showcase_consents sc
    where sc.student_id = portfolio_projects.student_id
      and sc.consent_type = 'public_showcase'
      and sc.revoked_at is null
  )
);

create or replace function private.guard_portfolio_media_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.image_object_id is not null and not exists (
    select 1 from public.media_objects m
    where m.id = new.image_object_id
      and m.owner_student_id = new.student_id
      and m.purpose = 'portfolio'
      and m.deleted_at is null
  ) then
    raise exception 'Portfolio media must belong to the same student and have portfolio purpose.';
  end if;
  return new;
end;
$$;

drop trigger if exists portfolio_projects_media_owner_guard on public.portfolio_projects;
create trigger portfolio_projects_media_owner_guard
before insert or update of image_object_id, student_id on public.portfolio_projects
for each row execute function private.guard_portfolio_media_owner();

revoke all on function private.guard_portfolio_media_owner() from public, anon, authenticated;
