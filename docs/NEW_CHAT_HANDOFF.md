# New Chat Handoff — The Inspire Business Academy App

**Updated:** 2026-12-19  
**Current phase:** Secure Supabase foundation and R2/API integration  
**Branch:** `main`

## Verified identifiers
- GitHub repository: `helenrivers130-arch/The-Inspire-Business-Academy-App`
- GitHub default branch: `main`; connected account has push permission.
- Supabase project name: `The Inspire Business Academy App`
- Supabase project ref: `xunmyolqmmqdroopzsnm`
- Supabase region: `eu-west-1`
- Owner Auth identity: `theinspirebusinessacademy@gmail.com` exists and is email-confirmed.
- Cloudflare account ID: `f390228b0fddbba9afab8b704eeed2ce`
- Cloudflare Pages project: `the-inspire-business-academy-app`
- Pages production hostname: `the-inspire-business-academy-app.pages.dev`
- Pages source: this GitHub repository, production branch `main`.
- Pages build command/output: `npm run build` / `dist`.
- Worker config in repository: `wrangler.jsonc`, name `inspire-business-academy`, entry `worker/index.ts`.
- R2 buckets created: `inspire-academy-private` and `inspire-academy-public`, jurisdiction `eu`, location `EEUR`.

## Verified live state
- Supabase project is `ACTIVE_HEALTHY`.
- Supabase `public`/ `private` application table inventory returned no application tables.
- Supabase migration history is empty.
- Existing `ensure_rls` event trigger is present.
- Existing `public.rls_auto_enable()` is SECURITY DEFINER. Direct EXECUTE privileges were revoked from `PUBLIC`, `anon`, and `authenticated`; verification returned false for both client roles while the event trigger remained present.
- Supabase security checks reported a leaked-password-protection warning; this remains to configure.
- Supabase security checks were rerun after the privilege revocation; the prior `rls_auto_enable()` findings are cleared. Leaked-password protection remains the outstanding Auth warning.
- Owner email exists and is verified, but there is no application profile/role table yet, so Super Admin assignment is pending.
- Cloudflare Pages latest observed deployment succeeded for initial commit `17bf74f71a9904ee7d45a2d5726d291c5499a612`; a later deployment for the handoff commit was queued at last inspection.
- At the time checked, Pages production environment variables were empty.
- Pages reported `uses_functions: false`; no standalone Worker scripts were listed. The Worker source/config in GitHub is not evidence that the API Worker is deployed.
- Both R2 buckets were created successfully and verified by listing the EU jurisdiction. A default-jurisdiction list returns none because these buckets are in the EU jurisdiction.

## Important code findings
- `src/context/AcademyContext.tsx` uses client-side React state and imports demo fixtures from `src/data/seedData.ts`.
- Student/admin login flows use local/demo session logic rather than Supabase Auth.
- Student activation UI simulates activation and does not consume a secure server-side single-use token.
- Worker admission endpoint generates a reference but does not persist an inquiry.
- Worker media upload-intent endpoint returns a proposed object key but does not upload to R2, verify the Supabase JWT, or enforce a real role/scope policy.
- Worker fallback API currently returns a placeholder response.
- `src/lib/supabase.ts` already reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`; `.env.example` includes `VITE_API_BASE_URL`.
- `wrangler.jsonc` expects the two R2 bucket bindings created above.
- Repository contains `bun.lock` but no `package-lock.json`; `.npmrc` exists. Resolve by generating/verifying npm lockfile before removing bun lock.
- `dev-dist` generated files are committed; assess whether they are accidental and safe to remove.
- Existing PWA config is in `vite.config.ts`; verify icon files and production offline/update behavior.
- Existing initial SQL migration is `supabase/migrations/0001_initial_schema.sql`, but it has not been applied. Review and repair it before applying; do not assume it is production-safe merely because it exists.

## Canonical documents
- `PLAN.md`: detailed execution checklist.
- `PROJECT_ROADMAP.md`: milestone roadmap.
- `docs/PROJECT_WORKING_RULES.md`: canonical repo rules.
- `docs/NEW_CHAT_HANDOFF.md`: this file.
- Six approved specifications are in `public/assets/aistudio/` and were also provided in the project files.

## Repository governance now present
- `PLAN.md` contains the detailed current checklist and verified updates.
- `PROJECT_ROADMAP.md` contains the milestone roadmap.
- `docs/PROJECT_WORKING_RULES.md` contains canonical repository rules.
- This handoff document records verified infrastructure state.

## Immediate next steps
1. Re-fetch latest `main` and read all four canonical docs before further edits.
2. Inspect R2 bucket settings, set restrictive CORS as required by the chosen upload path, and arrange a verified custom domain for public media.
3. Review the complete SQL migration against `05_Backend_Schema.md`; repair helper function grants/search paths, complete RLS and table grants, and ensure no public answer-key exposure.
4. Apply a reviewed forward-only migration; do not drop/reset production.
5. Create profile and Super Admin role for the verified existing owner Auth user.
6. Configure leaked-password protection and Auth redirect settings.
7. Implement real Worker/Pages Functions auth and R2 upload flow, then wire the existing UI to backend services.
8. Run checks and verify deployment for exact commit.

## Safety reminders
- Work on `main` only; no branches or PRs.
- Do not create another Supabase project.
- Never use Supabase Storage.
- Never expose secrets or service-role credentials.
- No real student data in test fixtures.
- Do not delete/overwrite existing data without explicit approval.
- Do not mark owner manual acceptance complete until the owner confirms testing.
