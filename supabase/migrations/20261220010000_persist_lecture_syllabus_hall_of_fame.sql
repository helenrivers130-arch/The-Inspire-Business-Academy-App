-- Persist lecture archive, syllabus pacing/checkpoints and consent-aware Hall of Fame.
-- No student/payment/attendance demo rows are inserted by this migration.

create table if not exists public.lecture_archive (
  id uuid primary key default gen_random_uuid(),
  lecture_date date not null,
  batch_scope text not null check (batch_scope in ('all','batch')),
  batch_id uuid references public.batches(id) on delete restrict,
  module_code text not null,
  syllabus_topic_id text not null,
  title text not null check (length(btrim(title)) between 1 and 180),
  instructor_name text not null,
  summary text not null default '',
  external_video_url text not null,
  key_takeaways text[] not null default '{}'::text[],
  revision_prompt text not null default '',
  attached_resource_ids uuid[] not null default '{}'::uuid[],
  published_at date not null default (timezone('Asia/Karachi', now()))::date,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint lecture_archive_scope_batch_check check (
    (batch_scope = 'all' and batch_id is null) or
    (batch_scope = 'batch' and batch_id is not null)
  )
);
create index if not exists lecture_archive_batch_date_idx on public.lecture_archive(batch_id, lecture_date desc);
create index if not exists lecture_archive_published_date_idx on public.lecture_archive(lecture_date desc);

create table if not exists public.lecture_watches (
  id uuid primary key default gen_random_uuid(),
  lecture_id uuid not null references public.lecture_archive(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  watched_at timestamptz not null default now(),
  unique (lecture_id, student_id)
);
create index if not exists lecture_watches_student_idx on public.lecture_watches(student_id, watched_at desc);

create table if not exists public.syllabus_nodes (
  id text primary key,
  display_order integer not null unique check (display_order > 0),
  module_code text not null unique,
  module_name text not null,
  module_name_ur text not null default '',
  phase_label text not null,
  title text not null,
  sub_topics text[] not null default '{}'::text[],
  estimated_days integer not null default 1 check (estimated_days > 0),
  checkpoint_rule jsonb not null default '{}'::jsonb check (jsonb_typeof(checkpoint_rule) = 'object'),
  archived boolean not null default false,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.syllabus_batch_progress (
  id uuid primary key default gen_random_uuid(),
  node_id text not null references public.syllabus_nodes(id) on delete cascade,
  batch_number integer not null check (batch_number between 1 and 4),
  completed boolean not null default false,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (node_id, batch_number)
);
create index if not exists syllabus_batch_progress_batch_idx on public.syllabus_batch_progress(batch_number, node_id);

create table if not exists public.syllabus_student_signoffs (
  id uuid primary key default gen_random_uuid(),
  node_id text not null references public.syllabus_nodes(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  signed_by uuid not null references auth.users(id) on delete restrict,
  signed_at timestamptz not null default now(),
  unique (node_id, student_id)
);
create index if not exists syllabus_signoffs_student_idx on public.syllabus_student_signoffs(student_id, signed_at desc);

create table if not exists public.hall_of_fame (
  id uuid primary key default gen_random_uuid(),
  cycle_type text not null check (cycle_type in ('week','month')),
  cycle_label text not null,
  student_id uuid not null references public.students(id) on delete restrict,
  student_name_snapshot text not null,
  batch_label_snapshot text not null,
  composite_score numeric(6,2) not null check (composite_score between 0 and 100),
  highlight_summary text not null default '',
  archived_at timestamptz not null default now(),
  archived_by uuid references auth.users(id) on delete set null
);
create index if not exists hall_of_fame_cycle_idx on public.hall_of_fame(cycle_type, archived_at desc);
create index if not exists hall_of_fame_student_idx on public.hall_of_fame(student_id, archived_at desc);

alter table public.lecture_archive enable row level security;
alter table public.lecture_watches enable row level security;
alter table public.syllabus_nodes enable row level security;
alter table public.syllabus_batch_progress enable row level security;
alter table public.syllabus_student_signoffs enable row level security;
alter table public.hall_of_fame enable row level security;

drop policy if exists lecture_archive_scoped_read on public.lecture_archive;
create policy lecture_archive_scoped_read on public.lecture_archive for select to authenticated
using (
  private.has_role('super_admin') or
  (private.has_role('batch_admin') and batch_id = private.assigned_batch_id()) or
  (batch_scope = 'all') or
  (batch_scope = 'batch' and exists (
    select 1 from public.students s
    where s.id = private.current_student_id() and s.batch_id = lecture_archive.batch_id
  ))
);
drop policy if exists lecture_archive_admin_manage on public.lecture_archive;
create policy lecture_archive_admin_manage on public.lecture_archive for all to authenticated
using (
  private.has_role('super_admin') or
  (private.has_role('batch_admin') and batch_scope = 'batch' and batch_id = private.assigned_batch_id())
)
with check (
  private.has_role('super_admin') or
  (private.has_role('batch_admin') and batch_scope = 'batch' and batch_id = private.assigned_batch_id())
);

drop policy if exists lecture_watches_scoped_read on public.lecture_watches;
create policy lecture_watches_scoped_read on public.lecture_watches for select to authenticated
using (
  student_id = private.current_student_id() or
  private.has_role('super_admin') or
  (private.has_role('batch_admin') and exists (
    select 1 from public.students s where s.id = lecture_watches.student_id and s.batch_id = private.assigned_batch_id()
  ))
);
drop policy if exists lecture_watches_student_insert on public.lecture_watches;
create policy lecture_watches_student_insert on public.lecture_watches for insert to authenticated
with check (
  student_id = private.current_student_id() and exists (
    select 1 from public.lecture_archive l
    where l.id = lecture_id and (
      l.batch_scope = 'all' or
      exists (select 1 from public.students s where s.id = private.current_student_id() and s.batch_id = l.batch_id)
    )
  )
);
drop policy if exists lecture_watches_student_delete on public.lecture_watches;
create policy lecture_watches_student_delete on public.lecture_watches for delete to authenticated
using (student_id = private.current_student_id());

drop policy if exists syllabus_nodes_authenticated_read on public.syllabus_nodes;
create policy syllabus_nodes_authenticated_read on public.syllabus_nodes for select to authenticated using (true);
drop policy if exists syllabus_nodes_super_admin_manage on public.syllabus_nodes;
create policy syllabus_nodes_super_admin_manage on public.syllabus_nodes for all to authenticated
using (private.has_role('super_admin')) with check (private.has_role('super_admin'));

drop policy if exists syllabus_batch_progress_scoped_read on public.syllabus_batch_progress;
create policy syllabus_batch_progress_scoped_read on public.syllabus_batch_progress for select to authenticated
using (
  private.has_role('super_admin') or
  (private.has_role('batch_admin') and exists (
    select 1 from public.batches b where b.id = private.assigned_batch_id() and b.batch_number = syllabus_batch_progress.batch_number
  )) or
  exists (
    select 1 from public.students s join public.batches b on b.id = s.batch_id
    where s.id = private.current_student_id() and b.batch_number = syllabus_batch_progress.batch_number
  )
);
drop policy if exists syllabus_batch_progress_admin_manage on public.syllabus_batch_progress;
create policy syllabus_batch_progress_admin_manage on public.syllabus_batch_progress for all to authenticated
using (
  private.has_role('super_admin') or
  (private.has_role('batch_admin') and exists (
    select 1 from public.batches b where b.id = private.assigned_batch_id() and b.batch_number = syllabus_batch_progress.batch_number
  ))
)
with check (
  private.has_role('super_admin') or
  (private.has_role('batch_admin') and exists (
    select 1 from public.batches b where b.id = private.assigned_batch_id() and b.batch_number = syllabus_batch_progress.batch_number
  ))
);

drop policy if exists syllabus_signoffs_scoped_read on public.syllabus_student_signoffs;
create policy syllabus_signoffs_scoped_read on public.syllabus_student_signoffs for select to authenticated
using (
  student_id = private.current_student_id() or
  private.has_role('super_admin') or
  (private.has_role('batch_admin') and exists (
    select 1 from public.students s where s.id = syllabus_student_signoffs.student_id and s.batch_id = private.assigned_batch_id()
  ))
);
drop policy if exists syllabus_signoffs_admin_manage on public.syllabus_student_signoffs;
create policy syllabus_signoffs_admin_manage on public.syllabus_student_signoffs for all to authenticated
using (
  private.has_role('super_admin') or
  (private.has_role('batch_admin') and exists (
    select 1 from public.students s where s.id = syllabus_student_signoffs.student_id and s.batch_id = private.assigned_batch_id()
  ))
)
with check (
  signed_by = auth.uid() and (
    private.has_role('super_admin') or
    (private.has_role('batch_admin') and exists (
      select 1 from public.students s where s.id = syllabus_student_signoffs.student_id and s.batch_id = private.assigned_batch_id()
    ))
  )
);

drop policy if exists hall_of_fame_public_consent_read on public.hall_of_fame;
create policy hall_of_fame_public_consent_read on public.hall_of_fame for select to anon, authenticated
using (private.has_active_showcase_consent(student_id));
drop policy if exists hall_of_fame_admin_scoped_read on public.hall_of_fame;
create policy hall_of_fame_admin_scoped_read on public.hall_of_fame for select to authenticated
using (
  private.has_role('super_admin') or
  (private.has_role('batch_admin') and exists (
    select 1 from public.students s where s.id = hall_of_fame.student_id and s.batch_id = private.assigned_batch_id()
  ))
);
drop policy if exists hall_of_fame_admin_insert on public.hall_of_fame;
create policy hall_of_fame_admin_insert on public.hall_of_fame for insert to authenticated
with check (
  private.has_role('super_admin') or
  (private.has_role('batch_admin') and exists (
    select 1 from public.students s where s.id = hall_of_fame.student_id and s.batch_id = private.assigned_batch_id()
  ))
);
drop policy if exists hall_of_fame_super_admin_delete on public.hall_of_fame;
create policy hall_of_fame_super_admin_delete on public.hall_of_fame for delete to authenticated
using (private.has_role('super_admin'));

revoke all on public.lecture_archive, public.lecture_watches, public.syllabus_nodes,
  public.syllabus_batch_progress, public.syllabus_student_signoffs, public.hall_of_fame
from public, anon, authenticated;
grant select on public.lecture_archive, public.lecture_watches, public.syllabus_nodes,
  public.syllabus_batch_progress, public.syllabus_student_signoffs, public.hall_of_fame to authenticated;
grant insert, update, delete on public.lecture_archive, public.lecture_watches,
  public.syllabus_batch_progress, public.syllabus_student_signoffs, public.hall_of_fame to authenticated;
grant select on public.hall_of_fame to anon;

insert into public.syllabus_nodes
  (id, display_order, module_code, module_name, module_name_ur, phase_label, title, sub_topics, estimated_days, checkpoint_rule)
values
  ('syl-1',1,'COMP_BASICS','Computer Basics','کمپیوٹر بیسکس','Phase 1 · Foundation','OS Architecture, File Hygiene & Safe Internet Workflows',array['Windows 11 shortcuts','Folder hierarchy & cloud backups','Browser security & phishing defense'],5,'{"minTestPercent":75,"minTypingWpmEn":25}'::jsonb),
  ('syl-2',2,'MS_OFFICE','MS Office Suite','ایم ایس آفس سوٹ','Phase 1 · Office Automation','MS Word, Excel Formulas (VLOOKUP/IF) & PowerPoint Pitch Decks',array['Word Table of Contents & Mail Merge','Excel VLOOKUP, SUMIF & PKR Invoices','Executive Presentation Layouts'],14,'{"minTestPercent":80,"minTypingWpmEn":30,"requireManualAdminSignOff":true}'::jsonb),
  ('syl-3',3,'BILINGUAL_TYPING','Bilingual Typing & Office Automation','دو لسانی ٹائپنگ اور آفس آٹومیشن','Phase 1 · Daily Core Track','English QWERTY & Urdu Phonetic 10-Lesson Touch Typing',array['Alternating Mon–Fri EN/UR rhythm','12-minute compulsory active focus rule','Zero-look home row precision'],20,'{"minTypingWpmEn":35,"minTypingWpmUr":25}'::jsonb),
  ('syl-4',4,'GRAPHIC_DESIGN','Graphic Design','گرافک ڈیزائننگ','Phase 2 · Creative Studio','Brand Identity, Typography & Social Media Creative Layouts',array['Color hierarchy & grid balance','High-CTR YouTube thumbnail composition','Print-ready flyers & business cards'],12,'{"minTestPercent":75,"requirePortfolioDeliverable":true}'::jsonb),
  ('syl-5',5,'VIDEO_EDITING','Video Editing','ویڈیو ایڈیٹنگ','Phase 2 · Creative Studio','Timeline Storytelling, Audio Mastering & External Showcase Export',array['Pacing cuts & B-roll layering','Noise suppression & color grading','YouTube / Google Drive portfolio linking'],10,'{"minTestPercent":75,"requirePortfolioDeliverable":true}'::jsonb),
  ('syl-6',6,'YOUTUBE','YouTube','یوٹیوب','Phase 3 · Creator Economy','Channel Creation, Video SEO & Monetization Guidelines',array['Channel Creation & Settings','Video Editing & Thumbnail Design','SEO, Video Optimization & Monetization'],8,'{"minTestPercent":75}'::jsonb),
  ('syl-7',7,'FACEBOOK','Facebook','فیس بک','Phase 3 · Social Growth','Professional Page Dashboards, Content Strategy & Meta Ads',array['Page & Professional Dashboard Creation','Content Strategy & Audience Growth','Facebook Marketing & Ads'],8,'{"minTestPercent":75}'::jsonb),
  ('syl-8',8,'WEB_DEV','Web Development','ویب ڈویلپمنٹ','Phase 4 · Web Engineering','Semantic HTML5, Responsive CSS Grid & Client Website Engineering',array['Accessible HTML structure','Mobile-first responsive layouts (390px–1440px)','Live deployment workflow'],14,'{"minTestPercent":80,"requirePortfolioDeliverable":true}'::jsonb),
  ('syl-9',9,'AI_WEB_DEV','AI Website Development','اے آئی ویب سائٹ ڈویلپمنٹ','Phase 4 · AI Engineering','AI-Assisted Website Design, Frontend Hosting & Coding Assistants',array['Website Design using AI Tools','Basics of Frontend & Hosting','Using AI Coding Assistants'],10,'{"minTestPercent":80,"requirePortfolioDeliverable":true}'::jsonb),
  ('syl-10',10,'ANDROID_DEV','Android App Development','اینڈرائیڈ ایپ ڈویلپمنٹ','Phase 5 · Mobile Capstone','Android Studio, AI No-Code/Low-Code Builders & Play Store Guidelines',array['Android Studio & Basic Concepts','No-Code / Low-Code & AI App Builders','App Publishing & Play Store Guidelines'],12,'{"minTestPercent":80,"requireManualAdminSignOff":true}'::jsonb)
on conflict (id) do nothing;

