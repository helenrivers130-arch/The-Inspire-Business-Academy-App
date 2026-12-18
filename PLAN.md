# The Inspire Business Academy App — Project Plan

**Last reviewed:** 2026-12-19  
**Branch:** `main` only  
**Status:** Infrastructure audit in progress — not production-ready  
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
- [ ] Review and remove or relocate accidentally committed generated build artifacts and AI Studio reference artifacts only after confirming they are not runtime dependencies.
- [ ] Resolve npm deployment hygiene: generate and commit `package-lock.json`, remove `bun.lock` after npm lockfile/build verification, preserve root `.npmrc`.
- [ ] Rename package metadata from generic `react-example` to the actual product name where safe.
- [ ] Add CI checks for typecheck, tests, production build, dependency and secret scanning.

## 2. Frontend / application functionality

- [x] Confirm React + TypeScript + Vite frontend and existing public, student, and admin page families.
- [x] Confirm PWA plugin, manifest generation, and service-worker configuration are present in source.
- [!] Current `AcademyContext` imports extensive demo fixtures and keeps application data in client-side React state; this is not a production data layer.
- [!] Student and admin login flows currently use local/demo session logic instead of verified Supabase Auth sessions.
- [!] Student activation UI currently simulates completion; it does not consume a server-validated single-use activation token.
- [!] Admissions Worker currently returns a generated reference response without persisting the inquiry.
- [!] Worker upload-intent endpoint currently returns a key only; it does not upload to R2 or perform complete Supabase JWT/role authorization.
- [ ] Replace demo authentication with Supabase Auth while preserving the approved UI.
- [ ] Replace demo CRUD/state with typed Supabase/Worker services using the canonical schema.
- [ ] Implement server-side role and batch authorization for all protected operations.
- [ ] Implement real admission inquiry persistence, rate limiting, validation, and bot protection.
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
- [ ] Re-run Supabase security/performance/health checks after schema implementation.
- [ ] Review the existing SQL migration against the complete backend schema and correct missing objects, policy gaps, helper function search paths, and grants before applying.
- [ ] Apply a reviewed, forward-only initial schema migration; no reset/drop of production.
- [ ] Seed only real academy configuration: four approved batches, All-in-One program/modules, timetable, timezone/settings. Do not seed demo students, fake payments, attendance, testimonials, or sample inquiries.
- [ ] Create owner profile for the existing Auth user and assign `super_admin` through the trusted role model.
- [ ] Ensure authorization roles are stored in trusted `app_metadata` and/or protected role tables, never editable `user_metadata`.
- [ ] Enable RLS on every exposed table; add least-privilege grants and tested policies for public, student, Batch Admin, and Super Admin.
- [ ] Ensure Batch Admin is isolated to exactly one assigned batch and students can only access their own records.
- [ ] Keep answer keys, financial mutations, authoritative typing/test scoring, and privileged operations server-side.
- [ ] Verify no service-role/secret key is exposed to frontend or GitHub.
- [ ] Configure leaked-password protection and review Auth URL/redirect, password, session, and email settings.
- [ ] Generate and commit TypeScript database types after schema is stable.
- [ ] Verify backups/recovery options before production data operations.

## 4. Cloudflare Pages, Worker, and R2

- [x] Confirm Cloudflare account connection and account access.
- [x] Confirm Pages project is linked to this GitHub repository, production branch `main`, build command `npm run build`, output `dist`.
- [x] Confirm latest observed Pages deployment succeeded for commit `ff24f4ef28cfef31f7ce0453745d7ea5b2475872`.
- [x] Confirm Pages production deployment currently has no environment variables configured.
- [x] Confirm no standalone Worker scripts currently appear in the account; Pages deployment currently reports `uses_functions: false`.
- [x] Create `inspire-academy-private` R2 bucket in EU jurisdiction.
- [x] Create `inspire-academy-public` R2 bucket in EU jurisdiction.
- [x] Verify both R2 buckets by listing them in the EU jurisdiction.
- [ ] Configure appropriate R2 CORS policy for the actual upload/download flow; do not enable unrestricted public writes.
- [ ] Configure a verified custom domain for public media (owner/domain approval required); keep private bucket inaccessible publicly.
- [ ] Implement Worker upload/download/delete routes with Supabase JWT verification, server-side role/scope checks, MIME/signature/size validation, image recompression, random object keys, and audit metadata.
- [ ] Bind the two created buckets to the deployed Worker/Pages Functions environment.
- [ ] Configure Worker secrets through Cloudflare secret storage, never in `wrangler.jsonc`, frontend env, or Git.
- [ ] Configure Pages build-time public variables only after the Supabase public URL/key are confirmed.
- [ ] Verify exact production deployment after code and environment changes.

## 5. Authentication and Super Admin bootstrap

- [x] Confirm `theinspirebusinessacademy@gmail.com` exists in Supabase Auth and is email-verified.
- [ ] Create corresponding protected `profiles` row after schema migration.
- [ ] Assign `super_admin` role using trusted server/database operation.
- [ ] Verify role is not derived from a user-editable field or frontend-selected role.
- [ ] Verify Admin login accepts only real Supabase Auth credentials and actual server-side role.
- [ ] Verify owner can access all four batches and unauthorized users cannot access admin routes/APIs.

## 6. Deployment configuration and release QA

- [x] Confirm Cloudflare Pages build and latest deployment success at initial commit.
- [ ] Confirm `wrangler.jsonc` and actual Pages/Worker deployment architecture agree; current Pages project reports no Functions and no Worker runtime integration.
- [ ] Confirm build lockfile behavior and npm installation reproducibility.
- [ ] Confirm SPA deep-link refresh works.
- [ ] Confirm environment variable names and placement for Pages vs Worker.
- [ ] Run TypeScript, unit tests, production build, dependency audit, secret scan, and security checks.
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

1. Finish the full review of the checked-in migration and canonical schema; repair the schema/policy design before applying it.
2. Verify R2 buckets and record their configuration.
3. Create the canonical project governance/handoff documents.
4. Implement and verify Supabase schema + Super Admin bootstrap.
5. Connect real auth/data operations to the existing frontend and Worker without redesigning the UI.
