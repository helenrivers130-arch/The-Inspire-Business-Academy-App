# The Inspire Business Academy — Implementation Plan
**Version:** 2.0 | **Build baseline:** Stitch ZIP + documents 01–05

## 1. Core build instruction for AI Studio / implementation agent
**Follow this plan exactly. The attached Stitch ZIP is the source of truth for visual design.**

Do not design a new website. Do not recreate the UI from memory or screenshots. Extract and reuse the actual HTML/CSS, DOM structure, responsive layouts, component patterns and image assets from `stitch_stitch_ui_visual_redesign.zip`. Port the supplied `code.html` screens into React + TypeScript components while preserving their visual appearance. Copy and use the supplied image assets. Do not replace them with generic templates, unrelated stock images, new colors, new fonts or a different layout. Refactor only as needed for React, routing, data binding, accessibility and maintainability. Any major visual deviation requires explicit approval.

The ZIP contains 50 HTML screen variants: 25 Desktop and 25 Mobile. Keep the 25 route concepts and use responsive behavior/variants appropriately.

## 2. Delivery principles
- Build in small verified phases; do not attempt an unreviewed big-bang rewrite.
- No fake student/fee/payment/testimonial/attendance data in production.
- Demo fixtures must be clearly labelled and isolated from production.
- Never expose secrets in frontend code or commit `.env` files.
- No destructive Supabase/Cloudflare/GitHub changes without explicit approval.
- Do not mark a task complete until implementation and test evidence exist.
- Keep `PLAN.md` current with task status, commit/deployment references, tests, risks and next steps.

## 3. Phase 0 — Source and baseline audit
1. Preserve the original Stitch ZIP unchanged.
2. Extract to a versioned design source directory.
3. Verify all 50 HTML files, 25 Desktop/Mobile pairs, assets and design-system markdown.
4. Build an inventory of CSS frameworks/fonts/external resources and asset references.
5. Open every screen at desktop/mobile viewport and record visual defects or missing interactions.
6. Compare source design requirements against PRD and resolve contradictions before coding.
7. Create route/component map and design deviation log.
**Gate:** all source files accounted for and approved screen inventory recorded.

## 4. Phase 1 — Repository and frontend foundation
1. Inspect current GitHub repository and branch state before replacing anything.
2. Create/confirm React + TypeScript + Vite project structure.
3. Configure strict TypeScript, lint, formatting, environment validation and CI.
4. Implement design tokens exactly from Stitch design system.
5. Add Plus Jakarta Sans, Inter, Noto Nastaliq Urdu with correct font loading.
6. Add i18n, direction switching, RTL-safe CSS logical properties.
7. Implement public/student/admin shells and route guards.
8. Port source Stitch components/screens without changing design.
**Gate:** all 25 routes render correct responsive Stitch-derived UI with static demo fixtures clearly marked.

## 5. Phase 2 — Supabase foundation and security
1. Introspect current Supabase project and migration history; do not assume blank database.
2. Decide fresh project versus safe reuse only after owner approval; export/backup before changes.
3. Create reviewed, uniquely versioned migrations for canonical schema.
4. Configure Auth and initial Super Admin bootstrap using owner-authorized email; single-use secure setup, no hardcoded password.
5. Implement roles, batch assignments and RLS policies.
6. Build policy tests for anonymous, student A, student B, Batch Admin 1–4 and Super Admin.
7. Verify no service-role key in browser bundle.
**Gate:** RLS isolation tests pass and backup/restore procedure is documented.

## 6. Phase 3 — Worker API and R2
1. Implement versioned API boundary and shared validation/error envelope.
2. Add auth token verification, role/scope enforcement and rate limiting.
3. Configure private/public R2 buckets and bindings in the correct environment.
4. Implement upload intents, file signature/MIME/size checks, random keys, image re-encoding and private delivery.
5. Add audit logging for sensitive mutations.
6. Add structured logs, correlation IDs and health endpoint.
**Gate:** private file access denied to unauthorized users; allowed users can upload/download supported files.

## 7. Phase 4 — Public website
Implement Home, About, All-in-One, public typing and Admissions. Wire inquiry submission and contact actions. Public typing must remain anonymous and segregated from official student records. Verify responsive design and Urdu RTL.
**Gate:** public journeys pass desktop/mobile and no private data is exposed.

## 8. Phase 5 — Student Portal
Implement login/activation, dashboard, single Daily Typing, Daily Test, Daily Diary, attendance, fees, Learning Hub, Progress and Profile/Portfolio.
- Exactly one student typing route and menu item.
- Server-authoritative 20-minute slot and 12-minute active minimum.
- 25-minute test and release after 19:00 PKT final batch close.
- Student fee and attendance views read-only.
- Portfolio private by default; consent required for public.
**Gate:** end-to-end student workflows and cross-student access denial pass.

## 9. Phase 6 — Admin Panel
Implement Admin Login, Executive Dashboard, Student Directory/Profile, Add/Edit Student, Attendance, Fees, Expenses, Reports, Learning Operations and Settings.
- All-In-One selected once; modules auto-included.
- Full admission form and single-use activation.
- Separate expected/collected/remaining fees and separate expense metrics.
- Monthly archive and detailed historical report.
- Four isolated Batch Admins; Super Admin academy-wide.
**Gate:** role-specific E2E workflows pass and financial ledger reconciles.

## 10. Phase 7 — Data migration / bootstrap
If migrating from an existing environment:
1. Inventory records and storage objects.
2. Map legacy fields to canonical schema.
3. Export and verify row counts/checksums.
4. Run dry-run import in staging.
5. Reconcile balances, attendance, identities and media links.
6. Obtain explicit owner approval before production cutover.
7. Preserve old environment until new production verified and rollback window expires.
Never silently discard legacy data.

## 11. Phase 8 — Testing and hardening
- Unit: installment calculations, expected/collected/remaining definitions, ranking weights, schedule and timezone, typing integrity, test release.
- Integration: RLS, API authorization, activation token single-use, media ownership, audit append-only.
- E2E: admission, activation/login/reset, student flows, admin flows, reports and WhatsApp handoff.
- Visual regression: all 25 Desktop/Mobile screen concepts.
- Accessibility: keyboard, contrast, screen reader labels, focus, reduced motion.
- Security: dependency scan, secret scan, rate limits, abuse tests, upload validation, authorization bypass attempts.
- Performance: image optimization, route splitting, Core Web Vitals.
**Gate:** no critical/high security issue; all critical E2E tests pass; backup restore tested.

## 12. Phase 9 — Deployment
1. Create/verify staging environment and separate secrets.
2. Deploy database migrations only after reviewed backup and migration plan.
3. Deploy Worker and verify health/API smoke tests.
4. Deploy frontend to Cloudflare Pages.
5. Configure custom domain only when owner provides/approves it.
6. Run production smoke tests and role-isolation checks.
7. Monitor logs and errors; document rollback procedure.
Do not claim deployment until the provider confirms success and smoke tests pass.

## 13. Required environment variables (names are illustrative)
Frontend public:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_API_BASE_URL`
- `VITE_TURNSTILE_SITE_KEY` (only if configured)

Worker secrets/config:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY` (if required server-side)
- `SUPABASE_SERVICE_ROLE_KEY` (secret only; never frontend)
- `TURNSTILE_SECRET_KEY`
- R2 bucket bindings for private/public storage
- Any signing/encryption secrets managed by platform secret store.
Validate configuration at startup; never commit actual values.

## 14. Definition of done
A feature is complete only when:
- UI matches supplied Stitch source at desktop/mobile.
- Data contract and validation are implemented.
- Server authorization and RLS tested.
- Loading/empty/error/success states work.
- Audit requirements met.
- Automated tests pass and evidence recorded.
- Documentation and `PLAN.md` updated.
- No unresolved critical security issue.

## 15. Current execution checklist
- [ ] Inspect repository and determine whether this is a fresh build or controlled migration.
- [ ] Preserve and archive original Stitch ZIP.
- [ ] Complete screen-by-screen visual audit and route inventory.
- [ ] Approve final PRD/TRD/schema and fee calculation convention.
- [ ] Introspect existing Supabase before any schema action.
- [ ] Resolve migration history/filename conflicts safely.
- [ ] Build and test frontend foundation.
- [ ] Implement and verify RLS and role isolation.
- [ ] Implement Worker/R2 media boundary.
- [ ] Complete public, student and admin journeys.
- [ ] Complete automated tests and restore drill.
- [ ] Obtain production cutover approval.
