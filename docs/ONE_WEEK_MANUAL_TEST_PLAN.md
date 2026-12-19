# One-Week Owner Manual Test Plan — The Inspire Business Academy App

**Status:** Prepared for the owner's planned one-week manual QA window. Do not begin until the developer marks the remaining implementation gate as ready.  
**Environment:** Current Cloudflare Pages production project + existing Supabase project.  
**Timezone:** Asia/Karachi (PKT).  
**Important:** The owner may create clearly labelled TEST records during this week. These records must remain untouched until the owner explicitly requests cleanup after testing.

## Test-data safety

1. Prefix every test student's full name with `TEST - ` and use a dedicated test email alias.
2. Use non-real contact/CNIC details accepted by the form; never use another person's identity or financial details.
3. Use obvious labels such as `TEST PAYMENT`, `TEST EXPENSE`, `TEST ANNOUNCEMENT` and `TEST RESOURCE` in notes/titles where possible.
4. Do not send test activation links to unrelated people or publish test portfolio work publicly.
5. Do not create real payment transactions or send money. Use the app's supported payment methods only as test records.
6. Keep a short list of created TEST record IDs/references. Do not delete test data yourself if you want the developer to perform a controlled cleanup later.
7. The developer must not delete any records created during this week unless the owner explicitly asks for cleanup.

## Before Day 1

- Confirm the latest developer checkpoint says CI passed and the exact code commit is deployed.
- Owner completes Supabase Auth dashboard items: leaked-password protection, Site URL/invite redirect allowlist, and email delivery/SMTP verification. Allow these exact redirects:
  - `https://the-inspire-business-academy-app.pages.dev/admin/login?type=invite`
  - `https://the-inspire-business-academy-app.pages.dev/admin/login?type=recovery`
  - Existing student invite redirect: `https://the-inspire-business-academy-app.pages.dev/student/login?type=invite`.
- Prepare authorized Super Admin, Batch Admin and student test accounts. Do not share passwords or OTPs in chat.
- Confirm the Batch Admin accounts are assigned to only one batch each.
- Keep the current database/R2 baseline counts and export a manual database backup before creating records. The local JSON snapshot in the app is not a full database backup.

## Day 1 — Authentication, roles and navigation

1. Open the public home page on desktop and mobile; verify navigation, language switch and public contact/admissions links.
2. Sign in as Super Admin; verify all four batches and all admin modules are visible.
3. From Super Admin → Settings, invite a TEST Batch Admin by email and assign one batch. Verify the invitation arrives, password setup works, login succeeds and the account is scoped to exactly one batch.
4. Send a password reset email from the same panel; verify the recovery link opens the staff password setup screen and the new password works.
5. Sign out, then sign in as a Batch Admin; verify only the assigned batch's students, attendance, fees, diary and learning operations are accessible.
6. Try opening another batch's direct URL or record ID; access must be denied or the record must not appear.
7. Sign in as a student; verify only that student's dashboard and records appear.
8. Try a second student's direct record URL/ID; access must be denied.
9. Test logout, refresh, browser back and expired-session behavior.

**Pass evidence:** screenshots or notes for successful role access and denied cross-batch/cross-student access.

## Day 2 — Admissions and student onboarding

1. Submit one clearly labelled TEST admission inquiry from the public form.
2. Verify the form gives a reference code only after the server confirms success.
3. In Super Admin, locate the inquiry and change its status; refresh and verify it remains updated.
4. Create one TEST student through the authorized admin flow, with the correct batch and fee settings.
5. Verify the activation email/link arrives, opens the correct student activation route, and permits password setup.
6. Sign in as the new TEST student and verify the profile, batch and enrollment.
7. Try reusing the activation link; it must not be reusable after successful activation.

**Pass evidence:** inquiry reference, student code, activation result and denied second activation.

## Day 3 — Batch schedule, attendance and Daily Typing

1. Check all four class schedules and confirm the 20-minute Daily Typing slot is the first 20 minutes of each class.
2. Confirm Saturday/Sunday and configured holidays block instructional sessions.
3. Mark the TEST student Present, Absent and Leave on separate test dates; verify the student sees only their own attendance.
4. During the assigned batch slot, start Daily Typing and verify the lesson language follows the weekday alternation (English first).
5. Reload the page and confirm the session resumes without creating a duplicate session.
6. Verify the server blocks late starts when fewer than 12 minutes remain.
7. Complete a valid session and verify active time, WPM, accuracy and errors are saved from server calculations.
8. Attempt a session when attendance is not Present; it must be blocked.
9. Verify the public Free Typing page never creates official student sessions or rankings.

**Pass evidence:** attendance rows, session ID, verified status and score history.

## Day 4 — Daily Tests and Diary

1. Create a TEST daily assessment with the required question count and batch scope.
2. Try publishing an incomplete test; publishing must be blocked.
3. Publish the complete test and verify only the intended batch sees it.
4. Start the test as the TEST student; reload and verify answers autosave and the server timer remains authoritative.
5. Submit once; verify the server-calculated score and one-attempt restriction.
6. Confirm the answer key remains hidden until the configured final release time.
7. Create a TEST diary draft, save it, edit it and submit it for review.
8. Review the diary as the assigned admin; verify feedback appears to the correct student only.
9. Test permitted image uploads with a small test image; verify processed/compressed upload, private access and denial to other users.

**Pass evidence:** test status, attempt status/score, diary status/feedback and media access result.

## Day 5 — Fees, installments, receipts and expenses

1. Configure a TEST student's installment plan and verify total amounts reconcile with the selected fee convention.
2. Record a TEST payment with a small test amount; verify receipt number is server-generated.
3. Verify installment paid amount and remaining balance update correctly.
4. Attempt an overpayment; the server must reject it.
5. Verify students can view but cannot edit fee records.
6. Test payment correction through the authorized reversal flow; the original receipt must remain immutable and the reversal must be audited.
7. Record a clearly labelled TEST expense and verify it is separate from fee collections.
8. Void the TEST expense with a reason and verify the audit trail.
9. Check the receipt verification page using a valid and an invalid test receipt token.

**Pass evidence:** receipt number, reconciled balances, reversal/void reason and verification result.

## Day 6 — Learning Hub, lectures, syllabus, announcements and portfolio

1. Publish a TEST resource for all batches and another for one batch; verify visibility is correctly scoped.
2. Open a resource as a student; verify open/completion progress persists after reload.
3. Publish a TEST announcement; verify the intended student can mark it read and the read receipt persists.
4. Test Lecture Archive publish, batch visibility, video link validation and watched receipt.
5. Test syllabus order, checkpoint thresholds, batch pacing and student sign-off persistence.
6. Create a private TEST portfolio project; verify it is not public by default.
7. Grant showcase consent and publish the project; verify public visibility only while consent is active.
8. Revoke consent; verify the project is no longer public.
9. Confirm internal notes remain invisible to students and award badges appear only for the intended student.

**Pass evidence:** reload-persistent state and correct access boundaries.

## Day 7 — Reports, ranking, certificates, PWA and final regression

1. Generate a monthly report for a test month; verify expected, collected, remaining fees and expenses are separate.
2. Compare dashboard totals against the underlying TEST records.
3. Verify ranking weights and filters for batch/academy, weekly/monthly/all-time.
4. Verify Hall of Fame snapshots preserve the selected cycle and student details.
5. Test certificate issuance only after the academy's explicit completion criteria have been configured; verify public validation and revocation.
6. Install the PWA on Android/desktop and iPhone (Share → Add to Home Screen); verify update prompt and offline shell.
7. Verify private student/admin/API data is not cached and offline submissions never show success.
8. Test Urdu RTL and English LTR on mobile, tablet and desktop.
9. Run a final regression of login, attendance, Daily Typing, Daily Test, Diary, Fees and admin role isolation.

**Pass evidence:** report reconciliation, ranking snapshot, certificate validation, install/update behavior and responsive/RTL results.

## Defect reporting format

For every issue, record:
- Day and step number
- Role used (Super Admin / Batch Admin / Student / Public)
- Page/URL
- Exact action taken
- Expected result
- Actual result
- Approximate PKT time
- Screenshot or screen recording (hide passwords, OTPs, CNIC and private student data)

## End-of-week cleanup gate

- The owner sends an explicit request to clean up the week's TEST records.
- The developer first inventories TEST rows and related R2 objects, then reports exact tables/counts/IDs to be deleted.
- Only after that confirmation, delete the approved TEST records and linked TEST media. Never delete owner-created records that are not clearly labelled TEST.
- Recount tables and R2 objects after cleanup and verify permanent academy configuration, owner account and Super Admin role remain intact.
