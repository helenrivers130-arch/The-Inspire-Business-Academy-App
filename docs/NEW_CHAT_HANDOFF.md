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
- Application schema has 41 public tables; all 41 were verified with RLS enabled.
- 79 RLS policies currently exist.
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
- Performance advisor currently reports 32 `multiple_permissive_policies` warnings. These are policy evaluation/performance warnings, not the security advisor's remaining finding; consider consolidating duplicate SELECT policies after core functionality is stable.

## Cloudflare Pages Functions / R2
- `wrangler.jsonc` is now Pages config with `pages_build_output_dir: ./dist`, compatibility date, timezone var, and two EU R2 bindings.
- `functions/api/v1/[[path]].ts` is deployed as Pages Functions.
- Implemented routes:
  - `GET /api/v1/health`
  - `POST /api/v1/media` (JWT + role/scope checks; compressed JPEG/PNG/WebP only; writes to R2 and registers metadata)
  - `GET /api/v1/media/:id` (authenticated private media)
  - `GET /api/v1/public-media/:id` (RLS-filtered public media)
  - `DELETE /api/v1/media/:id` (soft-delete metadata then delete object)
- Worker uses the public Supabase anon key plus the caller's JWT; it does not use a service-role key.
- R2 bucket bindings and jurisdiction are present in the successful Pages deployment.
- Production and preview Pages project settings have been updated with:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `SUPABASE_URL`
  - `SUPABASE_ANON_KEY`
  - `ACADEMY_TIMEZONE`
- The last successful deployment was created before the latest production env-var update. A new deployment must be triggered and checked to confirm the runtime/build received all variables.
- End-to-end health route and authenticated R2 upload/read/delete have not yet been verified with a live user session.
- No custom media domain is configured; public media is currently served through the same-origin Pages Function route.

## Frontend status and remaining gaps
- Admin and student login code has been changed from local/demo sessions to Supabase Auth password sign-in.
- Admin role is loaded from protected `user_roles`; client-side role picker and fake demo login buttons were removed.
- Route guards wait for Supabase session hydration.
- Fake activation success UI was removed; secure invitation/activation is still pending.
- Student login currently accepts registered email; student-code lookup awaits a secure server endpoint.
- Most of `AcademyContext` still contains demo fixtures and client-side in-memory CRUD. Do not treat these pages as production-ready until replaced with Supabase-backed services.
- The current R2 API requires the browser to resize/compress the image first and send `X-Original-Size`; the client compression helper and UI wiring are still pending.
- Admissions submission still needs persistent storage, validation, rate limiting and Turnstile/bot protection.
- Student provisioning, fee/attendance/test/typing/diary/portfolio/announcement/resource data loading and CRUD remain to be integrated.
- Parent Portal appears in the code/UI but is not clearly specified in the approved App Flow; do not remove it without owner confirmation.
- PWA exists; retest after the asset move and ensure no private/auth/API data is cached.

## Immediate next steps
1. Trigger a new Pages production deployment after the latest env-var update; confirm the deployment contains all Supabase env vars, EU R2 bindings and `uses_functions: true`.
2. Verify `/api/v1/health`; then test authenticated upload/read/delete using a real authorized account.
3. Add browser-side image optimization and wire diary/portfolio/receipt media to database records.
4. Replace demo/in-memory application data and CRUD with typed Supabase-backed services, starting with student creation/provisioning and public admissions.
5. Configure leaked-password protection in Supabase Auth Dashboard.
6. Complete all student/admin workflows, responsive/PWA/security QA and owner manual acceptance.

## Safety reminders
- Commit directly to `main`; never create PRs or branches.
- Reuse the existing Supabase project; never create another without approval.
- Never use Supabase Storage.
- Never expose service-role keys, private credentials or R2 secrets.
- No fake student/customer data in production.
- No destructive data changes without explicit approval.
- Do not claim end-to-end completion until automated and live production tests pass and owner manual acceptance is received.
