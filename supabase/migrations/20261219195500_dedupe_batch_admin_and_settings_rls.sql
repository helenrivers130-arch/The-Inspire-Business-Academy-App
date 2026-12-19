drop index if exists public.batch_admin_assignments_one_active_per_user;

drop policy if exists academy_settings_public_config_read on public.academy_settings;
drop policy if exists academy_settings_super_admin on public.academy_settings;
drop policy if exists academy_settings_super_admin_read on public.academy_settings;
drop policy if exists academy_settings_super_admin_insert on public.academy_settings;
drop policy if exists academy_settings_super_admin_update on public.academy_settings;
drop policy if exists academy_settings_super_admin_delete on public.academy_settings;

create policy academy_settings_public_config_read on public.academy_settings
for select to anon
using (key in ('wpm_config','spotlight_override'));

create policy academy_settings_super_admin_read on public.academy_settings
for select to authenticated
using (key in ('wpm_config','spotlight_override') or private.has_role('super_admin'));

create policy academy_settings_super_admin_insert on public.academy_settings
for insert to authenticated
with check (private.has_role('super_admin'));

create policy academy_settings_super_admin_update on public.academy_settings
for update to authenticated
using (private.has_role('super_admin'))
with check (private.has_role('super_admin'));

create policy academy_settings_super_admin_delete on public.academy_settings
for delete to authenticated
using (private.has_role('super_admin'));

revoke all on public.academy_settings from public, anon, authenticated;
grant select on public.academy_settings to anon, authenticated;
grant insert, update, delete on public.academy_settings to authenticated;
