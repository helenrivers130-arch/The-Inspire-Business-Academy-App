create unique index if not exists batch_admin_assignments_one_active_per_user
  on public.batch_admin_assignments(admin_user_id) where revoked_at is null;
create index if not exists batch_admin_assignments_admin_user_idx
  on public.batch_admin_assignments(admin_user_id);
create index if not exists batch_admin_assignments_batch_idx
  on public.batch_admin_assignments(batch_id);
create index if not exists batch_admin_assignments_assigned_by_idx
  on public.batch_admin_assignments(assigned_by) where assigned_by is not null;
