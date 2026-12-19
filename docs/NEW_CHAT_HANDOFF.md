# New Chat Handoff — The Inspire Business Academy App

Last updated: 2026-12-19  
Repository: https://github.com/helenrivers130-arch/The-Inspire-Business-Academy-App  
Working branch: `main`  
Current main commit at last check: `83cb6b062897d1ea4f3eb196920222b146d094a2` (handoff/roadmap/plan updated after secure daily-test implementation)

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
- The latest successful production deployment checked was `e7c77533-cd30-46e6-83fc-1c62d4fc86e3` for commit `83cb6b0`, with build/deploy stages successful, `uses_functions=true` and both EU R2 bindings.

## 2. Supabase status

- 42 public base tables.
- 88 public RLS policies.
- 0 public tables without RLS.
- Security advisor: leaked-password protection remains disabled; an informational finding also notes the private `admission_submission_limits` table intentionally has RLS and no client policies. Enable this manually in Supabase Auth settings.
- Performance advisor: 35 `multiple_permissive_policies` warnings and 56 unindexed foreign-key findings remain. The separate fee-payment RLS init-plan warning was fixed by wrapping the auth/batch helper calls in scalar selects. Review/consolidate the remaining permissive policies carefully; do not weaken access.
- The following operational tables are intentionally empty; no demo student, payment, diary, attendance or inquiry records were inserted:
  - `students`: 0
  - `admissions_inquiries`: 0
  - `diary_entries`: 0
  - `fee_payments`: 0
  - `attendance`: 0
  - `holidays`: 0
- The owner account `theinspirebusinessacademy@gmail.com` has the `super_admin` role.
- Supabase Auth Site URL and invite redirect allowlist still need a manual dashboard check. Required invite redirect:
  `https://the-inspire-business-academy-app.pages.dev/student/login?type=invite`.

### Applied migrations (33)

All applied versions have matching timestamped SQL files under `supabase/migrations/`:

1. `20261218205711_initial_schema.sql`
2. `20261218205717_harden_rls_policies.sql`
3. `20261218205753_move_helpers_private_and_close_policy_gaps.sql`
4. `20261218205813_seed_academy_configuration_and_super_admin.sql`
5. `20261218210508_secure_media_metadata_policies.sql`
6. `20261218210924_grant_public_media_read.sql`
7. `20261218211614_profiles_batch_admin_scoped_read.sql`
8. `20261218212522_secure_public_admissions_submission.sql`
9. `20261218212635_diary_media_and_student_policies.sql`
10. `20261218212745_restrict_admission_rpc_to_service_role.sql`
11. `20261218212957_admissions_global_rate_limit.sql`
12. `20261218213029_fix_admission_rate_limit_aliases.sql`
13. `20261218213235_tighten_admission_rpc_search_path.sql`
14. `20261218213304_finalize_admission_rpc_search_path.sql`
15. `20261218214111_restrict_diary_attachment_writes_to_drafts.sql`
16. `20261218214728_fee_payment_receipt_metadata.sql`
17. `20261218214812_fee_payment_write_controls_and_receipt_signing.sql`
18. `20261218214855_fee_payment_trigger_privileges_and_index_cleanup.sql`
19. `20261218215240_fee_plan_metadata.sql`
20. `20261218215326_persist_fee_plans_and_guard_installments.sql`
21. `20261218215445_fix_fee_plan_admission_and_course_duration.sql`
22. `20261218215654_harden_fee_payment_reversal_actor.sql`
23. `20261218215743_optimize_fee_payment_batch_policy.sql`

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

23. `20261218215743_optimize_fee_payment_batch_policy`.
24. `20261218215909_seed_operating_expense_categories`.
25. `20261218220139_announcement_display_metadata`.
26. `20261218220332_scope_resource_management_to_assigned_batch`.
27. `20261218220448_resource_media_batch_scoped_policies`.
28. `20261218220924_prevent_deleting_referenced_media`.
29. `20261219065224_secure_daily_test_delivery_and_server_scoring`.
30. `20261219065506_daily_test_question_module_code`.
31. `20261219065532_guard_daily_test_publish_completeness`.
32. `20261219065600_daily_test_visibility_and_expired_history`.
33. `20261219065701_daily_test_attempt_lifecycle_and_answer_autosave`.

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
- CI runs npm install, dependency audit summary, TypeScript check, unit tests and production build. CI run #275 for commit `83cb6b0` passed: TypeScript, all 27 unit tests, production build and npm audit. Matching Cloudflare deployment `e7c77533-cd30-46e6-83fc-1c62d4fc86e3` succeeded with Pages Functions and both EU R2 bindings.
- Build output: Vite `dist`; Pages Functions are compiled/deployed with the Pages project.

## 5. Remaining work — next actions

1. Continue implementing the remaining business modules; latest CI run #275 and Cloudflare deployment for `83cb6b0` are verified successful.
2. Manually verify Supabase Auth Site URL and allowed redirect URLs, and enable leaked-password protection.
3. Live-test Super Admin login, student invite/activation, public admissions, attendance, diary/R2 upload-read-delete, fee plan/payment/reversal using authorized real/test accounts. Do not create fake production student or inquiry records without approval.
4. Add a public receipt-verification endpoint/page using the stored nonce/hash.
5. Add Cloudflare Turnstile to public admissions if the owner wants CAPTCHA protection.
6. Continue Supabase integration for remaining modules: expenses, daily tests/attempts, typing sessions, learning resources, announcements, portfolio, certificates, student notes/badges, batch-admin management, audit logs, parent magic links and hall-of-fame records.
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


## 7. Latest continuation checkpoint — 2026-12-19

- Current `main`: `83cb6b062897d1ea4f3eb196920222b146d094a2`.
- GitHub Actions CI run #275: successful for this exact commit.
- Cloudflare production deployment: `e7c77533-cd30-46e6-83fc-1c62d4fc86e3`, commit `83cb6b0`, build and deploy stages successful, Pages Functions enabled, both EU R2 bindings present.
- Supabase project remains `ACTIVE_HEALTHY`; 33 migration files are listed in the repository and applied migration history.
- Latest read-only database audit: 42 public tables, all 42 have RLS enabled; operational tables checked (students, inquiries, diary entries, payments, attendance, expenses and daily tests) remain empty.
- Current advisor review: 4 SECURITY DEFINER daily-test RPC warnings for authenticated execution, leaked-password protection disabled, 35 multiple-permissive-policy performance warnings and 56 unindexed-FK findings. Review RPC grants/guards and policies without weakening authorization.
- Typing module remains a demo/local-state implementation with a hard-coded date and preview slot selector. Owner confirmation is required on whether each 20-minute typing window is the first 20 minutes of the batch's scheduled class before implementing server-authoritative timing.
