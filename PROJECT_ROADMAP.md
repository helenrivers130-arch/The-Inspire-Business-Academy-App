# Project Roadmap — The Inspire Business Academy App

**Current phase:** Real application data integration and end-to-end production verification  
**Overall status:** Secure database foundation and Cloudflare Pages/R2 runtime are deployed. The application is not yet production-ready for real student operations.

## Milestone 1 — Baseline audit and governance
- [x] Inspect GitHub main, project docs, frontend, migration, Worker and Cloudflare Pages.
- [x] Confirm existing Supabase project and owner Auth identity.
- [x] Confirm Cloudflare Pages deployment and connect R2.
- [x] Create `PLAN.md`, `PROJECT_ROADMAP.md`, canonical working rules and handoff.
- [x] Generate npm lockfile, remove Bun locks, preserve `.npmrc`.
- [x] Move 59 AI Studio/Stitch references out of public assets.

## Milestone 2 — Secure Supabase foundation
- [x] Confirm live project had no application tables or applied migration records before setup.
- [x] Revoke public/anon/authenticated EXECUTE on the pre-existing RLS auto-enable SECURITY DEFINER function.
- [x] Apply schema, harden authorization helpers, move helpers to private schema, and add scoped RLS policies.
- [x] Verify RLS enabled on all 42 public tables; 86 policies exist.
- [x] Seed four batches, All-in-One program/12 modules, weekday schedule, timezone and currency.
- [x] Create owner profile and assign Super Admin role.
- [x] Verify Super Admin role and basic unassigned-identity access.
- [!] Enable leaked-password protection in Supabase Auth settings (owner Dashboard action still required).
- [ ] Consolidate multiple permissive policies after core feature integration to clear 32 performance warnings.

## Milestone 3 — Cloudflare Pages Functions and R2
- [x] Create and verify private and public EU R2 buckets.
- [x] Configure Pages Functions and EU R2 bindings in `wrangler.jsonc` and Pages project settings.
- [x] Deploy authenticated R2 media API with JWT/role/scope checks and metadata persistence.
- [x] Configure public Supabase URL/anon-key variables in Pages production and preview settings.
- [ ] Trigger and verify a fresh production deployment with all environment variables present.
- [ ] Verify health route and authenticated R2 upload/read/delete end to end.
- [ ] Add client-side image optimization and connect upload results to diary/portfolio/receipt database records.
- [ ] Configure custom public-media domain if the owner supplies/approves one.

## Milestone 4 — Real application data and workflows
- [~] Replace fake admin/student login with Supabase Auth and trusted role loading; admin/student password sign-in and invite activation code are implemented, production live test remains.
- [~] Remove demo fixtures from active app state and load scoped student records from Supabase; remaining attendance/fee/diary/test/portfolio/announcement/resource CRUD still needs typed Supabase services.
- [~] Deploy secure `create-student` Edge Function and Pages API; admin form creates Auth invite/profile/role/student/fee/enrollment/installments, and student activation UI sets the password. Live invitation test is pending.
- [~] Implement public admissions persistence, validation, contact/global rate limits and honeypot through a Pages proxy + public Edge Function; Turnstile and live test remain.
- [~] Diary schema, student RLS policies and private R2 attachment relation are ready; frontend CRUD/media wiring remains. Fees, receipts, attendance, tests, typing, resources, announcements, portfolio and certificates still need Supabase services.
- [ ] Ensure Batch Admin is restricted to exactly one assigned batch and students only access their own records.
- [ ] Resolve Parent Portal scope mismatch with the owner before removing or retaining that functionality.
- [ ] Preserve current approved visual design while wiring real data and empty/loading/error states.

## Milestone 5 — Release readiness
- [x] npm lockfile and Cloudflare production build verified.
- [x] Add `glob`/`minimatch` npm overrides; regenerated lockfile has patched versions and npm audit reports zero vulnerabilities.
- [x] CI TypeScript check, unit tests, npm audit (0 vulnerabilities) and production build pass on commit `207576f5b07d524f33947efc67a491b1086ee9cc`.
- [x] Reduce PWA precache to approximately 1.06 MB.
- [~] Typecheck, unit tests, dependency audit and build pass; secret scan and full production security/E2E verification remain pending.
- [ ] Verify PWA install/update/offline behavior and no private-data caching.
- [ ] Verify all public, student and admin workflows, R2 permissions and role isolation.
- [ ] Verify Urdu RTL, mobile/tablet/desktop responsiveness and accessibility.
- [ ] Verify exact production deployment and runtime environment.
- [ ] Obtain owner manual acceptance.

See `PLAN.md` for the detailed task-by-task checklist and evidence.


## Latest verified status — 2026-12-19
- Public admissions is now database-backed with a private rate-limit table, service-role-only RPC execution, a public Supabase Edge Function and a same-origin Pages proxy. End-to-end browser submission is still unverified.
- Unused production demo/sample arrays have been moved out of the runtime data module; test-only fixtures are isolated under `src/test/fixtures.ts`.
- Owner Super Admin identity and role have been verified in Supabase.
- Student fee calculation is corrected in the repository's Edge Function source, but the deployed `create-student` function has not yet been updated from version 4.
- Production deployment for the latest commit was still running at last check.
- The supplied ZIP is the six planning documents; the separate Stitch HTML/CSS UI ZIP is not present, so visual source matching remains blocked.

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
