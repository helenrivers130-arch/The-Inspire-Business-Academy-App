# New Chat Handoff — The Inspire Business Academy App

Last updated: 2026-12-19  
Repository: https://github.com/helenrivers130-arch/The-Inspire-Business-Academy-App  
Working branch: `main`  
Current main docs commit: `08dc1453911d483933d24ad55a412e0c39a5b010`; CI #527 passed. Code checkpoint `c61f5d6` passed CI #518 and deployed successfully to Cloudflare Pages as `818c6c09-354a-4ba2-85e6-75e46a411f5c` with Functions enabled. Latest docs-only Pages deployment for `08dc145` was in build stage at last check.

## 1. Project and infrastructure

- Product: The Inspire Business Academy App.
- Frontend: React + TypeScript + Vite.
- Backend: Supabase project `xunmyolqmmqdroopzsnm`.
- Hosting/API: Cloudflare Pages project `the-inspire-business-academy-app`, production branch `main`.
- Stable Pages hostname: `https://the-inspire-business-academy-app.pages.dev`.
- Cloudflare account: `f390228b0fddbba9afab8b704eeed2ce`.
- R2 buckets (EU jurisdiction):
  - `inspire-academy-private` — private student/admin media.
  - `inspire-academy-public` — public academy assets.
- Cloudflare Pages production variables currently present:
  - `SUPABASE_URL`
  - `SUPABASE_ANON_KEY`
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `ACADEMY_TIMEZONE=Asia/Karachi`
- Pages Functions R2 bindings:
  - `PRIVATE_BUCKET` → `inspire-academy-private`
  - `PUBLIC_BUCKET` → `inspire-academy-public`
- Only the public Supabase anon/publishable key is used in browser/Pages configuration. No service-role key is committed to GitHub or exposed to the frontend. Supabase Edge Functions use their server-side managed secret.
- Latest successful production code deployment: `87478e23-5668-46f7-a2c6-8dfc4a026205` for commit `cbc0825`; latest migration/privilege hardening commit `18e9825` deployment is queued., with build/deploy successful, `uses_functions=true` and both EU R2 bindings.

## 2. Supabase status

- 52 public base tables.
- 124 public RLS policies.
- All 52 public tables have RLS enabled.
- Security advisor: leaked-password protection remains disabled; an informational finding also notes the private `admission_submission_limits` table intentionally has RLS and no client policies. Enable this manually in Supabase Auth settings.
- Performance advisor: 41 `multiple_permissive_policies` warnings, 43 unindexed foreign-key findings, 40 unused-index findings and one no-primary-key info finding. Review remaining warnings carefully; do not weaken access.
- A live count audit across all 52 public tables found no demo/operational records. The following operational tables are empty:
  - `students`: 0
  - `admissions_inquiries`: 0
  - `diary_entries`: 0
  - `fee_payments`: 0
  - `attendance`: 0
  - `holidays`: 0
- The owner account `theinspirebusinessacademy@gmail.com` has the `super_admin` role.
- Supabase Auth Site URL and invite redirect allowlist still need a manual dashboard check. Required invite redirect:
  `https://the-inspire-business-academy-app.pages.dev/student/login?type=invite`.

### Auth and student provisioning

- Admin and student sign-in use Supabase Auth; the app loads trusted roles from `user_roles` and profile/student scope from Supabase.
- Demo/local admin and student login shortcuts were removed.
- Supabase Edge Function `create-student` is deployed with JWT verification enabled (version 4 at last check).
- Admin Add Student → Pages API `POST /api/v1/students` → `create-student` Edge Function.
- Provisioning creates the Auth invite, profile, student role, student row, fee account, enrollment and scheduled installments. The response includes the activation link.
- Student invite activation is wired to `/student/login?type=invite`; the student sets a password and then signs in.
- Student provisioning has not yet been live-tested with a real invite. Do not create fake production students.

### Public admissions

- Pages API `POST /api/v1/admissions` proxies to Supabase Edge Function `submit-admission` (version 2 at last check).
- `submit-admission` intentionally has JWT verification disabled because the public admissions form has no signed-in user. It validates the request server-side, computes the contact fingerprint server-side, and invokes the database RPC using the Edge Function's service role.
- `public.submit_admission_inquiry` is executable only by `service_role`; checks confirmed `anon=false`, `authenticated=false`, `service_role=true`.
- Database limits: 3 submissions per contact fingerprint per hour and 50 total per hour, plus a honeypot field.
- The RPC was tested inside a transaction and rolled back; no test inquiry remains. The live browser/HTTP form has not yet been tested.
- Cloudflare Turnstile is not yet integrated. The current consent checkbox is not represented as CAPTCHA.

### Attendance and diary

- Attendance is loaded from Supabase and attendance mark/update/delete/bulk actions use the database.
- Academy holidays are loaded and saved in Supabase.
- Diary composer fields are represented in `diary_entries`; student policies permit students to insert/update/delete only their own drafts and submit drafts for review.
- `diary_entry_media` links diary entries to up to four private R2 media objects.
- Student diary image workflow uses `src/lib/mediaUpload.ts`: validate, resize/compress, upload via Pages Worker, store media metadata in Supabase, and load private media through authenticated Worker reads.
- Admin diary review/feedback and moderation deletion are database-backed; moderation deletion also attempts R2 cleanup.
- Diary/R2 workflows are implemented but have not been live-tested with a real student session.

### Fees and receipts

- Fee payment records are loaded from Supabase.
- Payment creation is database-backed and calls the fee-payment trigger, which:
  - checks admin role and assigned batch,
  - checks fee account/student match,
  - prevents payments above the remaining total balance or selected installment balance,
  - generates the receipt number from a database sequence,
  - generates a verification nonce and SHA-256 verification hash,
  - sets the authenticated recorder,
  - updates installment paid amount/status when an installment is selected.
- Receipts are immutable after creation; corrections use the Super Admin-only reversal workflow. Reversal actor must match the authenticated Super Admin.
- Installment plans are saved through `public.save_student_fee_plan`, which validates the plan total and rows, blocks plan replacement after payments exist, and creates fee-installment rows atomically.
- The installment guard prevents manual changes to financial amounts/paid status; paid status comes from the payment ledger. Unpaid rows may be waived/reopened.
- `AdminFeesPage` and the student-management quick-payment form await database success before showing receipt confirmation.
- Receipt verification hash/nonce are stored and shown on the receipt, but a public receipt-verification page/endpoint is still pending.
- Fee plan/payment flows have not been live-tested with a real student account.

### Latest continuation checkpoint (2026-12-19)

- Supabase migration history and GitHub SQL filenames: 70 applied versions, 70 files, exact 1:1 match.
- Live schema: 52 public base tables; all 52 have RLS enabled; 124 public policies.
- Demo-data cleanup audit found no operational demo rows; no DELETE/TRUNCATE was run. Academy setup and approved curriculum were preserved.
- Lecture Archive, watch receipts, syllabus pacing/checkpoints, Hall of Fame, WPM settings and spotlight overrides are database-backed with scoped RLS and consent checks.
- Batch Admin invitation/assignment/revoke and reset-email workflows are implemented; no invitation or assignment has been created.
- Typing curriculum import supports up to 10 lessons and exactly 10 typed questions per configured lesson; answer keys are admin-only.
- CI #518 passed TypeScript, unit tests and production build for code checkpoint `c61f5d6`; Pages deployment `818c6c09-354a-4ba2-85e6-75e46a411f5c` succeeded with Functions enabled. Latest docs sync CI #527 passed; docs deployment is still in build stage.
- Current advisor review: nine authenticated-callable SECURITY DEFINER warnings, 41 multiple-permissive-policy warnings, 43 unindexed-FK findings, 40 unused-index findings; leaked-password protection remains disabled.
- Parent View remains disabled because the approved PRD excludes parent accounts.

### Daily typing

- Ten lessons from the existing academy curriculum are seeded in `public.typing_lessons`; the seed uses `ON CONFLICT DO NOTHING` so later Super Admin edits are not overwritten.
- Batch typing slots are the first 20 minutes of the class, Monday–Friday, using `Asia/Karachi` and the live `public.batches.start_time`:
  - Batch 1: 10:00–10:20 AM; Batch 2: 12:00–12:20 PM.
  - Batch 3: 2:00–2:20 PM; Batch 4: 5:00–5:20 PM.
- Start is blocked if fewer than 12 minutes remain in the slot (so start is allowed only in its first 8 minutes). Minimum server-counted active time is 720 seconds; the slot ends at 1,200 seconds.
- `get_student_typing_status()` checks the authenticated student's active record, active batch, weekday, holiday calendar, attendance and today's existing session. `start_student_typing_session()` serializes duplicate starts and creates/resumes the one-session-per-student/day record.
- `heartbeat_student_typing_session()` validates session ownership and sequence, re-checks attendance/holiday/slot expiry, stores the submitted passage text and calculates WPM/accuracy/errors in PostgreSQL. Active seconds are credited only when text changes within the bounded heartbeat interval (4–15 seconds, capped at 10 seconds per heartbeat); the browser does not submit score counters or active seconds.
- Direct client INSERT/UPDATE/DELETE on `typing_sessions` is revoked. Students/admins have scoped SELECT only. `typing_heartbeats` denies anon/authenticated table access; heartbeats are written by the protected RPC.
- Student page now loads published lessons and session history from Supabase, has no fixed date/preview state, and keeps only a per-session local passage autosave for reload recovery. The database remains the score/time source. Super Admin JSON curriculum import upserts lessons; database trigger blocks lesson edits/deletes while a student session is in progress.
- No student or typing-session rows exist yet; real-student journey and slot timing cannot be accepted until an authorized real student account is available. Do not create fake student records.
- Not yet implemented: weak-key/finger diagnostics persistence, full inline lesson editor UI, and typing milestone certificate issuance. JSON curriculum import is available and database-backed.

### Announcement read receipts

- Added `announcement_reads` with unique `(announcement_id, user_id)` and per-user SELECT/INSERT RLS. Receipts can only be created by the signed-in user for an announcement visible through the existing announcements RLS policy.
- Student Learning Hub loads persisted receipts and only marks a notice read after the database upsert succeeds. Missing student profiles no longer fall back to another student's first record in this page.

### Persistent audit log

- Added `public.append_audit_event(text,text,text,text)` as an authenticated-only SECURITY DEFINER RPC. It derives actor identity from `auth.uid()` and verifies a trusted `user_roles` row; clients cannot supply actor identity.
- Direct table writes remain denied; anon execute is false and authenticated execute is true. The existing Super Admin SELECT-only RLS policy protects read access. Direct table writes and anon reads are also revoked at the table-grant layer.
- Frontend audit events now call the RPC; Super Admin loads the latest 500 persisted events. The live audit table is empty because no real operational actions have been generated in this project yet.

### Portfolio projects and public showcase

- `portfolio_projects` now persists project title, description, skills, category, media type, private media object ID, optional HTTPS image URL, video/live URLs and visibility.
- Students can create/update/delete their own projects under existing student RLS; Super Admin and assigned Batch Admin can moderate visibility within their scope.
- Public reads require `visibility='public'` AND an active, non-revoked `public_showcase` consent record. Consent grants/revocations persist in `showcase_consents`; student and admin roles are RLS-scoped.
- A database trigger validates that any attached media object belongs to the same student, has `portfolio` purpose and is not deleted. The frontend resolves private image objects through the authenticated media API.
- No student or portfolio rows were inserted as test/demo data. Real browser acceptance and file upload/edit/revoke/review flow remain pending.

### Student admin notes and manual badges

- Internal notes persist in `public.student_admin_notes`; they are visible only to Super Admin and assigned Batch Admin. Students cannot read internal notes.
- Manual awards persist in `public.student_award_badges`; students can read their own badges, while Super Admin and assigned Batch Admin can create/update/delete awards for their permitted batch.
- Both tables use RLS, scoped admin policies and indexed foreign keys. `updated_at` for notes is set by a database trigger.
- Context loads records from Supabase and admin UI waits for database success before showing confirmation. No note or badge rows were inserted as demo data.

### Daily tests

- Admin manual entry and JSON import persist tests and questions to Supabase; all-batches scope is Super Admin-only.
- Publishing is blocked until the complete 20–40 question set exists.
- Student question delivery uses a security-definer RPC; correct-option keys are omitted until the database release timestamp (19:00 PKT).
- Start, answer-save and submit RPCs bind the attempt to the authenticated student's own batch and one unique attempt per test.
- The 25-minute timer is enforced server-side from `started_at`; answers autosave to `daily_test_answers`, and the server computes the score from the answer key.
- Student answers are not stored in browser localStorage; offline edits remain only in the active page memory and cannot be submitted offline.
- RPC execute grants were verified: anon cannot call them, authenticated can; direct client INSERT on attempts/answers is denied. No test/student rows were inserted.
- TypeScript, 27 unit tests and production build pass; the matching commit is deployed. Real student manual journey remains unverified.

### Expenses

- Expense category lookup, creation and Super Admin-only voiding are backed by Supabase.
- RLS limits expense access to Super Admin. No fake expense rows were inserted.

## 3. Cloudflare Pages Functions and R2

Worker entry: `functions/api/v1/[[path]].ts`.

Implemented routes include:
- `GET /api/v1/health`
- `POST /api/v1/media` — authenticated upload to R2 with role, scope, MIME/signature and size checks.
- `GET /api/v1/media/:id` — authenticated private read or approved public read.
- `DELETE /api/v1/media/:id` — permission-checked delete/soft-delete.
- `POST /api/v1/students` — authenticated admin proxy to `create-student`.
- `POST /api/v1/admissions` — public proxy to `submit-admission`.

R2 bucket keys remain server-side. Database stores media metadata/object keys, not file bytes. Private reads are served through the Worker after auth/RLS checks. The media API and actual R2 upload/read/delete cycle still need live verification.

## 4. Frontend, PWA, build and CI

- UI was retained; backend wiring was added without intentionally redesigning the Stitch layout.
- Demo operational fixtures were removed from active context state. Remaining static content is academy configuration/curriculum and typing/WPM defaults, not fake students/payments.
- Date defaults use the academy timezone (`Asia/Karachi`) rather than fixed 2026 dates.
- PWA uses `vite-plugin-pwa`, web manifest, install icons, apple touch icon, install guidance, offline page and update prompt.
- Large content images are excluded from the precache; last verified precache size was approximately 1.06 MB.
- PWA install/offline/update behavior still needs Android/iPhone and desktop verification.
- Root `.npmrc` contains `legacy-peer-deps=true`; `package-lock.json` is used; `bun.lock`/ `bun.lockb` are removed.
- npm overrides pin patched transitive `glob` and `minimatch`; last verified dependency audit reported zero vulnerabilities.
- CI runs npm install, dependency audit summary, TypeScript check, unit tests and production build. CI run #374 for code commit `cbc0825` passed all steps. Matching Cloudflare deployment `87478e23-5668-46f7-a2c6-8dfc4a026205` succeeded. CI #375 for latest migration/privilege hardening commit `18e9825` passed; Pages deployment is queued. with Pages Functions enabled and both EU R2 bindings.
- Build output: Vite `dist`; Pages Functions are compiled/deployed with the Pages project.

## 5. Remaining work — next actions

1. Continue implementing remaining business modules and live QA; latest code CI run #374 and Cloudflare deployment for `cbc0825` are verified successful.
2. Manually verify Supabase Auth Site URL and allowed redirect URLs, and enable leaked-password protection.
3. Live-test Super Admin login, student invite/activation, public admissions, attendance, diary/R2 upload-read-delete, fee plan/payment/reversal using authorized real/test accounts. Do not create fake production student or inquiry records without approval.
4. Add a public receipt-verification endpoint/page using the stored nonce/hash.
5. Add Cloudflare Turnstile to public admissions if the owner wants CAPTCHA protection.
6. Continue Supabase integration for remaining modules: learning resources, announcements, portfolio, certificates, batch-admin management, persistent audit logs, parent magic links and hall-of-fame records. Student notes/manual badges are now database-backed. Typing core, weak-key/finger/layout telemetry, student assessment UI and Super Admin inline lesson editor are database-backed/implemented; real-student acceptance and certificate issuance criteria remain.
7. Review the 35 remaining multiple-permissive-policy performance warnings without weakening RLS.
8. Complete responsive visual QA and PWA install/offline/update testing on Android, iPhone and desktop.

## 6. Working rules

- Commit directly to GitHub `main`; do not create pull requests.
- Keep `PLAN.md`, `PROJECT_ROADMAP.md` and this handoff file synchronized.
- Never place Supabase service-role keys or R2 credentials in frontend code, GitHub, or Vite `VITE_*` variables.
- Use Cloudflare R2 for media; do not use Supabase Storage.
- No destructive database changes or overwriting real user data without explicit approval.
- Do not reintroduce demo users, demo students, fake payments or sample operational records.
- Preserve the current UI/design unless a functional change requires a minimal adjustment.


## 7. Latest continuation checkpoint — 2026-12-19 19:56 PKT

- Latest `main` commit: `c61f5d61c5935646aed433e108c7f0e7dad34005`.
- CI #518 completed successfully: TypeScript, unit tests and production build all passed. Earlier #515–#517 failures were caused by stale type/property and parent-token fixture references; those are fixed in the latest commit.
- Latest Pages deployment for `cb0580d` was active at clone stage; deployment for `c61f5d6` was queued behind it. Do not claim the latest commit is deployed until Cloudflare reports success.
- Supabase project `xunmyolqmmqdroopzsnm`: 70 applied migrations and 70 SQL files in GitHub, exact 1:1 version match.
- Live schema audit: 52 public base tables, all 52 with RLS enabled, 124 public policies.
- Database inventory previously confirmed no operational demo rows. No DELETE/TRUNCATE was run because there were no student/admission/attendance/payment/expense/test/diary/resource/announcement/portfolio/certificate/typing-session/lecture/progress/Hall-of-Fame/admin-assignment demo records to remove. Preserve academy configuration, batch schedules, courses/modules, owner role and approved curriculum.
- Learning-operations persistence: Lecture Archive + watch receipts, syllabus curriculum + batch pacing + student sign-offs, Hall of Fame, WPM config and spotlight overrides are database-backed with scoped RLS. Public spotlight and Hall of Fame publication require active student showcase consent.
- Typing curriculum import: Super Admin-only transactional RPC validates 1–10 lessons, and exactly 10 questions per configured lesson, supports MCQ/short/long, and keeps answer keys admin-only. No typing question rows have been created; this is curriculum setup, not test data.
- Batch Admin: secure invitation Edge Function, assignment/revoke RPCs and reset-email UI are implemented. No invite or assignment has been created.
- Monthly report/ranking snapshots are persisted through a transactional RPC with scoped RLS; snapshot tables remain empty.
- Parent magic-link/OTP demo artifacts were removed. Approved PRD says no parent accounts; Parent View remains disabled.
- Daily Typing core remains server-authoritative for slot eligibility, heartbeat, active time, WPM and accuracy. Weak-key/finger/layout coaching telemetry is persisted. Real-student end-to-end testing remains pending because no real student account exists.
- Current Supabase advisor findings: leaked-password protection disabled (owner must enable in Auth dashboard), nine authenticated-callable SECURITY DEFINER function warnings, 41 multiple-permissive-policy warnings, 43 unindexed-FK findings and 40 unused-index findings. Review without weakening RLS.
- Supabase Free plan has no managed backup. Owner should export a manual backup before adding important real records.
- `docs/ONE_WEEK_MANUAL_TEST_PLAN.md` contains the seven-day manual QA sequence. This is a plan, not evidence of manual acceptance.

## 8. Remaining work and owner-only steps

1. Run authorized real-student acceptance for the 10-question typing assessment and inline lesson editor. Define and approve explicit certificate completion criteria before any certificate issuance.
2. Complete real role/batch isolation, private R2 upload/read/delete, invite activation, admission, diary, fee and report acceptance tests using authorized real accounts.
3. Verify Auth Site URL/invite redirects and enable leaked-password protection in Supabase Dashboard.
4. Run mobile/tablet/desktop, Urdu RTL, accessibility and PWA offline/update tests.
5. Review remaining SECURITY DEFINER and performance advisor findings without weakening RLS.
6. Keep the one-week manual test data separate from actual long-term records. Do not create fake operational records.
7. Parent accounts remain out of scope per PRD; do not restore magic-link portal without an explicit product change.



## 9. Latest continuation checkpoint — 2026-12-21 19:20 PKT

- Typing assessment implementation added to the existing Supabase project; no new project/database was created.
- Added `typing_assessment_attempts` with student/lesson/session linkage, answer payload, separate automatic MCQ marks, manually marked written marks, final score, teacher feedback and review metadata. One submission per student per lesson is currently enforced.
- Student assessment is available after a verified completed 12-minute lesson session and remains accessible from Lesson Progress. The student-facing question RPC omits answer keys. MCQs are marked in the database; short/long answers stay pending until a Super Admin or the student's assigned Batch Admin reviews them.
- Typing WPM/accuracy remain separate from assessment marks and continue to use the existing server-authoritative typing session flow.
- Super Admin inline lesson editor now updates passage, title, target WPM and the 10-question JSON set. Admin review queue is scoped to the assigned batch for Batch Admins.
- Assessment helper functions that require elevated access were moved to the non-exposed `private` schema behind public SECURITY INVOKER wrappers. New assessment functions did not add to the public SECURITY DEFINER advisor findings; nine existing findings remain.
- Six SQL migrations were applied and recorded in GitHub. Supabase migration history now contains 76 applied migrations. The reviewer queue includes the short/long answer marking guide for scoped admins. No assessment submissions, sample questions, demo students or other test/operational rows were created.
- CI run #535 passed TypeScript, unit tests and production build. The Cloudflare Pages production deployment for commit `f99292b` is still queued; verify its successful completion before calling the release deployed, then perform real-student/admin browser acceptance using authorized accounts. Leaked-password protection still requires the owner to enable it in Supabase Auth settings.
- Certificates remain out of scope until their completion criteria are explicitly approved; no certificates were issued.
