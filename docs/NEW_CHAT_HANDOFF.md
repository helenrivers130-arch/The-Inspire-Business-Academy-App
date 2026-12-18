# New Chat Handoff — The Inspire Business Academy App

**Updated:** 2026-12-19  
**Current phase:** Real data integration and end-to-end production verification  
**Branch:** `main` only  
**Production readiness:** Not yet ready for real student operations.

## Verified identifiers
- GitHub: `helenrivers130-arch/The-Inspire-Business-Academy-App`
- Supabase project ref: `xunmyolqmmqdroopzsnm`; project is `ACTIVE_HEALTHY`, region `eu-west-1`.
- Owner Auth account: `theinspirebusinessacademy@gmail.com`; email verified.
- Owner protected role: `super_admin` (verified in `public.user_roles`).
- Cloudflare account ID: `f390228b0fddbba9afab8b704eeed2ce`.
- Cloudflare Pages project: `the-inspire-business-academy-app`.
- Production hostname: `the-inspire-business-academy-app.pages.dev`.
- Pages source: GitHub `main`; build `npm run build`; output `dist`.
- Pages Functions enabled: latest verified deployment reported `uses_functions: true`.
- R2 buckets: `inspire-academy-private` and `inspire-academy-public`, both EU jurisdiction (`eu` / `EEUR`).
- Pages R2 bindings: `PRIVATE_BUCKET` and `PUBLIC_BUCKET`, both configured with EU jurisdiction.

## Repository governance and deployment hygiene
- `PLAN.md`: detailed checklist and current status.
- `PROJECT_ROADMAP.md`: milestone roadmap.
- `docs/PROJECT_WORKING_RULES.md`: canonical security and working rules.
- This file: continuation handoff.
- `package-lock.json` was generated and committed by GitHub Actions; `bun.lock`/ `bun.lockb` removed; root `.npmrc` retained.
- Package metadata renamed to `the-inspire-business-academy-app`.
- 59 files (11.4 MB) from `public/assets/aistudio` were moved to `design-reference/aistudio`; originals are preserved in GitHub but are no longer shipped to users or included in PWA precache.
- GitHub Actions workflow `.github/workflows/ensure-npm-lockfile.yml` maintains npm lockfile hygiene and moves the design references out of `public`.

## Supabase live database
- Application schema has 43 public tables; all 41 were verified with RLS enabled.
- 87 RLS policies currently exist.
- Applied migrations (repository filenames match the remote versions):
  - `20261218205711_initial_schema.sql`
  - `20261218205717_harden_rls_policies.sql`
  - `20261218205753_move_helpers_private_and_close_policy_gaps.sql`
  - `20261218205813_seed_academy_configuration_and_super_admin.sql`
  - `20261218210508_secure_media_metadata_policies.sql`
  - `20261218210924_grant_public_media_read.sql`
- Existing `ensure_rls` event trigger remains present.
- Direct EXECUTE on the existing `public.rls_auto_enable()` SECURITY DEFINER function was revoked from `PUBLIC`, `anon`, and `authenticated`.
- `has_role`, `assigned_batch_id`, and `current_student_id` are in the non-exposed `private` schema with pinned empty search paths and restricted execution grants.
- Owner profile and `super_admin` role are assigned via the protected `user_roles` table.
- Academy config seeded: four batches, All-in-One Program, 12 modules (MS Office Word/Excel/PowerPoint plus the other subject groups), five weekday schedule blocks per batch (100 rows), timezone `Asia/Karachi`, currency `PKR`.
- No demo students, payments, attendance, inquiries, testimonials, or sample accounts were inserted.
- Security advisor: only remaining warning is `auth_leaked_password_protection` (disabled). Connected Supabase tools do not expose Auth security configuration; owner must enable leaked-password protection in Supabase Dashboard > Authentication > Security and Protection.
- Performance advisor currently reports 35 `multiple_permissive_policies` warnings. These are policy evaluation/performance warnings, not the security advisor's remaining finding; consider consolidating duplicate SELECT policies after core functionality is stable.

## Cloudflare Pages Functions / R2
- `wrangler.jsonc` is now Pages config with `pages_build_output_dir: ./dist`, compatibility date, timezone var, and two EU R2 bindings.
- `functions/api/v1/[[path]].ts` is deployed as Pages Functions.
- Implemented routes:
  - `GET /api/v1/health`
  - `POST /api/v1/media` (JWT + role/scope checks; compressed JPEG/PNG/WebP only; writes to R2 and registers metadata)
  - `POST /api/v1/students` (JWT + admin role check; proxies to Supabase `create-student` Edge Function)
  - `POST /api/v1/admissions` (public proxy to `submit-admission` Edge Function; DB RPC is service-role-only)
  - `GET /api/v1/media/:id` (authenticated private media)
  - `GET /api/v1/public-media/:id` (RLS-filtered public media)
  - `DELETE /api/v1/media/:id` (soft-delete metadata then delete object)
- Worker uses the public Supabase anon key plus the caller's JWT; it does not use a service-role key.
- R2 bucket bindings and jurisdiction are present in the successful Pages deployment.
- Production and preview Pages project settings have been updated with `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `ACADEMY_TIMEZONE`.
- The production deployment that was queued before the latest environment-variable update does not include the new variables; the next deployment triggered by the current main-branch documentation commit must be checked for them.
- End-to-end health route and authenticated R2 upload/read/delete have not yet been verified with a live user session.
- No custom media domain is configured; public media is currently served through the same-origin Pages Function route.

## Frontend status and remaining gaps
- Admin and student login code has been changed from local/demo sessions to Supabase Auth password sign-in.
- Demo fixture arrays and local-storage seeded student/attendance/payment/diary/test data have been removed from active application state; the context loads real student records from Supabase and waits for that load before protected routes render.
- Admin role is loaded from protected `user_roles`; client-side role picker and fake demo login buttons were removed.
- Route guards wait for Supabase session hydration.
- Fake activation success UI was removed; secure invitation/activation is still pending.
- Student login currently accepts registered email; student-code lookup awaits a secure server endpoint.
- Supabase Edge Function `create-student` is deployed with JWT verification enabled.
- Supabase Edge Function `submit-admission` is deployed with JWT verification disabled by design; it performs server-side validation, computes a contact fingerprint, and invokes a service-role-only RPC. Database rate limiting is 3 submissions per contact fingerprint per hour and 50 total per hour; a honeypot field is included. Turnstile remains pending. It verifies Super Admin/Batch Admin role and assigned batch, generates a single-use Supabase invite link, creates the Auth user/profile/student role/student row/fee account/All-in-One enrollment/installments, and rolls back on partial failure.
- Admin Add Student form now calls the Pages API and displays the returned activation link; student activation page uses Supabase invite session and `auth.updateUser({ password })` to set the password. This flow has not yet been live-tested.
- Edge Function invite redirects to `https://the-inspire-business-academy-app.pages.dev/student/login`; Supabase Auth URL Configuration must allow this exact redirect before production invitations can be relied on.
- Most of `AcademyContext` still contains demo fixtures and client-side in-memory CRUD. Do not treat these pages as production-ready until replaced with Supabase-backed services.
- The current R2 API requires the browser to resize/compress the image first and send `X-Original-Size`; the client compression helper and UI wiring are still pending.
- Admissions submission still needs persistent storage, validation, rate limiting and Turnstile/bot protection.
- Student provisioning code is implemented via `create-student` Edge Function and Pages API; profile/role/student/fee/enrollment/installments and invite link are created. The admin form and invite activation page are wired, but live test is pending. Invite redirect is `https://the-inspire-business-academy-app.pages.dev/student/login?type=invite`.
- Fee/attendance/test/typing/diary/portfolio/announcement/resource data loading and CRUD remain to be integrated.
- Parent Portal appears in the code/UI but is not clearly specified in the approved App Flow; do not remove it without owner confirmation.
- PWA precache reduced from 6.7 MB to approximately 1.06 MB by excluding content images while retaining app shell and install icons. PWA still needs live install/offline verification; private/auth/API data must never be cached.

## Immediate next steps
1. Trigger a new Pages production deployment after the latest env-var update; confirm the deployment contains all Supabase env vars, EU R2 bindings and `uses_functions: true`.
2. Verify `/api/v1/health`; then test authenticated upload/read/delete using a real authorized account.
3. Add browser-side image optimization and wire diary/portfolio/receipt media to database records.
4. Replace demo/in-memory application data and CRUD with typed Supabase-backed services, starting with student creation/provisioning and public admissions.
6. Configure leaked-password protection in Supabase Auth Dashboard.
7. Complete all student/admin workflows, responsive/PWA/security QA and owner manual acceptance.

## Safety reminders
- Commit directly to `main`; never create PRs or branches.
- Reuse the existing Supabase project; never create another without approval.
- Never use Supabase Storage.
- Never expose service-role keys, private credentials or R2 secrets.
- No fake student/customer data in production.
- No destructive data changes without explicit approval.
- Do not claim end-to-end completion until automated and live production tests pass and owner manual acceptance is received.
