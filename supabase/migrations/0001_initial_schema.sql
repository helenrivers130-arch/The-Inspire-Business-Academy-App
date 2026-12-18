-- The Inspire Business Academy — Canonical PostgreSQL Schema & RLS
-- Version: 2.0 (aligned with 05_Backend_Schema.md)

create extension if not exists pgcrypto;

-- 1. Profiles & Roles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  email text not null unique,
  phone text,
  avatar_object_id uuid,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'ur')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.batches (
  id uuid primary key default gen_random_uuid(),
  batch_number integer not null unique check (batch_number between 1 and 4),
  group_type text not null check (group_type in ('girls', 'boys')),
  start_time time not null,
  end_time time not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('super_admin', 'batch_admin', 'student')),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create table if not exists public.batch_admin_assignments (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid not null references public.profiles(id) on delete cascade,
  batch_id uuid not null references public.batches(id),
  assigned_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  constraint no_self_assignment check (admin_user_id <> assigned_by)
);

create unique index if not exists idx_one_active_batch_per_admin
  on public.batch_admin_assignments (admin_user_id)
  where revoked_at is null;

-- 2. Students & Activation Tokens
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.profiles(id),
  student_code text not null unique,
  full_name text not null,
  father_name text not null,
  date_of_birth date not null,
  cnic text not null,
  phone text not null,
  guardian_phone text not null,
  address text not null,
  gender text not null check (gender in ('female', 'male', 'other')),
  qualification text not null,
  profile_photo_object_id uuid,
  batch_id uuid not null references public.batches(id),
  admission_date date not null,
  status text not null default 'active' check (status in ('active', 'left', 'inactive')),
  left_at timestamptz,
  left_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_students_batch_status_date on public.students (batch_id, status, admission_date);

create table if not exists public.activation_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  token_hash text not null unique,
  purpose text not null check (purpose in ('initial_activation', 'password_reset')),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  revoked_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 3. Academy Catalog, Enrollments, Holidays & Schedules
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  is_flagship boolean not null default false,
  is_active boolean not null default true,
  display_order integer not null default 0
);

create table if not exists public.course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  name text not null,
  description text,
  display_order integer not null default 0,
  is_active boolean not null default true
);

create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  is_active boolean not null default true
);

create table if not exists public.program_modules (
  program_id uuid not null references public.programs(id) on delete cascade,
  module_id uuid not null references public.course_modules(id) on delete cascade,
  primary key (program_id, module_id)
);

create table if not exists public.student_enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  program_id uuid not null references public.programs(id),
  status text not null default 'active' check (status in ('active', 'completed', 'withdrawn')),
  start_date date not null,
  end_date date,
  duration_months integer not null check (duration_months > 0),
  total_fee numeric(12,2) not null check (total_fee >= 0),
  admission_fee numeric(12,2) not null check (admission_fee >= 0),
  fee_includes_admission boolean not null default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.holidays (
  id uuid primary key default gen_random_uuid(),
  holiday_date date not null unique,
  title text not null,
  description text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.class_schedule (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches(id) on delete cascade,
  weekday integer not null check (weekday between 1 and 5),
  activity_code text not null,
  label text not null,
  start_time time not null,
  end_time time not null,
  display_order integer not null,
  is_active boolean not null default true
);

create table if not exists public.admissions_inquiries (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  full_name text not null,
  phone text not null,
  email text,
  preferred_batch_number integer check (preferred_batch_number between 1 and 4),
  qualification text,
  message text,
  status text not null default 'new' check (status in ('new', 'contacted', 'enrolled', 'archived')),
  created_at timestamptz not null default now()
);

-- 4. Attendance
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  batch_id uuid not null references public.batches(id),
  attendance_date date not null,
  status text not null check (status in ('present', 'absent', 'leave', 'holiday')),
  check_in_at timestamptz,
  check_out_at timestamptz,
  late_minutes integer not null default 0 check (late_minutes >= 0),
  marked_by uuid references public.profiles(id),
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, attendance_date)
);

create index if not exists idx_attendance_batch_date on public.attendance (batch_id, attendance_date);

-- 5. Typing (Daily Typing for students; public typing is strictly unpersisted/segregated)
create table if not exists public.typing_lessons (
  id uuid primary key default gen_random_uuid(),
  lesson_number integer not null check (lesson_number between 1 and 10),
  language text not null check (language in ('en', 'ur')),
  title text not null,
  content text not null,
  target_wpm integer not null default 30,
  is_published boolean not null default true,
  display_order integer not null,
  unique (lesson_number, language)
);

create table if not exists public.typing_questions (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.typing_lessons(id) on delete cascade,
  question_type text not null check (question_type in ('mcq', 'short', 'long', 'passage')),
  prompt text not null,
  options jsonb,
  answer_key jsonb,
  max_score numeric(6,2) not null default 10,
  display_order integer not null
);

create table if not exists public.typing_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  batch_id uuid not null references public.batches(id),
  lesson_id uuid not null references public.typing_lessons(id),
  language text not null check (language in ('en', 'ur')),
  session_date date not null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  active_seconds integer not null default 0 check (active_seconds >= 0 and active_seconds <= 1200),
  status text not null default 'in_progress' check (status in ('in_progress', 'completed', 'incomplete')),
  server_wpm numeric(6,2) not null default 0,
  accuracy_percent numeric(5,2) not null default 0,
  error_count integer not null default 0,
  score numeric(6,2) not null default 0,
  created_at timestamptz not null default now(),
  unique (student_id, session_date)
);

create table if not exists public.typing_heartbeats (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.typing_sessions(id) on delete cascade,
  received_at timestamptz not null default now(),
  client_sequence integer not null,
  accepted_active_seconds integer not null,
  integrity_flags jsonb default '{}'::jsonb
);

-- 6. Daily Tests (19:00 PKT answer key release)
create table if not exists public.daily_tests (
  id uuid primary key default gen_random_uuid(),
  test_date date not null,
  batch_id uuid not null references public.batches(id),
  title text not null,
  duration_seconds integer not null default 1500,
  question_count integer not null check (question_count between 20 and 40),
  status text not null default 'draft' check (status in ('draft', 'published', 'closed')),
  scheduled_start timestamptz not null,
  scheduled_end timestamptz not null,
  answer_key_release_at timestamptz not null,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (test_date, batch_id)
);

create table if not exists public.daily_test_questions (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.daily_tests(id) on delete cascade,
  prompt text not null,
  options jsonb not null,
  correct_option_key text not null,
  points numeric(6,2) not null default 1,
  display_order integer not null
);

create table if not exists public.daily_test_attempts (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.daily_tests(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  server_score numeric(6,2),
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted', 'expired')),
  integrity_flags jsonb default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (test_id, student_id)
);

create table if not exists public.daily_test_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.daily_test_attempts(id) on delete cascade,
  question_id uuid not null references public.daily_test_questions(id) on delete cascade,
  selected_option_key text not null,
  answered_at timestamptz not null default now(),
  unique (attempt_id, question_id)
);

-- 7. Diary, Resources, Announcements & R2 Media Metadata
create table if not exists public.media_objects (
  id uuid primary key default gen_random_uuid(),
  bucket text not null check (bucket in ('inspire-academy-private', 'inspire-academy-public')),
  object_key text not null unique,
  owner_student_id uuid references public.students(id),
  mime_type text not null,
  byte_size integer not null check (byte_size > 0),
  checksum text,
  visibility text not null check (visibility in ('private', 'public')),
  uploaded_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  batch_id uuid not null references public.batches(id),
  entry_date date not null,
  topic text not null,
  summary text not null,
  image_object_id uuid references public.media_objects(id),
  status text not null default 'pending' check (status in ('draft', 'pending', 'reviewed')),
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  feedback text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, entry_date)
);

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  module_id uuid references public.course_modules(id),
  resource_type text not null check (resource_type in ('pdf', 'workbook', 'prompt_pack', 'external_video', 'guide')),
  object_id uuid references public.media_objects(id),
  external_url text,
  visibility text not null default 'student' check (visibility in ('public', 'student', 'batch')),
  batch_id uuid references public.batches(id),
  published_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  scope text not null check (scope in ('academy', 'batch')),
  batch_id uuid references public.batches(id),
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  publish_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. Fees & Expenses (Strictly Separated)
create table if not exists public.student_fee_accounts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null unique references public.students(id) on delete cascade,
  total_fee numeric(12,2) not null check (total_fee >= 0),
  admission_fee numeric(12,2) not null check (admission_fee >= 0),
  fee_includes_admission boolean not null default true,
  duration_months integer not null check (duration_months > 0),
  installment_amount numeric(12,2) not null check (installment_amount >= 0),
  discount_total numeric(12,2) not null default 0 check (discount_total >= 0),
  adjustment_total numeric(12,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.fee_installments (
  id uuid primary key default gen_random_uuid(),
  fee_account_id uuid not null references public.student_fee_accounts(id) on delete cascade,
  installment_number integer not null,
  due_date date not null,
  amount_due numeric(12,2) not null check (amount_due >= 0),
  status text not null default 'scheduled' check (status in ('scheduled', 'partial', 'paid', 'overdue', 'waived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (fee_account_id, installment_number)
);

create table if not exists public.fee_payments (
  id uuid primary key default gen_random_uuid(),
  fee_account_id uuid not null references public.student_fee_accounts(id),
  student_id uuid not null references public.students(id),
  amount numeric(12,2) not null check (amount > 0),
  paid_at timestamptz not null default now(),
  payment_method text not null check (payment_method in ('cash', 'bank_transfer', 'jazzcash', 'easypaisa')),
  reference text,
  receipt_number text not null unique,
  recorded_by uuid references public.profiles(id),
  notes text,
  reversed_at timestamptz,
  reversal_reason text,
  created_at timestamptz not null default now()
);

create index if not exists idx_fee_payments_paid_student on public.fee_payments (paid_at, student_id);

create table if not exists public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  is_active boolean not null default true,
  display_order integer not null default 0
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category_id uuid not null references public.expense_categories(id),
  amount numeric(12,2) not null check (amount > 0),
  expense_date date not null,
  payment_method text not null,
  vendor text,
  description text,
  receipt_object_id uuid references public.media_objects(id),
  recorded_by uuid references public.profiles(id),
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  voided_at timestamptz,
  void_reason text
);

create index if not exists idx_expenses_date_cat on public.expenses (expense_date, category_id);

-- 9. Portfolio, Consent, Ranking, Badges & Certificates
create table if not exists public.portfolio_projects (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  title text not null,
  description text,
  skills text[] default '{}',
  image_object_id uuid references public.media_objects(id),
  external_video_url text,
  repo_url text,
  live_url text,
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.showcase_consents (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  consent_type text not null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  recorded_by uuid references public.profiles(id),
  evidence_note text
);

create table if not exists public.ranking_snapshots (
  id uuid primary key default gen_random_uuid(),
  period_type text not null check (period_type in ('weekly', 'monthly', 'all_time')),
  period_start date not null,
  period_end date not null,
  scope_type text not null check (scope_type in ('academy', 'batch')),
  batch_id uuid references public.batches(id),
  student_id uuid not null references public.students(id),
  typing_score numeric(5,2) not null,
  test_score numeric(5,2) not null,
  diary_score numeric(5,2) not null,
  attendance_score numeric(5,2) not null,
  punctuality_score numeric(5,2) not null,
  overall_score numeric(5,2) not null,
  rank integer not null,
  calculated_at timestamptz not null default now()
);

create table if not exists public.badges (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  criteria jsonb not null default '{}'::jsonb,
  is_active boolean not null default true
);

create table if not exists public.student_badges (
  student_id uuid not null references public.students(id) on delete cascade,
  badge_id uuid not null references public.badges(id),
  awarded_at timestamptz not null default now(),
  period_start date,
  period_end date,
  awarded_by uuid references public.profiles(id),
  primary key (student_id, badge_id, awarded_at)
);

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  credential_title text not null,
  certificate_number text not null unique,
  issued_at timestamptz not null default now(),
  status text not null default 'valid' check (status in ('valid', 'revoked')),
  verification_token_hash text not null unique,
  issued_by uuid references public.profiles(id),
  revoked_at timestamptz
);

-- 10. Audit Log, Settings & Report Snapshots
create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.profiles(id),
  action text not null,
  entity_type text not null,
  entity_id text not null,
  before_data jsonb,
  after_data jsonb,
  reason text,
  ip_hash text,
  user_agent_summary text,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_created_actor on public.audit_log (created_at, actor_user_id);

create table if not exists public.academy_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

create table if not exists public.report_snapshots (
  id uuid primary key default gen_random_uuid(),
  period_month text not null,
  generated_at timestamptz not null default now(),
  generated_by uuid references public.profiles(id),
  scope_type text not null check (scope_type in ('academy', 'batch')),
  batch_id uuid references public.batches(id),
  payload jsonb not null,
  schema_version text not null default '2.0'
);

-- 11. Trusted Role Helpers & RLS Policies (Deny by Default)
create or replace function public.has_role(target_role text)
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = target_role
  );
$$;

create or replace function public.assigned_batch_id()
returns uuid language sql stable security definer as $$
  select batch_id from public.batch_admin_assignments
  where admin_user_id = auth.uid() and revoked_at is null
  limit 1;
$$;

create or replace function public.current_student_id()
returns uuid language sql stable security definer as $$
  select id from public.students where user_id = auth.uid() limit 1;
$$;

alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.attendance enable row level security;
alter table public.typing_sessions enable row level security;
alter table public.daily_tests enable row level security;
alter table public.daily_test_questions enable row level security;
alter table public.daily_test_attempts enable row level security;
alter table public.diary_entries enable row level security;
alter table public.student_fee_accounts enable row level security;
alter table public.fee_payments enable row level security;
alter table public.expenses enable row level security;
alter table public.audit_log enable row level security;

create policy "profiles_self_or_admin" on public.profiles
  for select using (id = auth.uid() or public.has_role('super_admin') or public.has_role('batch_admin'));

create policy "students_isolation_select" on public.students
  for select using (
    user_id = auth.uid()
    or public.has_role('super_admin')
    or (public.has_role('batch_admin') and batch_id = public.assigned_batch_id())
  );

create policy "attendance_isolation_select" on public.attendance
  for select using (
    student_id = public.current_student_id()
    or public.has_role('super_admin')
    or (public.has_role('batch_admin') and batch_id = public.assigned_batch_id())
  );

create policy "fees_isolation_select" on public.fee_payments
  for select using (
    student_id = public.current_student_id()
    or public.has_role('super_admin')
    or (
      public.has_role('batch_admin') and exists (
        select 1 from public.students s where s.id = fee_payments.student_id and s.batch_id = public.assigned_batch_id()
      )
    )
  );

create policy "expenses_super_admin_only" on public.expenses
  for all using (public.has_role('super_admin'));

create policy "audit_append_only_select" on public.audit_log
  for select using (public.has_role('super_admin'));
