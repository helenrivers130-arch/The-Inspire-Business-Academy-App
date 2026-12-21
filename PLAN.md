# The Inspire Business Academy App — Execution Plan

**Last reviewed:** 2026-12-19 19:55 PKT  
**Working branch:** `main` only  
**Overall status:** Secure Supabase foundation, Cloudflare Pages/R2 runtime and several database-backed workflows are implemented. The application is **not yet production-ready**: owner Auth settings, real end-to-end workflows, remaining modules and manual acceptance are still outstanding.

## Project references

- GitHub: https://github.com/helenrivers130-arch/The-Inspire-Business-Academy-App
- Supabase project: `xunmyolqmmqdroopzsnm` (EU West)
- Cloudflare Pages project: `the-inspire-business-academy-app`
- Stable hostname: `https://the-inspire-business-academy-app.pages.dev`
- Cloudflare R2: `inspire-academy-private`, `inspire-academy-public` (both EU)
- Owner Super Admin: `theinspirebusinessacademy@gmail.com`

## Status legend

- [x] Implemented and independently verified
- [~] Implemented; live or end-to-end verification remains
- [ ] Pending
- [!] Requires owner action/decision

## 1. Repository and release engineering

- [x] Audit the Google AI Studio React + TypeScript + Vite project and retain the existing Stitch-inspired UI.
- [x] Commit the project plan, roadmap, working rules and handoff document.
- [x] Move 59 AI Studio/Stitch reference files out of public assets into `design-reference/aistudio`.
- [x] Use npm lockfile only; `.npmrc` contains `legacy-peer-deps=true`; remove Bun lockfiles.
- [x] Pin patched transitive `glob` and `minimatch` dependencies through npm overrides.
- [x] CI checks TypeScript, unit tests, dependency audit and production build.
- [x] Commits `7cf1ac6` and `0e4286a` fix stale Student Progress/holiday dates; CI #380/#381 passed and both exact commits deployed successfully with Pages Functions enabled.
- [x] Added migration `20261219145304_persist_typing_diagnostics.sql`: weak-key, weak-finger and layout-confusion coaching telemetry now persists via a guarded heartbeat wrapper; server remains authoritative for score, active time, attendance and completion. CI #408 passed for the typing diagnostics checkpoint; latest learning-ops code checkpoint `531e0c4` passed CI #437. Its Pages deployment was still in clone/build queue at last check. Earlier Pages code deployment `c357380` succeeded.
- [x] Reconciled Supabase migration history with GitHub: 70 applied versions and 70 SQL files, exact 1:1 match.
- [x] Lecture Archive + watch receipts, syllabus curriculum + per-batch pacing + student sign-offs, and Hall of Fame now have database tables and scoped RLS. WPM config and Spotlight overrides persist in `academy_settings`; public config exposes only those two keys.
- [x] Hall of Fame insertion and public spotlight selection now require active `public_showcase` consent; public homepage only ranks students with active consent.
- [x] Added validated typing curriculum import: each configured lesson can contain exactly 10 questions with `mcq`, `short` or `long` types; answer keys remain admin-only. SQL import function tested inside a transaction and rolled back; live `typing_questions` count remains 0.
- [x] Added secure Batch Admin invitation Edge Function (`invite-batch-admin`, JWT required), assignment/revoke RPCs, invite password setup and reset-email UI. No invite has been sent and no Batch Admin account/assignment was created.
- [x] Removed a duplicate active-assignment index and simplified `academy_settings` RLS; Supabase warning count for multiple permissive policies reduced from 42 to 41.
- [x] Added immutable monthly report/ranking snapshot persistence with scoped RLS and a single transactional RPC; rollback-only test passed and left both snapshot tables empty.
- [x] Removed fabricated Student of the Month, Hall of Fame score/date, parent token and OTP previews, and stale hardcoded attendance/payment/badge dates. Parent View is disabled because approved PRD excludes parent accounts; no simulated OTP or browser-only magic links remain.
- [x] Final demo-data inventory: zero operational rows across student/admission/attendance/fee/expense/test/diary/resource/announcement/portfolio/certificate/typing-session/question/lecture/progress/ranking/report/Hall of Fame/admin-assignment tables. Kept 10 approved typing lessons and 10 approved syllabus nodes.
- [x] Removed the fabricated Hall of Fame date and fixed `94` score; archive now uses the calculated composite score and current date.
- [x] Database inventory verified: no student, attendance, admission, payment, expense, test, diary, resource, announcement, portfolio, certificate, typing-session or admin-assignment records. Baseline configuration remains (4 batches, 100 class schedule rows, 10 published typing lessons, 10 syllabus curriculum nodes, courses/modules/program settings, one owner profile/role). No operational records were deleted because none existed.
- [~] Latest main checkpoint `c61f5d6` removes stale parent token and demo Hall of Fame fixtures and fixes stale `session.batchId` references to `assignedBatchId`. CI #518 TypeScript, unit tests and production build passed; Cloudflare Pages deployment `818c6c09-354a-4ba2-85e6-75e46a411f5c` succeeded with Functions enabled. Latest docs sync `08dc145` passed CI #527; its Pages build is still running.
- [x] Latest commit `88e6ae9` passed CI #354 and Pages deployment `c88806db-d33f-4367-bbfc-bfa4b2682609`; Pages Functions and both EU R2 bindings are enabled.
- [x] Keep changes directly on `main`; do not create pull requests.

## 2. Live infrastructure baseline

- [x] Reuse the existing Supabase project; do not create a second project.
- [x] Confirm the specified owner Auth account exists and assign its protected `super_admin` role.
- [x] Apply 70 forward-only Supabase migrations; all 70 applied versions match timestamped SQL files in `supabase/migrations/`.
- [x] Verify 52 public base tables, 124 public RLS policies and 0 public tables without RLS.
- [x] Live row-count audit of all 52 public tables and both R2 buckets: operational/test record tables and both buckets are empty (students, admissions inquiries, attendance, diary, fees/installments, expenses, tests/attempts, resources, announcements, portfolio, holidays, typing sessions/heartbeats, notes, badges, certificates, snapshots and read/progress receipts). No demo operational records were found to delete. Retained academy configuration: 4 batches, 100 class-schedule rows, 10 courses, 12 course modules/program modules, 1 All-in-One program, 6 expense categories, 10 published typing curriculum lessons, 4 academy settings, 1 owner profile and 1 Super Admin role. These are configuration/curriculum, not demo student records.
- [x] Create private and public R2 buckets in EU jurisdiction.
- [x] Configure Pages project with Supabase public URL/anon key variables and R2 bindings.
- [x] Latest code Pages deployment for `cbc0825` completed successfully (`87478e23-5668-46f7-a2c6-8dfc4a026205`) with `uses_functions=true` and both EU R2 bindings.
- [!] Supabase Auth leaked-password protection is still disabled; owner must enable it in the Dashboard.
- [!] Supabase Auth Site URL and invite redirect allowlist require manual Dashboard verification:
  `https://the-inspire-business-academy-app.pages.dev/student/login?type=invite`.

## 3. Authentication and student provisioning

- [x] Replace demo login shortcuts with Supabase Auth and trusted role loading from protected `user_roles`.
- [x] Add owner profile and `super_admin` role for `theinspirebusinessacademy@gmail.com`.
- [x] Add secure invite/activation UI; student sets password through the Supabase invite flow.
- [x] Deploy `create-student` Supabase Edge Function with JWT verification enabled.
- [x] Admin Add Student calls Pages `POST /api/v1/students`, which validates JWT/role and proxies to `create-student`.
- [x] Provisioning creates Auth invite, profile, role, student record, fee account, enrollment and scheduled installments.
- [~] Student provisioning code and activation link are implemented; real invitation email, activation and first login have not been live-tested.
- [ ] Verify Super Admin can access all batches and Batch Admin is limited to exactly one assigned batch.
- [ ] Verify students can access only their own records and cannot call privileged operations.

## 4. Public admissions

- [x] Public admissions form uses Pages `POST /api/v1/admissions` and Supabase Edge Function `submit-admission`.
- [x] Server-side validation and a honeypot are implemented.
- [x] The Edge Function computes a contact fingerprint; database limits are 3 submissions per contact/hour and 50 total/hour.
- [x] `public.submit_admission_inquiry` is executable only by `service_role`; `anon` and `authenticated` cannot execute it.
- [x] Super Admin inquiry list loads persisted records and status updates write to Supabase.
- [x] SQL submission function was tested inside a rolled-back transaction; no test inquiry was persisted.
- [~] Live browser/HTTP submission and admin follow-up workflow still need verification.
- [ ] Add Cloudflare Turnstile if the owner wants CAPTCHA protection; the consent checkbox is not CAPTCHA.

## 5. Attendance, holidays and diary

- [x] Attendance loads from Supabase; scoped mark, bulk mark, edit and delete operations are database-backed.
- [x] Academy holidays load from and save to Supabase; only Super Admin can create them.
- [x] Attendance calendar uses the academy-local date/month and does not show misleading 100% values when there is no attendance data.
- [x] Diary composer fields are represented in `diary_entries`.
- [x] Student RLS permits only own draft creation/edit/deletion and submission for review.
- [x] `diary_entry_media` links diary entries to up to four private R2 media objects.
- [x] Diary image helper validates, resizes/compresses and uploads through Pages Worker; private reads/deletes are permission-checked.
- [x] Admin diary feedback/review and moderation deletion persist to Supabase; moderation attempts R2 cleanup.
- [~] Attendance, holiday, diary and private R2 flows have not yet been live-tested with real signed-in student/admin sessions.

## 6. Fees, installment plans and receipts

- [x] Fee payments load from Supabase and are inserted through the authenticated database path.
- [x] Database triggers validate student/fee account, batch scope and remaining balance.
- [x] Database generates receipt number, verification nonce and verification hash; browser does not generate authoritative receipt identity.
- [x] Payments can be linked to an installment; payment triggers update installment paid amount/status.
- [x] Receipts are immutable; corrections use Super Admin-only reversal with actor bound to the authenticated user.
- [x] `save_student_fee_plan` atomically validates and persists plan rows/settings; plan replacement is blocked once payments exist.
- [x] Installment guard prevents manual financial-value/paid-status tampering; unpaid rows may be waived/reopened.
- [x] Admin Fees and student-management quick-payment forms await database success before showing receipt confirmation.
- [~] Fee plan, payment, reversal and receipt display have not yet been live-tested with a real student account.
- [ ] Add a public receipt-verification page/endpoint using the stored nonce/hash.
- [ ] Verify partial payments, installment allocation, reversal and balance recalculation end to end.

## 7. Cloudflare Pages Functions and R2

- [x] Pages Functions are configured in `functions/api/v1/[[path]].ts`.
- [x] `GET /api/v1/health`.
- [x] `POST /api/v1/media` — authenticated upload, role/batch scope, MIME/signature and size validation.
- [x] `GET /api/v1/media/:id` — permission-checked private/public read.
- [x] `DELETE /api/v1/media/:id` — permission-checked delete/soft-delete.
- [x] `POST /api/v1/students` — authenticated admin proxy to student provisioning.
- [x] `POST /api/v1/admissions` — public proxy to admissions Edge Function.
- [x] R2 media bytes stay in Cloudflare R2; Supabase stores metadata/object keys only.
- [x] Pages environment has public Supabase URL/anon key only; no service-role key or R2 credential is in frontend/GitHub.
- [x] Latest Pages deployment for `eaf1894` succeeded (`190a6657-ddc6-49fc-98f2-fb48256fe1a2`); build and deploy stages succeeded, Functions and both EU R2 bindings are enabled.
- [ ] Live-test upload/read/delete for private R2 objects with student, Batch Admin and Super Admin roles.
- [!] Configure a public-media custom domain only after owner/domain approval; keep private media inaccessible publicly.

## 8. PWA and UI QA

- [x] `vite-plugin-pwa`, manifest, install icons, Apple touch icon, offline page and update prompt are in place.
- [x] Large content images are excluded from precache; last verified precache was approximately 1.06 MB.
- [x] Date defaults use the academy timezone (`Asia/Karachi`), not fixed demo dates.
- [~] PWA install/update/offline behavior still needs Android, iPhone and desktop verification.
- [ ] Verify mobile/tablet/desktop layouts, Urdu RTL, accessibility and every route.
- [!] The separate Stitch UI code ZIP is not attached; the supplied planning ZIP contains the six Markdown planning documents. Pixel-level comparison to the Stitch HTML/CSS source remains blocked until the UI ZIP is provided.
- [x] PRD says “No parent accounts”; stale parent token/Hall of Fame fixtures and browser-only magic-link references have been removed. Parent View remains disabled.

## 9. Remaining Supabase integration

- [~] Expenses: latest code removes a false receipt-attestation claim and uses academy-local month; verify whether expense CRUD is fully database-backed before marking complete.
- [~] Daily tests: Supabase CRUD, answer-key-safe student delivery, timed attempts, answer autosave, server-side scoring, single-attempt enforcement and 19:00 PKT answer release are implemented; real student end-to-end verification remains.
- [x] Daily Typing: 10 published lessons are database-backed; batch first-20-minute slots use Asia/Karachi time; start requires at least 12 minutes remaining; weekday/holiday/attendance checks run server-side; heartbeat/session lifecycle is persisted through authenticated RPCs; WPM/accuracy are calculated server-side from the submitted passage and server-counted active time; direct client session/heartbeat writes are denied.
- [~] Daily Typing: server-authoritative slots, active time, WPM/accuracy and coaching telemetry remain intact. Student 10-question assessment UI, automatic MCQ marking, manual short/long review queue and Super Admin inline lesson editor are implemented. One attempt per student per lesson is enforced; typing WPM/accuracy remain separate from assessment marks. Real-student/admin end-to-end acceptance remains pending; certificate criteria/issuance remain open.
- [x] Learning resources and per-student open/completion progress are database-backed with user-scoped RLS.
- [x] Announcement publishing and per-student read acknowledgements are database-backed; receipts are authenticated-user scoped by RLS.
- [~] Portfolio projects: Supabase persistence, private R2 media-object references, student CRUD, admin visibility moderation and explicit consent-scoped public reads are implemented. Live student/admin browser acceptance remains pending; no demo portfolio or consent rows exist.
- [ ] Certificates and public certificate verification.
- [x] Internal student notes and manual award badges are database-backed with batch-scoped admin RLS; students can read their own badges, while internal notes remain admin-only.
- [x] Persistent audit events: authenticated-only `append_audit_event` RPC writes actor/action/entity/reason to append-only `audit_log`; anon execute is denied; Super Admin can load latest 500 entries. No test audit rows were created.
- [x] Batch Admin invitation, assignment/revoke RPCs and reset-email workflow are implemented; no real invite or assignment has been created.
- [x] Removed stale parent-token/demo fixtures; approved PRD says no parent accounts and Parent View remains disabled.
- [x] Hall of Fame records and monthly report/ranking snapshots persist through scoped RLS and transactional RPCs.
- [ ] Generate/commit TypeScript database types after schema stabilizes.
- [~] Typing assessment: six SQL migrations applied and recorded; 76 migrations are present in Supabase. CI #535 passed TypeScript, unit tests and production build; Cloudflare Pages production deployment for `f99292b` is queued. Verify deployment and complete real-account acceptance before marking production-ready.

## 10. Security and quality follow-up

- [x] Security advisor no longer reports public execution on the RLS auto-enable function. Current findings: nine authenticated-callable SECURITY DEFINER RPC warnings (daily-test, typing and protected admin/report RPCs); review each function, preserve auth checks and keep anon execution denied, leaked-password protection disabled, and one informational finding for private `admission_submission_limits` with no client policies.
- [x] Current security findings: leaked-password protection is disabled; nine authenticated-callable SECURITY DEFINER warnings remain; one RLS-enabled private table has no client policy by design. Keep reviewing without weakening access.
- [x] Performance advisor currently reports 41 multiple-permissive-policy warnings, 43 unindexed foreign-key findings and 40 unused-index findings; auth RLS init-plan warnings for the new student admin tables were removed.
- [ ] Review/consolidate the remaining 41 permissive-policy warnings without weakening RLS.
- [!] Owner confirmed Supabase Free plan has no built-in backup system. No automatic backup/recovery guarantee; before important operational data is entered, consider manual exports or a plan with managed backups.
- [ ] Run a complete role/batch isolation review across every API and table.
- [ ] Run a production smoke test for health, auth, student invite, admissions, diary, fees and R2.
- [ ] Obtain owner manual acceptance; do not mark production-ready before it is received.

## Latest continuation checkpoint (2026-12-19, 19:55 PKT)

- [x] Added `docs/ONE_WEEK_MANUAL_TEST_PLAN.md` with a seven-day owner QA sequence, test-data safeguards and an explicit end-of-week cleanup gate. It is a test plan, not evidence that manual tests passed.

- [x] Audited all public-table row counts directly in the live Supabase project before any cleanup. No demo/student/transactional records existed, so no DELETE/TRUNCATE was run. Permanent academy setup and the 10 typing lessons were preserved.
- [x] Removed two stale fixed dates: Student Progress now checks attendance using `getAcademyToday()`; Admin Settings initializes new holiday dates using `getAcademyToday()`.
- [~] CI #380 and #381 passed; the two date-fix commits have successful Pages deployments with Functions enabled.
- [x] Lecture Archive, watch receipts, syllabus curriculum, batch pacing, student sign-offs, Hall of Fame and spotlight/WPM settings are database-backed with scoped RLS.
- [x] Active Batch Admin assignments load from `batch_admin_assignments`; secure invitation, assignment/revoke RPCs and reset-email UI are implemented. No invite or assignment exists yet.
- [ ] Complete typing weak-key/finger diagnostics and lesson editor. Certificate issuance must remain gated until completion criteria are explicitly configured and audited.
- [x] Parent portal remains disabled per the approved PRD (no parent accounts); stale parent-token and OTP demo fixtures were removed.

## Immediate next actions

1. Finish remaining typing question student UI and lesson editor, then run real-user acceptance after the owner creates authorized test accounts.
2. Manually configure Supabase Auth Site URL/redirect allowlist and enable leaked-password protection in the Dashboard.
3. Live-test student invite, admissions, attendance, diary/R2 and fees using authorized test accounts; do not create fake production data.
4. Implement receipt verification and Turnstile if approved.
5. Continue remaining modules listed above and clear RLS performance warnings.
6. Keep this checklist, `PROJECT_ROADMAP.md` and `docs/NEW_CHAT_HANDOFF.md` synchronized.

## Operating rules

- Commit directly to `main`; no pull requests.
- Preserve the existing approved UI and avoid unnecessary redesign.
- Never use Supabase Storage; all media belongs in Cloudflare R2.
- Never expose service-role keys, R2 credentials or private tokens in frontend code or GitHub.
- Do not delete/overwrite existing data or perform destructive migrations without explicit approval.
- Do not reintroduce demo students, payments, attendance, diary entries or inquiries.
- Distinguish code complete, automated test pass, deployment pass, live verification and owner acceptance.


## Latest continuation checkpoint (2026-12-21)

- [~] Added secure student typing assessments after verified completed lessons; MCQs are auto-marked server-side and short/long answers require assigned-admin review. Assessment score is separate from WPM/accuracy.
- [~] Added student access to completed lesson assessments from both the completed-session screen and Lesson Progress.
- [~] Added Super Admin inline lesson editor for title, passage, target WPM and the 10-question set; retained the existing JSON import path.
- [x] Assessment RLS and RPCs added; answer keys are not returned to students. Elevated helper functions are in the non-exposed private schema behind invoker wrappers.
- [x] No demo/test/operational records were inserted. Five migrations applied; live migration history is 75 entries.
- [ ] Run main-branch CI and verify Pages deployment; the current CI workflow triggers on pushes to main only.
- [ ] Complete authorized real-student and admin acceptance; keep certificate issuance gated until criteria are approved.
