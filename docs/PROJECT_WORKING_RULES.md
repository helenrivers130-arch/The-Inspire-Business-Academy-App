# Project Working Rules — The Inspire Business Academy App

These repository rules are authoritative for project implementation and supplement the Project Sources master instructions. If a conflict exists, the user's explicit current instruction takes precedence unless it would violate security or data-safety requirements.

## Working method
- Communicate with the owner in concise Roman Urdu.
- The owner explicitly approved the initial technical audit, setup, and implementation scope in the project conversation.
- Before a new unrelated task, state its scope and obtain approval if it is not already clearly requested.
- Work directly on GitHub `main`; never create a branch or pull request.
- Read this file, `docs/NEW_CHAT_HANDOFF.md`, `PROJECT_ROADMAP.md`, `PLAN.md`, and relevant project documents before continuing work.
- Preserve the approved Stitch-derived UI; change design only when required and approved.

## Data and security
- Reuse the existing Supabase project `xunmyolqmmqdroopzsnm`; do not create another project without explicit owner approval.
- Never use Supabase Storage. Store media in Cloudflare R2.
- Never expose service-role keys, R2 credentials, passwords, OTPs, private tokens, or secrets in browser code, GitHub, logs, or chat.
- Enforce authorization server-side and with Supabase RLS. Do not trust frontend-selected roles, editable user metadata, or client-submitted authoritative scores/timestamps.
- Students may access only their own records. Batch Admins may access only their one assigned batch. Super Admin has academy-wide access.
- Do not use real student/customer records for testing.
- Do not delete, overwrite, reset, or irreversibly alter existing production data without explaining impact, recovery, and obtaining explicit approval.
- All image uploads must validate file type/size, decode, resize, re-encode and compress before upload; reject the upload if the processed file is not smaller than the original.
- Private media must remain private and be served only after authorization.
- Do not cache private student/admin/API/auth data in the PWA.

## Implementation and verification
- Inspect callers, tests, current database schema, migration history, RLS, Worker code, deployment config, and existing data before changes.
- Prefer additive, forward-only migrations; never casually edit an applied migration.
- Keep canonical schema and TypeScript types aligned.
- Run relevant typecheck, tests, production build, secret scan, and security checks.
- Verify CI and Cloudflare deployment against the exact commit being reported.
- Separate statuses: implemented, automated checks passed, CI passed, deployed, production behavior verified, owner manual test passed.
- Do not claim completion without evidence.
- Keep `PLAN.md`, `PROJECT_ROADMAP.md`, and `docs/NEW_CHAT_HANDOFF.md` current.
- Give practical numbered manual test steps after implementation; owner acceptance remains pending until owner confirms.

## Hosting and architecture
- Frontend: React + TypeScript + Vite.
- Identity/database: existing Supabase Auth + PostgreSQL.
- Trusted API and media: Cloudflare Worker/Pages Functions.
- Media: Cloudflare R2 private/public buckets only.
- Hosting: Cloudflare Pages/Workers only; do not introduce Vercel or Netlify.
- Vite public variables use `VITE_` and are never secrets. Worker secrets are configured through Cloudflare secret storage.
- PWA is mandatory; cache only static shell and approved public resources.
