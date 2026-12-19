create or replace function private.has_active_showcase_consent(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.showcase_consents sc
    where sc.student_id = p_student_id
      and sc.consent_type = 'public_showcase'
      and sc.revoked_at is null
  );
$$;

revoke all on function private.has_active_showcase_consent(uuid) from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.has_active_showcase_consent(uuid) to anon, authenticated;

drop policy if exists portfolio_projects_public_showcase_read on public.portfolio_projects;
create policy portfolio_projects_public_showcase_read
on public.portfolio_projects for select to anon, authenticated
using (
  visibility = 'public'
  and private.has_active_showcase_consent(student_id)
);
