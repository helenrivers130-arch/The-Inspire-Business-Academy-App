# The Inspire Business Academy App — Project Plan

**Last reviewed:** 2026-12-19  
**Branch:** `main` only  
**Status:** Database foundation and Pages/R2 runtime deployed; complete application data integration and production QA remain in progress — not production-ready.  
**Source of truth:** GitHub `main`, live Supabase project, Cloudflare Pages/Workers/R2, and the six approved project documents.

## Verified project references

- GitHub: https://github.com/helenrivers130-arch/The-Inspire-Business-Academy-App
- Default branch: `main`
- Supabase project: `The Inspire Business Academy App` (`xunmyolqmmqdroopzsnm`), region `eu-west-1`
- Cloudflare Pages project: `the-inspire-business-academy-app`
- Production Pages hostname: `the-inspire-business-academy-app.pages.dev`
- Cloudflare Worker config name: `inspire-business-academy`
- R2 buckets: `inspire-academy-private`, `inspire-academy-public` (EU jurisdiction, EEUR location)
- Initial GitHub commit audited: `ff24f4ef28cfef31f7ce0453745d7ea5b2475872`

## Status legend

- [x] Verified complete
- [~] Partially complete / implemented but not fully verified
- [ ] Pending
- [!] Blocked or requires an explicit owner decision

## 1. Repository and project governance

- [x] Confirm repository is public, default branch is `main`, and connected GitHub identity has push permission.
- [x] Inspect root structure, frontend, Supabase migration, Worker, PWA setup, and six project documents.
- [x] Add this root `PLAN.md` as the execution checklist.
- [x] Create `docs/PROJECT_WORKING_RULES.md` and `docs/NEW_CHAT_HANDOFF.md`.
- [x] Create `PROJECT_ROADMAP.md`.
- [x] Move all 59 AI Studio/Stitch reference files out of `public/assets/aistudio` into `design-reference/aistudio`; preserve the originals in GitHub without shipping them to the public site.
- [x] Generate and commit `package-lock.json` with GitHub Actions, remove `bun.lock`/`bun.lockb`, preserve root `.npmrc`, and verify a successful npm-based Cloudflare build.
- [x] Add npm overrides for vulnerable transitive `glob`/`minimatch` packages; regenerated lockfile resolves patched versions (`glob 14.0.9`, `minimatch 11.0.18`); CI dependency audit reports zero vulnerabilities.
- [x] Rename package metadata and lockfile root package name to `the-inspire-business-academy-app`.
- [x] Add GitHub CI checks for TypeScript, unit tests, dependency audit and production build; latest verified run `50392587824` passed on commit `207576f5b07d524f33947efc67a491b1086ee9cc` (0 npm vulnerabilities).

## 2. Frontend / application functionality

- [x] Confirm React + TypeScript + Vite frontend and existing public, student, and admin page families.
- [x] Confirm PWA plugin, manifest generation, and service-worker configuration are present in source.
- [!] `AcademyContext` still imports extensive demo fixtures and keeps most application data in client-side React state; this remains the largest frontend/backend gap.
- [~] Student/admin login code now uses Supabase Auth and trusted `user_roles`; end-to-end production sign-in still needs verification after the latest Pages env update.
- [x] Removed the fake activation success state; secure invite/activation flow remains pending implementation.
- [~] Public admissions persistence is implemented through a Pages API proxy and `submit-admission` Edge Function; the database RPC is service-role-only with 3-per-contact/hour and 50-global/hour limits plus a honeypot. SQL function was tested inside a rollback transaction and anon/authenticated EXECUTE is false; live HTTP form verification and Turnstile remain.
- [~] Deployed Pages Function now performs Supabase JWT/role checks and actual R2 upload/read/delete with database metadata; client-side image compression and end-to-end upload testing remain pending.
- [~] Replace demo authentication with Supabase Auth while preserving the approved UI; code updated, production sign-in not yet manually tested.
- [ ] Replace demo CRUD/state with typed Supabase/Worker services using the canonical schema.
- [ ] Implement server-side role and batch authorization for all protected operations.
- [~] Implemented public admission validation/persistence/rate limiting and honeypot; Turnstile integration and live form test remain.
- [ ] Implement single-use student activation and password recovery.
- [ ] Implement secure media processing: decode, resize, re-encode, compress, reject if processed file is not smaller, then upload through Worker.
- [ ] Complete all public, student, and admin journeys with loading/empty/error/success states.
- [ ] Remove demo-only labels, seeded records, preview toggles, and quick-login controls from production UI only after replacement flows are tested.
- [ ] Verify Urdu RTL, responsive layouts, accessibility, and all 25 approved screen concepts.
- [ ] Verify PWA install/update/offline behavior; never cache private data or falsely report offline submissions as successful.

## 3. Supabase

### Live baseline

- [x] Confirm the existing Supabase project is `ACTIVE_HEALTHY`; reuse it (do not create another project).
- [x] Confirm the specified owner email exists in `auth.users` and is email-verified.
- [x] Confirm no application tables currently exist in `public` or `private`.
- [x] Confirm migration history is empty.
- [x] Identify the existing `ensure_rls` event trigger and public `rls_auto_enable()` SECURITY DEFINER function.
- [x] Revoke direct EXECUTE from `PUBLIC`, `anon`, and `authenticated` on `public.rls_auto_enable()`; verify both client roles can no longer execute it and `ensure_rls` remains present.
- [x] Re-run Supabase security/performance checks after schema implementation; no remaining security warning except leaked-password protection.
- [x] Review, harden and apply 14 forward-only schema/RLS/helper/media/admissions/diary migrations; applied versions are represented by matching timestamped files in GitHub.
- [x] Apply forward-only schema migrations; no existing tables/data were dropped or reset.
- [x] Seed four batches, the All-in-One program with 12 modules, five weekday activity blocks per batch, Asia/Karachi timezone and PKR currency; no fake students, payments, attendance or inquiries were seeded.
- [x] Create the owner profile and assign `super_admin` in protected `user_roles` for the verified existing Auth account.
- [x] Authorization uses the protected `user_roles` table and private-schema helper functions; user-editable metadata is not trusted.
- [x] Verify RLS enabled on all 42 public tables; 86 policies are present. Basic Super Admin and unassigned-identity access checks passed.
- [x] Add diary composer fields, private R2 attachment join table and student-own-draft RLS policies.
- [ ] Ensure Batch Admin is isolated to exactly one assigned batch and students can only access their own records.
- [ ] Keep answer keys, financial mutations, authoritative typing/test scoring, and privileged operations server-side.
- [x] Frontend and Pages use only the public Supabase anon key; no service-role key was added to source or frontend.
- [!] Leaked-password protection is the remaining Supabase security warning; Auth URL/redirect, password, session and email settings still need final configuration.
- [ ] Generate and commit TypeScript database types after schema is stable.
- [ ] Verify backups/recovery options before production data operations.

## 4. Cloudflare Pages, Worker, and R2

- [x] Confirm Cloudflare account connection and account access.
- [x] Confirm Pages project is linked to this GitHub repository, production branch `main`, build command `npm run build`, output `dist`.
- [x] Confirm Pages Functions deployment succeeded; R2 bindings include both EU-jurisdiction buckets.
- [x] Configure production and preview Supabase URL/anon-key variables in Pages project settings; production deployment must be triggered and re-verified after the latest settings update.
- [x] Confirm Pages Functions are enabled (`uses_functions: true`) and deployed from GitHub `main`.
- [x] Create `inspire-academy-private` R2 bucket in EU jurisdiction.
- [x] Create `inspire-academy-public` R2 bucket in EU jurisdiction.
- [x] Verify both R2 buckets by listing them in the EU jurisdiction.
- [x] Browser-to-R2 direct CORS is not enabled; media flows through same-origin Pages Functions, so buckets remain private to the Worker binding.
- [ ] Configure a verified custom domain for public media (owner/domain approval required); keep private bucket inaccessible publicly.
- [~] Implemented and deployed Pages media routes with Supabase JWT/role/scope checks, MIME/size checks, random object keys and media metadata. Client-side image compression and end-to-end upload/read/delete verification remain pending.
- [x] Bind `PRIVATE_BUCKET` and `PUBLIC_BUCKET` in Wrangler and Pages production/preview configurations with EU jurisdiction.
- [x] Current Pages media function uses the public Supabase anon key plus each user's JWT and RLS; no service-role or R2 secret is stored in code.
- [x] Configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY` in production and preview Pages settings; trigger and verify a new production deployment.
- [ ] Verify exact production deployment after code and environment changes.

## 5. Authentication and Super Admin bootstrap

- [x] Confirm `theinspirebusinessacademy@gmail.com` exists in Supabase Auth and is email-verified.
- [x] Create corresponding protected `profiles` row after schema migration; verified for owner.
- [x] Assign `super_admin` role using trusted database operation; verified in `public.user_roles`.
- [x] Verify role is loaded from protected `user_roles`, not user-editable metadata.
- [ ] Verify Admin login accepts only real Supabase Auth credentials and actual server-side role.
- [ ] Verify owner can access all four batches and unauthorized users cannot access admin routes/APIs.

## 6. Deployment configuration and release QA

- [x] Confirm Cloudflare Pages build and latest deployment success at initial commit.
- [x] Align `wrangler.jsonc` with Pages Functions (`pages_build_output_dir`) and EU R2 bindings; Pages deployment reports `uses_functions: true`.
- [x] Verify npm lockfile generation, Bun lock removal, `.npmrc`, and successful npm Cloudflare build.
- [ ] Confirm SPA deep-link refresh works.
- [ ] Confirm environment variable names and placement for Pages vs Worker.
- [~] TypeScript, unit tests, dependency audit and production build passed in CI run `50392587824`; secret scan and full production security/E2E checks remain pending.
- [ ] Test public admission, student login/activation, admin login, batch isolation, fees, attendance, tests, typing, diary, learning resources, and R2 upload/download.
- [ ] Test desktop/mobile, Urdu RTL, PWA install/update, offline restrictions, and accessibility.
- [ ] Verify deployment corresponds to exact `main` commit and production behavior.
- [ ] Obtain owner manual acceptance; do not mark manual acceptance complete before confirmation.

## 7. Safety and working rules

- Work on `main` only; no branches or pull requests.
- Preserve the approved Stitch UI and existing useful functionality.
- Never delete/overwrite existing business data or perform destructive changes without explicit approval.
- Never use Supabase Storage; all media belongs in Cloudflare R2.
- Never expose service-role keys, private credentials, or tokens.
- Do not use real customer/student records for testing.
- Do not mark a task complete based only on code written or a successful build.
- Keep implementation, automated checks, CI, deployment, production verification, and owner manual acceptance as separate statuses.

## Verified updates after initial audit

- GitHub documentation commits created: `PLAN.md`, `PROJECT_ROADMAP.md`, `docs/PROJECT_WORKING_RULES.md`, and `docs/NEW_CHAT_HANDOFF.md`.
- Both R2 buckets are confirmed present when listing the `eu` jurisdiction; a default-jurisdiction listing correctly returned none because these buckets are EU-jurisdiction buckets.
- Supabase security advisor was rerun after the function privilege revocation: the prior public `rls_auto_enable()` EXECUTE findings are cleared. Leaked-password protection remains the outstanding Auth warning.
- Cloudflare Pages automatically deployed commit `17bf74f71a9904ee7d45a2d5726d291c5499a612` successfully. A newer deployment for `ac0e2e6cbdc944c8a3736c98fa4b00e4272fba82` was still queued at the last check.

## Current next actions

1. Verify the latest Pages deployment after the npm lockfile/security override and Edge Function changes; confirm all Supabase env vars, EU R2 bindings and `uses_functions: true`.
2. Verify `/api/v1/health`, then test authenticated R2 upload/read/delete and student provisioning with an authorized account (do not create fake production student data).
3. Implement the client-side media helper and wire diary attachment upload/read/delete to the new `diary_entry_media` relation; then extend to portfolio and receipts.
4. Replace remaining demo/in-memory data and CRUD with Supabase-backed services; student provisioning and public admissions code are implemented but not live-tested. Next prioritize fees, attendance, tests, typing and diary.
5. Configure Supabase Auth Site URL/allowed redirect `https://the-inspire-business-academy-app.pages.dev/student/login?type=invite` and enable leaked-password protection (requires Dashboard access not available through connected tools).
6. Complete PWA, mobile, security, performance and owner manual acceptance checks.


## Verified updates — 2026-12-19

- [x] Removed unused production demo/sample record exports from `src/data/seedData.ts`; curriculum and typing defaults remain. Domain test fixtures now live in `src/test/fixtures.ts` only.
- [x] Public admissions database migration is applied and filename matches remote migration version `20261218212522`; anonymous direct execution is revoked and only `service_role` can execute the submission RPC.
- [x] Applied admission rate-limit migrations `20261219000800` and `20261219000900`; global and per-contact limits are enforced inside PostgreSQL.
- [x] `submit-admission` Supabase Edge Function is ACTIVE (version 2, public endpoint); Pages Worker proxies to it. Production form submission remains unverified.
- [x] Verified owner profile: `theinspirebusinessacademy@gmail.com`, display name `Super Admin`, role `super_admin`, active.
- [~] `create-student` source now calculates installment amounts server-side and adjusts the final installment for rounding; deployed Edge Function remains version 4, so this source correction is not yet live.
- [~] Cloudflare production deployment for exact commit `207576f5b07d524f33947efc67a491b1086ee9cc` was still in clone/build at last check; do not mark deployed until its final stage succeeds.
- [!] The attached `Website Building Plans Files.zip` contains the six Markdown planning documents, not the separate Stitch UI ZIP (50 desktop/mobile HTML screen variants). Pixel-level Stitch comparison cannot be completed until that UI ZIP is available.
- [!] PRD says “No parent accounts”; the existing code includes a parent magic-link portal. Keep it unchanged until owner confirms whether that read-only portal is intended.
- [!] Supabase leaked-password protection remains disabled; Auth security setting and invite redirect allow-list require Dashboard verification.

## Verified backend slices — 2026-12-19

- [x] Attendance now loads from Supabase and supports scoped admin mark, bulk mark, edit and delete operations. Batch UUIDs are sourced from the student record; unmarked students are no longer counted as present.
- [x] Academy holidays now load from and save to Supabase; only Super Admin can create them.
- [x] Student attendance calendar uses the current academy-local month; no-record attendance and punctuality metrics display as unavailable rather than a misleading 100%.
- [x] Daily diary CRUD, admin review/moderation and linked private R2 attachments are database-backed. Image uploads are decoded, resized, re-encoded and compressed in the browser before R2 upload; Worker validates image signatures, size and scope.
- [x] R2 metadata records purpose and original filename. Private image reads/deletes require authenticated access.
- [x] Latest verified CI run `50394768377` passed TypeScript, unit tests, npm audit (0 vulnerabilities) and production build.
- [x] Latest production Pages deployment `55be1405-01f6-4ee8-985c-ee1c3e443daa` completed successfully for commit `7185d47b3260fffe37f6f8fe0c2c01a66d1ef7cd`; Pages Functions and both R2 bindings are present.
- [!] Fees/payments/installment plans, expenses, daily tests, typing sessions, resources, announcements, portfolio/profile media, and persistent audit logging still need Supabase-backed CRUD. Do not call the whole app production-ready.
- [~] Pages Worker now validates fee totals/duration and batch/gender, and overwrites the client monthly-installment value before calling `create-student`. The deployed Supabase Edge Function remains version 4; its source also has the final-installment rounding correction but has not been redeployed.
- [!] No live browser end-to-end test has been completed; database counts remain 0 for students, admissions, attendance, diary entries and fee payments. No fake production records were created.



Latest release verification: commit `7185d47b3260fffe37f6f8fe0c2c01a66d1ef7cd`; CI run `50394768377` passed and Cloudflare production deployment `55be1405-01f6-4ee8-985c-ee1c3e443daa` succeeded with Pages Functions and both R2 buckets.
