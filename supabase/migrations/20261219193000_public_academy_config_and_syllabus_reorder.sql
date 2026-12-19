-- Expose only non-sensitive public academy configuration and provide an atomic syllabus reorder.
drop policy if exists academy_settings_public_config_read on public.academy_settings;
create policy academy_settings_public_config_read on public.academy_settings
for select to anon, authenticated
using (key in ('wpm_config','spotlight_override'));
grant select on public.academy_settings to anon, authenticated;

create or replace function public.reorder_syllabus_node(p_node_id text, p_direction text)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_current_order integer;
  v_other_id text;
  v_other_order integer;
begin
  if auth.uid() is null or not private.has_role('super_admin') then
    raise exception 'Super Admin permission required';
  end if;
  if p_direction not in ('up','down') then
    raise exception 'Invalid reorder direction';
  end if;

  select display_order into v_current_order
  from public.syllabus_nodes
  where id = p_node_id
  for update;

  if v_current_order is null then
    raise exception 'Syllabus node not found';
  end if;

  select id, display_order into v_other_id, v_other_order
  from public.syllabus_nodes
  where display_order = v_current_order + case when p_direction = 'up' then -1 else 1 end
  for update;

  if v_other_id is null then
    return;
  end if;

  update public.syllabus_nodes set display_order = -1, updated_at = now(), updated_by = auth.uid()
  where id = p_node_id;
  update public.syllabus_nodes set display_order = v_current_order, updated_at = now(), updated_by = auth.uid()
  where id = v_other_id;
  update public.syllabus_nodes set display_order = v_other_order, updated_at = now(), updated_by = auth.uid()
  where id = p_node_id;
end;
$$;
revoke all on function public.reorder_syllabus_node(text,text) from public, anon;
grant execute on function public.reorder_syllabus_node(text,text) to authenticated;
