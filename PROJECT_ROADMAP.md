# Project Roadmap — The Inspire Business Academy App

**Current phase:** Backend integration, persistence of remaining modules, production verification and owner manual-testing preparation.  
**Overall status:** Secure Supabase foundation, Cloudflare Pages/R2 runtime and several core workflows are implemented. The app is **not yet production-ready**.

## Milestone 1 — Repository and delivery foundation

- [x] Audit the Google AI Studio React + TypeScript + Vite repository and retain the existing UI.
- [x] Establish `PLAN.md`, `PROJECT_ROADMAP.md`, working rules and handoff documentation.
- [x] Move 59 AI Studio/Stitch reference files out of public assets.
- [x] Configure npm lockfile, `.npmrc`, remove Bun lockfiles and add patched dependency overrides.
- [x] Add CI for TypeScript, unit tests, dependency audit and production build.
- [~] Latest date-fix commits `7cf1ac6` and `0e4286a` are on `main`; CI #380/#381 passed; both exact code commits have successful Cloudflare Pages deployments with Functions enabled.

## Milestone 2 — Supabase foundation and security

- [x] Reuse the existing EU Supabase project `xunmyolqmmqdroopzsnm`.
- [x] Apply 70 forward-only migrations; all 70 applied versions match timestamped SQL files in GitHub.
- [x] Verify 52 public tables, 124 RLS policies and 0 public tables without RLS.
- [x] Seed academy configuration only: four batches, All-in-One program/12 modules, weekday schedule, Asia/Karachi timezone and PKR currency.
- [x] Assign `theinspirebusinessacademy@gmail.com` the protected `super_admin` role.
- [x] Audit all 52 public tables and both R2 buckets: no demo/operational student records or media objects exist to delete. Preserve academy setup, four batches, class schedule, program/course catalogue, expense categories, owner role and ten typing curriculum lessons.
- [x] Clear public EXECUTE access to the RLS auto-enable helper and restrict admission submission RPC to service role.
- [!] Enable leaked-password protection manually in Supabase Auth.
- [!] Supabase Free plan has no built-in backup system (owner-confirmed); consider manual exports or a managed-backup plan before important operational data is entered.
- [~] Security advisor: nine authenticated-callable SECURITY DEFINER function warnings remain; review each function and preserve authenticated ownership/role checks; anon execution is denied for protected RPCs. Performance advisor: 41 multiple-permissive policies, 43 unindexed FKs and 40 unused-index findings; the new student-admin RLS auth-initplan warnings were removed.
- [ ] Review the 41 remaining multiple-permissive-policy performance warnings without weakening RLS.

## Milestone 3 — Cloudflare Pages, Worker and R2

- [x] Create `inspire-academy-private` and `inspire-academy-public` R2 buckets in EU jurisdiction.
- [x] Bind both buckets to Pages Functions.
- [x] Configure Pages Supabase URL/anon-key variables; no service-role key or R2 credential is exposed to the browser.
- [x] Implement health, media upload/read/delete, student provisioning and admissions Pages routes.
- [x] Store media bytes in R2 and media metadata/object keys in Supabase.
- [x] Latest deployment for `88e6ae9` succeeded (`c88806db-d33f-4367-bbfc-bfa4b2682609`) with Pages Functions and both EU R2 bindings.
- [ ] Live health route could not be fetched through the connected verification surface; retry from a browser or direct HTTP test.
- [ ] Live-test private media upload/read/delete under student, Batch Admin and Super Admin scopes.
- [!] Add a custom public-media domain only after owner approval.

## Milestone 4 — Authentication, student and admissions workflows

- [x] Replace demo login shortcuts with Supabase Auth and trusted `user_roles`.
- [x] Build student invite/activation and admin provisioning flow.
- [x] Deploy `create-student` Edge Function with JWT verification and Pages admin proxy.
- [x] Provision Auth invite, profile, role, student, fee account, enrollment and installments.
- [~] Real student invite email, activation and first login still need live verification.
- [x] Implement public admissions through Pages proxy and `submit-admission` Edge Function.
- [x] Implement server-side validation, honeypot, 3-per-contact/hour and 50-global/hour rate limits.
- [x] Make the admission RPC service-role-only; verify anon/authenticated cannot execute it.
- [~] Live browser submission and admin follow-up still need verification.
- [ ] Add Cloudflare Turnstile if owner approves CAPTCHA.

## Milestone 5 — Core database-backed student operations

- [x] Attendance loading, scoped marking, bulk marking, edit and delete.
- [x] Academy holiday loading and Super Admin holiday creation.
- [x] Daily diary create/edit/draft submission, admin review/feedback and moderation deletion.
- [x] Private R2 diary attachment upload/read/delete with browser-side image processing and database metadata.
- [x] Fee payment loading, creation, receipt generation, installment linking and Super Admin reversal.
- [x] Installment plan persistence, validation, atomic replacement guard and payment-driven installment status.
- [~] Attendance, diary/R2 and fee workflows still need live end-to-end tests with real authenticated sessions.
- [ ] Add public receipt-verification page/endpoint using stored nonce/hash.

## Milestone 6 — Remaining business modules

- [x] Expenses: category lookup, expense creation and Super Admin-only audited voiding are database-backed; no fake expense records exist.
- [~] Daily tests: Supabase CRUD, secure student-safe question delivery, timed server attempts, answer autosave, server-side scoring, one-attempt lock and 19:00 PKT answer release are implemented; live student verification remains.
- [x] Daily Typing: 10 published lessons are database-backed; the first 20 minutes of each batch class are the slot; Asia/Karachi weekday, holiday and attendance checks run server-side; start requires at least 12 minutes remaining; server heartbeats persist session time; WPM/accuracy are calculated server-side from submitted passage text and server-counted active time; direct client writes are denied.
- [~] Student Daily Typing uses database lessons/history, per-session autosave and server-authoritative timing/WPM/accuracy. The student 10-question assessment UI, server-side MCQ marking, manual written-answer review queue and Super Admin inline lesson editor are implemented. Assessment marks remain separate from typing metrics. Real-account acceptance and certificate completion criteria/issuance remain open.
- [x] Learning resources and student open/completion progress are database-backed with per-user RLS.
- [x] Announcement publishing and student read acknowledgements are database-backed with user-scoped RLS.
- [~] Persist portfolio projects, student CRUD, private R2 media references, admin visibility moderation and consent-scoped public showcase reads. Live student/admin browser acceptance remains pending; no fake portfolio rows were created.
- [ ] Certificates and public verification.
- [x] Internal student notes and manual award badges are database-backed with batch-scoped admin RLS; students can read their own badges, while internal notes remain admin-only.
- [x] Persistent audit events through authenticated-only RPC; Super Admin reads append-only audit log.
- [x] Batch Admin invitation, assignment/revoke RPCs and password-reset email workflow implemented; no live invite or assignment created.
- [x] Parent magic-link demo fixtures removed; approved PRD says no parent accounts and Parent View remains disabled.
- [x] Hall of Fame and monthly report/ranking snapshots persist with scoped RLS and transactional RPCs.
- [ ] Generate TypeScript database types once schema stabilizes.

## Milestone 7 — Production QA and owner acceptance

- [x] PWA source configuration, manifest, install icons, offline page and update prompt.
- [x] Reduce PWA precache to approximately 1.06 MB and exclude large content images.
- [~] PWA install/update/offline behavior still needs Android/iPhone/desktop testing.
- [ ] Verify Auth Site URL and invite redirect allowlist.
- [ ] Verify leaked-password protection.
- [ ] Verify SPA deep-link refresh and production environment variables.
- [ ] Test student invite, admissions, attendance, diary, fees, R2 and role/batch isolation.
- [ ] Verify mobile/tablet/desktop, Urdu RTL, accessibility and all routes.
- [!] Separate Stitch UI source ZIP is not attached; only the six planning documents were supplied. Pixel-level comparison remains blocked until the Stitch HTML/CSS ZIP is available.
- [ ] Obtain owner manual acceptance; do not call the app production-ready before this.
- [ ] Run a real-student typing slot test for each batch schedule once an authorized student account exists; do not create fake production student records.

## Latest continuation checkpoint (2026-12-19)

- [x] Verified no demo operational rows or R2 objects are present; no destructive cleanup was necessary.
- [x] Replaced fixed dates in Student Progress attendance and Admin Settings holiday default with the academy-local current date.
- [x] Disabled the misleading browser-only JSON restore and clarified that local JSON export is not a complete database backup.
- [~] Batch Admin assignments now load from the live table; fake browser-generated reset tokens were removed. Secure account provisioning/reset is still pending.
- [x] Added `docs/ONE_WEEK_MANUAL_TEST_PLAN.md`; owner manual testing remains pending until the developer marks the build test-ready.
- [x] Persisted Daily Typing weak-key/finger/layout-confusion coaching telemetry through a guarded heartbeat wrapper. Official score, timing, attendance and completion continue to be computed by the original server RPC.
- [x] Verified 70 Supabase migrations match 70 GitHub SQL files exactly; no missing or extra migration versions.
- [x] Persisted Lecture Archive, watched receipts, syllabus curriculum, batch pacing, checkpoint sign-offs and Hall of Fame with RLS.
- [x] Persisted WPM thresholds and public spotlight override settings; active showcase consent is required before public spotlight/Hall of Fame display.
- [x] Audited database records: no operational demo rows exist; baseline academy configuration and curriculum rows remain intentionally.
- [x] Lecture Archive, watch receipts, syllabus nodes, per-batch pacing, student sign-offs, Hall of Fame and spotlight/WPM settings persist in Supabase. Batch Admin invitation/assignment/revoke/reset workflows are implemented.
- [~] Typing weak-key/finger/layout diagnostics persist; validated 10-question bilingual curriculum import is implemented. Student assessment UI, inline lesson editor and explicit certificate completion rules remain to be finished.
- [x] Parent View remains disabled per the approved PRD (no parent accounts); stale parent token/OTP fixtures were removed.

See `PLAN.md` for the detailed task checklist and `docs/NEW_CHAT_HANDOFF.md` for current infrastructure identifiers, migration versions and implementation details.


## Latest continuation checkpoint (2026-12-21)

- [~] Typing assessment and inline lesson editor implemented in the existing app. Student can open assessments after a verified completed lesson and later from Lesson Progress; MCQs auto-mark and written responses enter the assigned-admin review queue.
- [x] Assessment answer keys are withheld from student RPC responses; attempts are stored under RLS, and batch-admin review is batch-scoped.
- [x] Six assessment-related migrations applied; live migration history contains 76 entries. No sample or demo rows were added.
- [ ] CI #538 passed TypeScript, unit tests and production build; Cloudflare Pages deployment `cd172d47` for `624077b` succeeded. Real-account acceptance remains pending.
