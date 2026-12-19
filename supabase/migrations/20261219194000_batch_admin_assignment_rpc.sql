create or replace function public.assign_batch_admin(p_admin_user_id uuid, p_batch_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_assignment_id uuid;
begin
  if (select auth.uid()) is null or not private.has_role('super_admin') then
    raise exception 'Super Admin permission required';
  end if;
  if p_admin_user_id is null or p_batch_id is null then
    raise exception 'Admin account and batch are required';
  end if;
  if not exists (select 1 from public.profiles p where p.id = p_admin_user_id and p.is_active = true) then
    raise exception 'An active Auth profile is required before assigning a Batch Admin';
  end if;
  if exists (select 1 from public.students s where s.user_id = p_admin_user_id) then
    raise exception 'A student account cannot be assigned as a Batch Admin';
  end if;
  if exists (select 1 from public.user_roles ur where ur.user_id = p_admin_user_id and ur.role not in ('batch_admin')) then
    raise exception 'This account already has another academy role';
  end if;
  if not exists (select 1 from public.batches b where b.id = p_batch_id and b.is_active = true) then
    raise exception 'Selected batch is not active';
  end if;
  if exists (select 1 from public.batch_admin_assignments a where a.admin_user_id = p_admin_user_id and a.revoked_at is null) then
    raise exception 'This admin already has an active batch assignment';
  end if;

  insert into public.user_roles(user_id, role, created_by)
  values (p_admin_user_id, 'batch_admin', (select auth.uid()))
  on conflict do nothing;

  insert into public.batch_admin_assignments(admin_user_id, batch_id, assigned_by)
  values (p_admin_user_id, p_batch_id, (select auth.uid()))
  returning id into v_assignment_id;

  return v_assignment_id;
end;
$$;

create or replace function public.revoke_batch_admin_assignment(p_assignment_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_admin_user_id uuid;
begin
  if (select auth.uid()) is null or not private.has_role('super_admin') then
    raise exception 'Super Admin permission required';
  end if;
  select admin_user_id into v_admin_user_id
  from public.batch_admin_assignments
  where id = p_assignment_id and revoked_at is null
  for update;
  if v_admin_user_id is null then return false; end if;

  update public.batch_admin_assignments set revoked_at = now()
  where id = p_assignment_id and revoked_at is null;

  if not exists (
    select 1 from public.batch_admin_assignments
    where admin_user_id = v_admin_user_id and revoked_at is null
  ) then
    delete from public.user_roles where user_id = v_admin_user_id and role = 'batch_admin';
  end if;
  return true;
end;
$$;

revoke all on function public.assign_batch_admin(uuid,uuid) from public, anon;
revoke all on function public.revoke_batch_admin_assignment(uuid) from public, anon;
grant execute on function public.assign_batch_admin(uuid,uuid) to authenticated;
grant execute on function public.revoke_batch_admin_assignment(uuid) to authenticated;
