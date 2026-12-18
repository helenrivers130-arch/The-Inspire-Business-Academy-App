# Project Roadmap — The Inspire Business Academy App

**Current phase:** Production foundation and backend integration  
**Overall status:** In progress — current deployed build is not production-ready for real student/admin data.

## Milestone 1 — Baseline audit and governance
- [x] Inspect GitHub main, project docs, frontend, migration, Worker and Cloudflare Pages.
- [x] Confirm existing Supabase project and owner Auth identity.
- [x] Confirm initial Pages deployment.
- [x] Create `PLAN.md` and canonical working rules.
- [ ] Complete handoff and roadmap synchronization.

## Milestone 2 — Secure Supabase foundation
- [x] Confirm live project has no application tables and no applied migration records.
- [x] Revoke public/anon/authenticated EXECUTE on the pre-existing RLS auto-enable SECURITY DEFINER function.
- [ ] Review and repair initial schema migration, RLS policies, function grants and search paths.
- [ ] Apply schema additively and verify every exposed table has RLS.
- [ ] Seed academy configuration only (four batches, All-in-One program, schedule).
- [ ] Create owner profile and assign Super Admin role.
- [ ] Test student, Batch Admin and Super Admin isolation.

## Milestone 3 — R2 and trusted API
- [x] Create private and public R2 buckets in EU jurisdiction.
- [ ] Verify bucket configuration and configure secure CORS/domain behavior.
- [ ] Bind buckets to deployed Worker/Pages Functions.
- [ ] Implement Supabase token verification and role-aware API authorization.
- [ ] Implement image processing/compression and secure upload/download/delete.
- [ ] Implement admission inquiry persistence and rate limiting.

## Milestone 4 — Real application integration
- [ ] Replace demo-only login with Supabase Auth.
- [ ] Replace in-memory demo data with real typed backend services.
- [ ] Implement student activation, password reset, and admin role loading.
- [ ] Implement public, student, and admin data journeys.
- [ ] Remove demo fixtures, sample identities, fake payment/test data, and preview shortcuts from production behavior.
- [ ] Preserve current approved visual design.

## Milestone 5 — Release readiness
- [ ] Resolve npm lockfile and generated artifact hygiene.
- [ ] Configure correct Pages/Worker runtime and environment variables.
- [ ] Run typecheck, tests, production build, security scan and CI.
- [ ] Verify PWA, mobile, Urdu RTL, R2 and protected user journeys.
- [ ] Verify exact Cloudflare production deployment.
- [ ] Obtain owner manual acceptance.

See `PLAN.md` for the detailed task-by-task checklist and evidence.
