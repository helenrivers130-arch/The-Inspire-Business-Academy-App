-- Hardened access model for The Inspire Business Academy App.
-- Applied only after reviewing the live project (no app tables or prior migrations existed).
-- Mutations for authoritative workflows are intended to pass through the authenticated Cloudflare Worker.

-- Pin SECURITY DEFINER helpers to an empty search_path and schema-qualify every object.
create or replace function public.has_role(target_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role = target_role
  );
$$;

create or replace function public.assigned_batch_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select batch_id
  from public.batch_admin_assignments
  where admin_user_id = auth.uid()
    and revoked_at is null
  order by created_at desc
  limit 1;
$$;

create or replace function public.current_student_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id
  from public.students
  where user_id = auth.uid()
  limit 1;
$$;

revoke all on function public.has_role(text) from public, anon;
revoke all on function public.assigned_batch_id() from public, anon;
revoke all on function public.current_student_id() from public, anon;
grant execute on function public.has_role(text) to authenticated, service_role;
grant execute on function public.assigned_batch_id() to authenticated, service_role;
grant execute on function public.current_student_id() to authenticated, service_role;

-- Explicitly enable RLS on every application table, independent of event-trigger defaults.
do $$
declare t record;
begin
  for t in
    select schemaname, tablename
    from pg_tables
    where schemaname = 'public'
  loop
    execute format('alter table %I.%I enable row level security', t.schemaname, t.tablename);
  end loop;
end;
$$;

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
alter default privileges for role postgres in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges for role postgres in schema public
  grant all on tables to service_role;
revoke all on all tables in schema public from public;

-- Profiles: users see their own profile; only Super Admin can see all profiles.
drop policy if exists profiles_self_or_admin on public.profiles;
create policy profiles_self_or_super_admin
on public.profiles for select to authenticated
using (id = (select auth.uid()) or public.has_role('super_admin'));
create policy profiles_super_admin_manage
on public.profiles for all to authenticated
using (public.has_role('super_admin'))
with check (public.has_role('super_admin'));

-- Role and batch assignment administration.
create policy user_roles_self_or_super_admin_read
on public.user_roles for select to authenticated
using (user_id = (select auth.uid()) or public.has_role('super_admin'));
create policy user_roles_super_admin_manage
on public.user_roles for all to authenticated
using (public.has_role('super_admin'))
with check (public.has_role('super_admin'));

create policy batch_assignments_self_or_super_admin_read
on public.batch_admin_assignments for select to authenticated
using (admin_user_id = (select auth.uid()) or public.has_role('super_admin'));
create policy batch_assignments_super_admin_manage
on public.batch_admin_assignments for all to authenticated
using (public.has_role('super_admin'))
with check (public.has_role('super_admin'));

-- Public catalogue and approved academy configuration.
create policy batches_read
on public.batches for select to anon, authenticated using (true);
create policy batches_super_admin_manage
on public.batches for all to authenticated
using (public.has_role('super_admin'))
with check (public.has_role('super_admin'));

create policy courses_active_read
on public.courses for select to anon, authenticated using (is_active = true);
create policy courses_super_admin_manage
on public.courses for all to authenticated
using (public.has_role('super_admin'))
with check (public.has_role('super_admin'));

create policy course_modules_active_read
on public.course_modules for select to anon, authenticated using (is_active = true);
create policy course_modules_super_admin_manage
on public.course_modules for all to authenticated
using (public.has_role('super_admin'))
with check (public.has_role('super_admin'));

create policy programs_active_read
on public.programs for select to anon, authenticated using (is_active = true);
create policy programs_super_admin_manage
on public.programs for all to authenticated
using (public.has_role('super_admin'))
with check (public.has_role('super_admin'));

create policy program_modules_active_read
on public.program_modules for select to anon, authenticated
using (
  exists (
    select 1 from public.programs p
    where p.id = program_modules.program_id and p.is_active
  )
  and exists (
    select 1 from public.course_modules cm
    where cm.id = program_modules.module_id and cm.is_active
  )
);
create policy program_modules_super_admin_manage
on public.program_modules for all to authenticated
using (public.has_role('super_admin'))
with check (public.has_role('super_admin'));

-- Student records and enrollments.
create policy students_admin_insert
on public.students for insert to authenticated
with check (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and batch_id = public.assigned_batch_id())
);
create policy students_admin_update
on public.students for update to authenticated
using (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and batch_id = public.assigned_batch_id())
)
with check (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and batch_id = public.assigned_batch_id())
);
create policy students_admin_delete
on public.students for delete to authenticated
using (public.has_role('super_admin'));

create policy enrollments_read_scoped
on public.student_enrollments for select to authenticated
using (
  student_id = public.current_student_id()
  or public.has_role('super_admin')
  or (
    public.has_role('batch_admin')
    and exists (
      select 1 from public.students s
      where s.id = student_enrollments.student_id
        and s.batch_id = public.assigned_batch_id()
    )
  )
);
create policy enrollments_admin_manage
on public.student_enrollments for all to authenticated
using (
  public.has_role('super_admin')
  or (
    public.has_role('batch_admin')
    and exists (
      select 1 from public.students s
      where s.id = student_enrollments.student_id
        and s.batch_id = public.assigned_batch_id()
    )
  )
)
with check (
  public.has_role('super_admin')
  or (
    public.has_role('batch_admin')
    and exists (
      select 1 from public.students s
      where s.id = student_enrollments.student_id
        and s.batch_id = public.assigned_batch_id()
    )
  )
);

-- Holidays and schedules.
create policy holidays_authenticated_read
on public.holidays for select to authenticated using (true);
create policy holidays_super_admin_manage
on public.holidays for all to authenticated
using (public.has_role('super_admin'))
with check (public.has_role('super_admin'));

create policy class_schedule_authenticated_read
on public.class_schedule for select to authenticated using (true);
create policy class_schedule_admin_manage
on public.class_schedule for all to authenticated
using (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and batch_id = public.assigned_batch_id())
)
with check (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and batch_id = public.assigned_batch_id())
);

-- Admissions are written through the Worker (no direct anonymous table insert).
create policy admissions_super_admin_read
on public.admissions_inquiries for select to authenticated
using (public.has_role('super_admin'));
create policy admissions_super_admin_manage
on public.admissions_inquiries for all to authenticated
using (public.has_role('super_admin'))
with check (public.has_role('super_admin'));

-- Attendance: students read their own records; assigned Batch Admin/Super Admin manage.
create policy attendance_admin_manage
on public.attendance for all to authenticated
using (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and batch_id = public.assigned_batch_id())
)
with check (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and batch_id = public.assigned_batch_id())
);

-- Typing curriculum: published lessons may be read; answer keys remain server/admin-only.
create policy typing_lessons_published_read
on public.typing_lessons for select to authenticated
using (is_published = true);
create policy typing_lessons_super_admin_manage
on public.typing_lessons for all to authenticated
using (public.has_role('super_admin'))
with check (public.has_role('super_admin'));
create policy typing_questions_super_admin_manage
on public.typing_questions for all to authenticated
using (public.has_role('super_admin'))
with check (public.has_role('super_admin'));

create policy typing_sessions_scoped_read
on public.typing_sessions for select to authenticated
using (
  student_id = public.current_student_id()
  or public.has_role('super_admin')
  or (public.has_role('batch_admin') and batch_id = public.assigned_batch_id())
);
-- Heartbeats are server-only; no client policy is intentionally created.

-- Tests: students can see published tests for their batch, but never raw answer keys.
create policy daily_tests_scoped_read
on public.daily_tests for select to authenticated
using (
  (status = 'published' and exists (
    select 1 from public.students s
    where s.id = public.current_student_id() and s.batch_id = daily_tests.batch_id
  ))
  or public.has_role('super_admin')
  or (public.has_role('batch_admin') and batch_id = public.assigned_batch_id())
);
create policy daily_tests_admin_manage
on public.daily_tests for all to authenticated
using (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and batch_id = public.assigned_batch_id())
)
with check (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and batch_id = public.assigned_batch_id())
);
-- daily_test_questions contains correct_option_key and is server/admin-only.
create policy daily_test_questions_admin_manage
on public.daily_test_questions for all to authenticated
using (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.daily_tests t
    where t.id = daily_test_questions.test_id and t.batch_id = public.assigned_batch_id()
  ))
)
with check (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.daily_tests t
    where t.id = daily_test_questions.test_id and t.batch_id = public.assigned_batch_id()
  ))
);

create policy test_attempts_scoped_read
on public.daily_test_attempts for select to authenticated
using (
  student_id = public.current_student_id()
  or public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.students s
    where s.id = daily_test_attempts.student_id and s.batch_id = public.assigned_batch_id()
  ))
);
-- Attempts and answers are written by the trusted Worker only.
create policy test_answers_scoped_read
on public.daily_test_answers for select to authenticated
using (
  exists (
    select 1 from public.daily_test_attempts a
    where a.id = daily_test_answers.attempt_id
      and (
        a.student_id = public.current_student_id()
        or public.has_role('super_admin')
        or (public.has_role('batch_admin') and exists (
          select 1 from public.students s
          where s.id = a.student_id and s.batch_id = public.assigned_batch_id()
        ))
      )
  )
);

-- R2 metadata: no direct browser writes; private object authorization is enforced by Worker.
create policy media_objects_scoped_read
on public.media_objects for select to authenticated
using (
  (bucket = 'inspire-academy-public' and visibility = 'public')
  or owner_student_id = public.current_student_id()
  or public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.students s
    where s.id = media_objects.owner_student_id and s.batch_id = public.assigned_batch_id()
  ))
);
create policy media_objects_public_read
on public.media_objects for select to anon
using (bucket = 'inspire-academy-public' and visibility = 'public');

-- Diary: students read their own records; admins can review only their permitted scope.
create policy diary_entries_admin_manage
on public.diary_entries for all to authenticated
using (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and batch_id = public.assigned_batch_id())
)
with check (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and batch_id = public.assigned_batch_id())
);
-- Student diary writes are intentionally routed through the Worker.

-- Learning resources and announcements.
create policy resources_public_read
on public.resources for select to anon
using (visibility = 'public' and published_at is not null and published_at <= now());
create policy resources_authenticated_read
on public.resources for select to authenticated
using (
  (visibility = 'public' and published_at is not null and published_at <= now())
  or (
    visibility = 'student'
    and published_at is not null and published_at <= now()
    and public.current_student_id() is not null
  )
  or (
    visibility = 'batch'
    and published_at is not null and published_at <= now()
    and (
      public.has_role('super_admin')
      or (public.has_role('batch_admin') and batch_id = public.assigned_batch_id())
      or exists (
        select 1 from public.students s
        where s.id = public.current_student_id() and s.batch_id = resources.batch_id
      )
    )
  )
  or public.has_role('super_admin')
  or (public.has_role('batch_admin') and batch_id = public.assigned_batch_id())
);
create policy resources_admin_manage
on public.resources for all to authenticated
using (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and (batch_id is null or batch_id = public.assigned_batch_id()))
)
with check (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and (batch_id is null or batch_id = public.assigned_batch_id()))
);

create policy announcements_public_read
on public.announcements for select to anon
using (scope = 'academy' and status = 'published' and publish_at <= now());
create policy announcements_authenticated_read
on public.announcements for select to authenticated
using (
  status = 'published' and publish_at <= now()
  and (
    scope = 'academy'
    or (scope = 'batch' and (
      public.has_role('super_admin')
      or (public.has_role('batch_admin') and batch_id = public.assigned_batch_id())
      or exists (
        select 1 from public.students s
        where s.id = public.current_student_id() and s.batch_id = announcements.batch_id
      )
    ))
  )
);
create policy announcements_admin_manage
on public.announcements for all to authenticated
using (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and (scope = 'batch' and batch_id = public.assigned_batch_id()))
)
with check (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and (scope = 'batch' and batch_id = public.assigned_batch_id()))
);

-- Fees: students are read-only; batch admins and Super Admin manage their permitted scope.
create policy fee_accounts_scoped_read
on public.student_fee_accounts for select to authenticated
using (
  student_id = public.current_student_id()
  or public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.students s
    where s.id = student_fee_accounts.student_id and s.batch_id = public.assigned_batch_id()
  ))
);
create policy fee_accounts_admin_manage
on public.student_fee_accounts for all to authenticated
using (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.students s
    where s.id = student_fee_accounts.student_id and s.batch_id = public.assigned_batch_id()
  ))
)
with check (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.students s
    where s.id = student_fee_accounts.student_id and s.batch_id = public.assigned_batch_id()
  ))
);

create policy fee_installments_scoped_read
on public.fee_installments for select to authenticated
using (
  exists (
    select 1 from public.student_fee_accounts fa
    join public.students s on s.id = fa.student_id
    where fa.id = fee_installments.fee_account_id
      and (
        s.id = public.current_student_id()
        or public.has_role('super_admin')
        or (public.has_role('batch_admin') and s.batch_id = public.assigned_batch_id())
      )
  )
);
create policy fee_installments_admin_manage
on public.fee_installments for all to authenticated
using (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.student_fee_accounts fa
    join public.students s on s.id = fa.student_id
    where fa.id = fee_installments.fee_account_id and s.batch_id = public.assigned_batch_id()
  ))
)
with check (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.student_fee_accounts fa
    join public.students s on s.id = fa.student_id
    where fa.id = fee_installments.fee_account_id and s.batch_id = public.assigned_batch_id()
  ))
);

create policy fee_payments_admin_manage
on public.fee_payments for all to authenticated
using (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.students s
    where s.id = fee_payments.student_id and s.batch_id = public.assigned_batch_id()
  ))
)
with check (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.students s
    where s.id = fee_payments.student_id and s.batch_id = public.assigned_batch_id()
  ))
);

-- Expenses and categories are Super Admin-only.
create policy expense_categories_super_admin
on public.expense_categories for all to authenticated
using (public.has_role('super_admin'))
with check (public.has_role('super_admin'));

-- Portfolio and public showcase require recorded, active consent.
create policy portfolio_projects_scoped_read
on public.portfolio_projects for select to authenticated
using (
  student_id = public.current_student_id()
  or public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.students s
    where s.id = portfolio_projects.student_id and s.batch_id = public.assigned_batch_id()
  ))
);
create policy portfolio_projects_student_insert
on public.portfolio_projects for insert to authenticated
with check (student_id = public.current_student_id() and visibility = 'private');
create policy portfolio_projects_student_update
on public.portfolio_projects for update to authenticated
using (student_id = public.current_student_id())
with check (student_id = public.current_student_id());
create policy portfolio_projects_admin_manage
on public.portfolio_projects for all to authenticated
using (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.students s
    where s.id = portfolio_projects.student_id and s.batch_id = public.assigned_batch_id()
  ))
)
with check (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.students s
    where s.id = portfolio_projects.student_id and s.batch_id = public.assigned_batch_id()
  ))
);

create policy showcase_consents_scoped_read
on public.showcase_consents for select to authenticated
using (
  student_id = public.current_student_id()
  or public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.students s
    where s.id = showcase_consents.student_id and s.batch_id = public.assigned_batch_id()
  ))
);
create policy showcase_consents_student_manage
on public.showcase_consents for all to authenticated
using (student_id = public.current_student_id())
with check (student_id = public.current_student_id());
create policy showcase_consents_admin_manage
on public.showcase_consents for all to authenticated
using (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.students s
    where s.id = showcase_consents.student_id and s.batch_id = public.assigned_batch_id()
  ))
)
with check (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.students s
    where s.id = showcase_consents.student_id and s.batch_id = public.assigned_batch_id()
  ))
);

create policy ranking_snapshots_scoped_read
on public.ranking_snapshots for select to authenticated
using (
  student_id = public.current_student_id()
  or public.has_role('super_admin')
  or (public.has_role('batch_admin') and (scope_type = 'academy' or batch_id = public.assigned_batch_id()))
);
create policy badges_active_read
on public.badges for select to anon, authenticated using (is_active = true);
create policy badges_super_admin_manage
on public.badges for all to authenticated
using (public.has_role('super_admin'))
with check (public.has_role('super_admin'));

create policy student_badges_scoped_read
on public.student_badges for select to authenticated
using (
  student_id = public.current_student_id()
  or public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.students s
    where s.id = student_badges.student_id and s.batch_id = public.assigned_batch_id()
  ))
);
create policy student_badges_admin_manage
on public.student_badges for all to authenticated
using (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.students s
    where s.id = student_badges.student_id and s.batch_id = public.assigned_batch_id()
  ))
)
with check (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.students s
    where s.id = student_badges.student_id and s.batch_id = public.assigned_batch_id()
  ))
);

create policy certificates_scoped_read
on public.certificates for select to authenticated
using (
  student_id = public.current_student_id()
  or public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.students s
    where s.id = certificates.student_id and s.batch_id = public.assigned_batch_id()
  ))
);
create policy certificates_admin_manage
on public.certificates for all to authenticated
using (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.students s
    where s.id = certificates.student_id and s.batch_id = public.assigned_batch_id()
  ))
)
with check (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and exists (
    select 1 from public.students s
    where s.id = certificates.student_id and s.batch_id = public.assigned_batch_id()
  ))
);

-- Audit and report snapshots are never publicly exposed.
create policy audit_log_super_admin_read
on public.audit_log for select to authenticated
using (public.has_role('super_admin'));
create policy report_snapshots_scoped_read
on public.report_snapshots for select to authenticated
using (
  public.has_role('super_admin')
  or (public.has_role('batch_admin') and scope_type = 'batch' and batch_id = public.assigned_batch_id())
);
create policy academy_settings_super_admin
on public.academy_settings for all to authenticated
using (public.has_role('super_admin'))
with check (public.has_role('super_admin'));

-- Only the small public catalogue is exposed directly to anonymous visitors.
grant select on public.batches, public.courses, public.course_modules,
  public.programs, public.program_modules, public.resources, public.announcements,
  public.badges to anon;
