-- Public admissions are written only through a narrowly scoped RPC.
-- Anonymous clients cannot directly read or insert admissions rows.
alter table public.admissions_inquiries
  add column if not exists father_name text,
  add column if not exists father_phone text,
  add column if not exists gender text,
  add column if not exists course_track text;

alter table public.admissions_inquiries
  add constraint admissions_inquiries_gender_check
    check (gender is null or gender in ('female', 'male')),
  add constraint admissions_inquiries_name_lengths_check
    check (char_length(full_name) between 3 and 120),
  add constraint admissions_inquiries_father_name_lengths_check
    check (father_name is null or char_length(father_name) between 3 and 120),
  add constraint admissions_inquiries_course_track_lengths_check
    check (course_track is null or char_length(course_track) between 2 and 120);

create table if not exists private.admission_submission_limits (
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists admission_submission_limits_ip_created_idx
  on private.admission_submission_limits (ip_hash, created_at desc);
alter table private.admission_submission_limits enable row level security;
revoke all on table private.admission_submission_limits from public, anon, authenticated, service_role;

create or replace function public.submit_admission_inquiry(
  p_ip_hash text,
  p_reference_code text,
  p_full_name text,
  p_father_name text,
  p_phone text,
  p_father_phone text,
  p_email text,
  p_gender text,
  p_preferred_batch_number integer,
  p_course_track text,
  p_qualification text,
  p_message text
)
returns table(id uuid, reference_code text, created_at timestamptz)
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
declare
  v_count integer;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid request context' using errcode = '22023';
  end if;
  if p_reference_code is null or p_reference_code !~ '^IBA-INQ-[A-Z0-9]{6}$' then
    raise exception 'Invalid reference code' using errcode = '22023';
  end if;
  if p_full_name is null or char_length(btrim(p_full_name)) not between 3 and 120 then
    raise exception 'Please enter a valid full name' using errcode = '22023';
  end if;
  if p_father_name is null or char_length(btrim(p_father_name)) not between 3 and 120 then
    raise exception 'Please enter a valid father name' using errcode = '22023';
  end if;
  if p_phone is null or length(regexp_replace(p_phone, '[^0-9]', '', 'g')) < 10
     or p_father_phone is null or length(regexp_replace(p_father_phone, '[^0-9]', '', 'g')) < 10 then
    raise exception 'Please enter valid phone numbers' using errcode = '22023';
  end if;
  if p_gender is null or p_gender not in ('female', 'male') then
    raise exception 'Invalid gender' using errcode = '22023';
  end if;
  if p_preferred_batch_number is null or p_preferred_batch_number not between 1 and 4 then
    raise exception 'Invalid preferred batch' using errcode = '22023';
  end if;
  if (p_gender = 'female' and p_preferred_batch_number not in (1,3))
     or (p_gender = 'male' and p_preferred_batch_number not in (2,4)) then
    raise exception 'Selected batch does not match the selected gender' using errcode = '22023';
  end if;
  if p_course_track is null or char_length(btrim(p_course_track)) not between 2 and 120 then
    raise exception 'Invalid course track' using errcode = '22023';
  end if;
  if p_email is not null and char_length(p_email) > 254 then
    raise exception 'Email is too long' using errcode = '22023';
  end if;
  if p_qualification is not null and char_length(p_qualification) > 120 then
    raise exception 'Qualification is too long' using errcode = '22023';
  end if;
  if p_message is not null and char_length(p_message) > 1200 then
    raise exception 'Message is too long' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext(p_ip_hash));
  delete from private.admission_submission_limits
    where created_at < now() - interval '2 days';
  select count(*) into v_count
    from private.admission_submission_limits
    where ip_hash = p_ip_hash and created_at > now() - interval '1 hour';
  if v_count >= 3 then
    raise exception 'Too many admission submissions. Please try again later.' using errcode = 'P0001';
  end if;

  insert into private.admission_submission_limits (ip_hash) values (p_ip_hash);
  return query
    insert into public.admissions_inquiries (
      reference_code, full_name, father_name, phone, father_phone, email,
      gender, preferred_batch_number, course_track, qualification, message
    ) values (
      p_reference_code, btrim(p_full_name), btrim(p_father_name), btrim(p_phone),
      btrim(p_father_phone), nullif(btrim(coalesce(p_email, '')), ''),
      p_gender, p_preferred_batch_number, btrim(p_course_track),
      nullif(btrim(coalesce(p_qualification, '')), ''),
      nullif(btrim(coalesce(p_message, '')), '')
    )
    returning admissions_inquiries.id, admissions_inquiries.reference_code, admissions_inquiries.created_at;
end;
$$;

revoke all on function public.submit_admission_inquiry(text,text,text,text,text,text,text,text,integer,text,text,text)
  from public, authenticated, service_role;
grant execute on function public.submit_admission_inquiry(text,text,text,text,text,text,text,text,integer,text,text,text)
  to anon;
