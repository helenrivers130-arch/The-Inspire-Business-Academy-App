create index if not exists admission_submission_limits_created_idx
  on private.admission_submission_limits (created_at desc);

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
  v_global_count integer;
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

  -- Serialize public admission writes, then enforce both per-contact and global limits.
  perform pg_advisory_xact_lock(hashtext('iba-admission-global-hourly'));
  perform pg_advisory_xact_lock(hashtext(p_ip_hash));
  delete from private.admission_submission_limits as limits
    where limits.created_at < now() - interval '2 days';

  select count(*) into v_global_count
    from private.admission_submission_limits as limits
    where limits.created_at > now() - interval '1 hour';
  if v_global_count >= 50 then
    raise exception 'Admissions are busy. Please try again later.' using errcode = 'P0001';
  end if;

  select count(*) into v_count
    from private.admission_submission_limits as limits
    where limits.ip_hash = p_ip_hash and limits.created_at > now() - interval '1 hour';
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
  from public, anon, authenticated;
grant execute on function public.submit_admission_inquiry(text,text,text,text,text,text,text,text,integer,text,text,text)
  to service_role;
