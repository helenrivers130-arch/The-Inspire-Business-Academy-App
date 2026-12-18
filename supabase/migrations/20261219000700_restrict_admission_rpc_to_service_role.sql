-- The public admission RPC is not exposed directly to anonymous callers.
-- A future Cloudflare Pages Function / signed Edge Function proxy will be the only entry point.
revoke execute on function public.submit_admission_inquiry(text,text,text,text,text,text,text,text,integer,text,text,text)
  from public, anon, authenticated;
grant execute on function public.submit_admission_inquiry(text,text,text,text,text,text,text,text,integer,text,text,text)
  to service_role;
