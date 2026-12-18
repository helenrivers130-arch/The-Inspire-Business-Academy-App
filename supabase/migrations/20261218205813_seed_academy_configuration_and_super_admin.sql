-- Initial, non-customer academy configuration. Idempotent inserts only.
-- No sample students, payments, attendance, inquiries, testimonials, or demo accounts are created.

insert into public.batches (batch_number, group_type, start_time, end_time)
values
  (1, 'girls', '10:00', '12:00'),
  (2, 'boys',  '12:00', '14:00'),
  (3, 'girls', '14:00', '16:00'),
  (4, 'boys',  '17:00', '19:00')
on conflict (batch_number) do nothing;

insert into public.courses (code, name, description, is_flagship, is_active, display_order)
values
  ('COMPUTER_BASICS', 'Computer Basics', 'Foundational computer and digital skills.', true, true, 1),
  ('MS_OFFICE', 'MS Office', 'Microsoft Word, Excel and PowerPoint.', true, true, 2),
  ('GRAPHIC_DESIGN', 'Graphic Design', 'Graphic design foundations and practice.', true, true, 3),
  ('VIDEO_EDITING', 'Video Editing', 'Video editing foundations and practice.', true, true, 4),
  ('WEB_DEVELOPMENT', 'Web Development', 'Modern website development foundations.', true, true, 5),
  ('BILINGUAL_TYPING', 'Bilingual Typing & Office Automation', 'English and Urdu typing with office automation.', true, true, 6),
  ('YOUTUBE', 'YouTube', 'YouTube content creation and channel skills.', true, true, 7),
  ('FACEBOOK', 'Facebook', 'Facebook content and page management skills.', true, true, 8),
  ('AI_WEBSITE_DEVELOPMENT', 'AI Website Development', 'Website creation using AI-assisted workflows.', true, true, 9),
  ('ANDROID_APP_DEVELOPMENT', 'Android App Development', 'Android application development foundations.', true, true, 10)
on conflict (code) do nothing;

insert into public.course_modules (course_id, name, description, display_order, is_active)
select c.id, v.module_name, v.module_description, v.module_order, true
from (values
  ('COMPUTER_BASICS','Computer Basics','Computer fundamentals and operating system skills.',1),
  ('MS_OFFICE','Microsoft Word','Document creation and formatting.',1),
  ('MS_OFFICE','Microsoft Excel','Spreadsheets, formulas and data handling.',2),
  ('MS_OFFICE','Microsoft PowerPoint','Presentation creation and delivery.',3),
  ('GRAPHIC_DESIGN','Graphic Design','Design principles and visual communication.',1),
  ('VIDEO_EDITING','Video Editing','Video editing and production workflows.',1),
  ('WEB_DEVELOPMENT','Web Development','Frontend and website development.',1),
  ('BILINGUAL_TYPING','Bilingual Typing & Office Automation','English and Urdu typing and office automation.',1),
  ('YOUTUBE','YouTube','YouTube channel and content workflows.',1),
  ('FACEBOOK','Facebook','Facebook page and content workflows.',1),
  ('AI_WEBSITE_DEVELOPMENT','AI Website Development','AI-assisted website development workflows.',1),
  ('ANDROID_APP_DEVELOPMENT','Android App Development','Android application development workflows.',1)
) as v(course_code,module_name,module_description,module_order)
join public.courses c on c.code=v.course_code
where not exists (
  select 1 from public.course_modules cm
  where cm.course_id=c.id and cm.name=v.module_name
);

insert into public.programs (code, name, description, is_active)
values ('ALL_IN_ONE', 'All-in-One Program', 'The academy flagship program including all ten subject groups and the MS Office submodules.', true)
on conflict (code) do nothing;

insert into public.program_modules (program_id, module_id)
select p.id, cm.id
from public.programs p
cross join public.course_modules cm
where p.code='ALL_IN_ONE'
  and not exists (
    select 1 from public.program_modules pm
    where pm.program_id=p.id and pm.module_id=cm.id
  );

insert into public.class_schedule (batch_id, weekday, activity_code, label, start_time, end_time, display_order, is_active)
select
  b.id,
  d.weekday,
  s.activity_code,
  case when b.batch_number=4 and s.activity_code='revision' then 'Maghrib Prayer' else s.label end,
  b.start_time + make_interval(mins => s.start_offset),
  b.start_time + make_interval(mins => s.end_offset),
  s.display_order,
  true
from public.batches b
cross join generate_series(1,5) as d(weekday)
cross join (values
  ('typing','Daily Typing',0,20,1),
  ('revision','Revision',20,45,2),
  ('daily_test','Daily Test',45,70,3),
  ('teacher_lecture','Teacher Lecture',70,105,4),
  ('daily_diary','Daily Diary',105,120,5)
) as s(activity_code,label,start_offset,end_offset,display_order)
where not exists (
  select 1 from public.class_schedule cs
  where cs.batch_id=b.id
    and cs.weekday=d.weekday
    and cs.activity_code=s.activity_code
);

insert into public.academy_settings (key, value)
values
  ('timezone', to_jsonb('Asia/Karachi'::text)),
  ('currency', to_jsonb('PKR'::text)),
  ('workdays', '[1,2,3,4,5]'::jsonb),
  ('flagship_program_code', to_jsonb('ALL_IN_ONE'::text))
on conflict (key) do nothing;

-- Link the already verified owner Auth account to the academy's trusted Super Admin role.
insert into public.profiles (id, display_name, email, preferred_language, is_active)
select u.id, 'Super Admin', lower(u.email), 'en', true
from auth.users u
where lower(u.email) = lower('theinspirebusinessacademy@gmail.com')
on conflict (id) do nothing;

insert into public.user_roles (user_id, role, created_by)
select p.id, 'super_admin', p.id
from public.profiles p
where lower(p.email) = lower('theinspirebusinessacademy@gmail.com')
on conflict (user_id, role) do nothing;
