revoke all on public.audit_log from public, anon, authenticated;
grant select on public.audit_log to authenticated;
