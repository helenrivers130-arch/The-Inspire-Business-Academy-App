create or replace function public.append_audit_event(
  p_action text,
  p_entity_type text,
  p_entity_id text,
  p_reason text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_id uuid;
begin
  if v_actor is null then
    raise exception 'Authentication required.';
  end if;
  if not exists (select 1 from public.user_roles ur where ur.user_id = v_actor) then
    raise exception 'A trusted academy role is required.';
  end if;
  if p_action is null or length(trim(p_action)) not between 1 and 100
     or p_entity_type is null or length(trim(p_entity_type)) not between 1 and 80
     or p_entity_id is null or length(trim(p_entity_id)) not between 1 and 160
     or (p_reason is not null and length(p_reason) > 1000) then
    raise exception 'Invalid audit event payload.';
  end if;
  insert into public.audit_log (actor_user_id, action, entity_type, entity_id, reason)
  values (v_actor, trim(p_action), trim(p_entity_type), trim(p_entity_id), nullif(trim(p_reason), ''))
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.append_audit_event(text,text,text,text) from public, anon;
grant execute on function public.append_audit_event(text,text,text,text) to authenticated;
