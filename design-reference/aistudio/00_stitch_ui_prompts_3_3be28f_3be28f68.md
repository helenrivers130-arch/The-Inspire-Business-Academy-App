# THE INSPIRE BUSINESS ACADEMY — NEW STITCH UI/UX MASTER PROMPT
**Version:** 2.0 — Complete Visual Redesign

# 0. NON-NEGOTIABLE INSTRUCTIONS FOR STITCH

Read this entire document before generating screens.

1. Create exactly **25 screens**, never more. Every screen must have Desktop and Mobile layouts; both count as one screen.
2. Generate five screens at a time: 01–05, 06–10, 11–15, 16–20, 21–25.
3. After each batch, stop and ask only: **“Agli 5 screens bana doon?”** Continue only after “HAAN”.
4. Do not ask technical questions. Do not skip, merge or add screens.
5. Maintain one consistent design system. Produce polished, presentation-ready interfaces, not wireframes or generic templates.
6. This is a **complete visual redesign from scratch**. Do not reuse the previous website's styling, typography, colors, layout, components or page composition.
7. Use realistic but clearly fictional demo records. Never imply sample student names, financial figures or testimonials are genuine.

The design must be beautiful, premium, image-led, modern, welcoming and easy to use. Visual quality is a core requirement.

# 1. PROJECT OVERVIEW

**Academy:** The Inspire Business Academy, Sadiqabad, Punjab, Pakistan  
**Lead Instructor / CEO:** Mr Adeel Bhatti  
**Phone / WhatsApp:** +92 309 3534289  
**Email:** theinspirebusinessacademy@gmail.com  
**Timezone:** Pakistan Standard Time (UTC+05:00)  
**Working days:** Monday–Friday; Saturday and Sunday off.

Build three connected experiences:
- Public website: academy marketing, All-in-One program, admissions/contact and a free public typing tool.
- Student Portal: private learning, progress, attendance, fees, resources and profile.
- Admin Panel: student management, attendance, fees, expenses, monthly reports, learning operations and settings.

## Roles
1. Public visitor — browse, inquire, use public typing without login.
2. Student — access only own private records.
3. Batch Admin — access only the assigned batch.
4. Super Admin — academy-wide authority.

No public signup. No parent accounts. No extra instructor/tenant roles.

## Languages
English default; visible English / اردو switch. Urdu must use a beautiful, legible Nastaliq font and true RTL layout. Mirror navigation, tables, forms, charts, spacing and direction-aware icons. Handle mixed RTL/LTR content (phone, dates, PKR, email) correctly.

# 2. GLOBAL VISUAL DESIGN SYSTEM

## Creative direction: “Modern Digital Academy”
A premium international digital-skills academy aesthetic: warm, aspirational, energetic, polished and professional. Not a generic school template or plain CRUD dashboard.

## Color palette
Use and refine this cohesive palette consistently:

| Token | Hex | Use |
|---|---|---|
| Midnight Navy | `#14213D` | Brand, headings, dark admin sidebar |
| Royal Indigo | `#3949AB` | Primary actions |
| Electric Blue | `#4F7CFF` | Highlights, links |
| Inspire Teal | `#14B8A6` | Progress and success accents |
| Warm Amber | `#F4B544` | Awards and attention |
| Soft Cream | `#FFF9F0` | Warm public backgrounds |
| Mist | `#F4F7FB` | App backgrounds |
| White | `#FFFFFF` | Cards and forms |
| Ink | `#172033` | Primary text |
| Slate | `#64748B` | Secondary text |
| Border | `#E5EAF2` | Dividers |
| Success | `#15803D` | Paid/present |
| Warning | `#D97706` | Due/attention |
| Danger | `#DC2626` | Overdue/errors |

Use gradients selectively: navy-indigo hero, subtle blue/teal glow, warm amber accents. Do not gradient-fill every card. Maintain WCAG AA contrast.

## Typography
- English headings: Plus Jakarta Sans or Manrope (choose one).
- English body/UI: Inter.
- Urdu: Noto Nastaliq Urdu or equivalent.
- Use excellent hierarchy, line-height and readable sizes. Avoid cramped labels and generic old-looking fonts.

## Layout and surfaces
- 8px spacing scale.
- Public max-width 1200–1320px.
- Admin desktop: collapsible left sidebar, topbar, structured content grid.
- Cards 16–22px radius; hero panels 24–32px.
- Inputs 12–14px radius, generous height and visible focus rings.
- Delicate borders, subtle layered shadows, spacious tables and clear chart legends.

## Image-led UI — avoid generic icon-heavy design
Use high-quality photography and custom illustrations for hero sections, course cards, feature tiles, learning modules, empty states, student achievements, resources and quick actions. Use authentic South Asian learners in modern computer labs, instructor teaching, keyboards, design/video work and collaboration.

Illustration style: premium 3D editorial/clay or polished editorial cutouts, soft lighting, controlled brand palette, consistent style. Use real academy logo/photos only when supplied; otherwise use replaceable placeholders. Never use watermarked/random mismatched stock images, cheesy poses or text baked into images.

Use simple consistent icons only where necessary for usability (search, close, menu, chevron, calendar, password visibility, table actions, status). No emoji as UI icons. Images should replace decorative icon tiles, not critical form affordances.

## Motion
Tasteful scroll reveals, gentle hero motion, hover lift/image zoom, button feedback, animated progress rings, chart transitions, modal/drawer transitions, skeleton shimmer and success check animation. Respect `prefers-reduced-motion`. No distracting loops or excessive parallax.

## Responsive
Every screen needs Desktop and Mobile; consider tablet. Minimum touch target 44×44px. No clipped text, overlapping cards or tiny controls. Public navigation collapses cleanly. Student portal is mobile-first. Admin tables become readable stacked cards or controlled horizontal scroll. Mobile forms use sticky bottom actions where appropriate.

# 3. BUSINESS RULES THE UI MUST REFLECT

## All-in-One program
Normal academy enrollment is the integrated **All-in-One** program. The admin must not individually tick ten separate courses. Selecting All-in-One automatically includes:
1. Computer Basics
2. MS Office: Word, Excel, PowerPoint
3. Graphic Design
4. Video Editing
5. Web Development
6. Bilingual Typing & Office Automation
7. YouTube
8. Facebook
9. AI Website Development
10. Android App Development

MS Office is one group with three submodules. Any future standalone programs, if offered, are separate optional enrollment types.

## Four fixed batches
| Batch | Group | Schedule |
|---|---|---|
| 1 | Girls | 10:00 AM–12:00 PM |
| 2 | Boys | 12:00 PM–2:00 PM |
| 3 | Girls | 2:00 PM–4:00 PM |
| 4 | Boys | 5:00 PM–7:00 PM |

## Daily class schedule
1. Typing — 20 min
2. Revision — 25 min (Batch 4 uses this block for Maghrib prayer)
3. Daily Test — 25 min
4. Teacher Lecture — 35 min
5. Daily Diary — 15 min

Daily test and active student typing are accessible only during assigned class time. Historical records and learning resources are viewable 24/7.

## Exactly TWO typing experiences — never duplicate
**Public Typing Practice:** A separate public website page, no login. English QWERTY and Urdu Phonetic; 1/3/5-minute timed tests and free practice; live WPM, accuracy, errors, timer; visual keyboard/finger guide; CTA to All-in-One and admissions. It creates no official student records, attendance, ranking, certificates or course progression.

**Student Daily Typing:** Exactly ONE typing destination in Student Portal, named **Daily Typing**. English and Urdu alternate on instructional days, starting English. 20-minute slot; 12-minute compulsory active typing. Server-authoritative time, WPM and accuracy. Keyboard guide, lesson, progress, history and analytics all live inside this one area. Do not create another Student Typing Course, Typing Practice, Typing Test or second typing navigation item. Typing analytics in Progress are read-only.

## Privacy and admin hierarchy
Student records are private to that student and authorized admins. Public showcases require explicit consent. Never expose CNIC, guardian phone, address, fees or private attendance publicly.

One Super Admin; four Batch Admins each mapped to exactly one batch; students access only their own records. Batch Admins cannot access other batches. Admin actions are auditable.

# 4. EXACT SCREEN INVENTORY — 25 SCREENS

| # | Screen | Role | Purpose |
|---:|---|---|---|
| 01 | Public Home | Public | Premium landing page |
| 02 | About the Academy | Public | Mission, instructor, story |
| 03 | All-in-One Program & Courses | Public | Integrated curriculum |
| 04 | Public Typing Practice | Public | Free login-free typing |
| 05 | Admissions & Contact | Public | Inquiry, contact, location |
| 06 | Student Login | Student | Secure sign-in |
| 07 | Student Dashboard | Student | Personal overview, daily timeline |
| 08 | Student Daily Typing | Student | One student typing experience |
| 09 | Student Daily Test | Student | Class-window assessment |
| 10 | Student Daily Diary | Student | Daily notes and image upload |
| 11 | Student Attendance & Schedule | Student | Attendance and timetable |
| 12 | Student Fees & Receipts | Student | Read-only fee ledger |
| 13 | Student Learning Hub | Student | Resources, lectures, notices |
| 14 | Student Progress & Achievements | Student | Ranking, badges, certificates |
| 15 | Student Profile & Portfolio | Student | Private profile and work |
| 16 | Admin Login | Admin | Secure sign-in |
| 17 | Admin Executive Dashboard | Admin | Finance and operations overview |
| 18 | Student Directory & Complete Profile | Admin | All students and full history |
| 19 | Add / Edit Student | Admin | Full admission/onboarding form |
| 20 | Attendance Management | Admin | Batch-scoped attendance |
| 21 | Fees & Installments Management | Admin | Expected, collected, remaining |
| 22 | Expenses Management | Admin | Expense entry and history |
| 23 | Monthly Reports & Analytics | Admin | Historical month reports |
| 24 | Learning Operations | Admin | Tests, typing curriculum, diary, resources |
| 25 | Admin Settings & Team | Admin | Batches, courses, admins, security |

# 5. SCREEN-BY-SCREEN SPECIFICATIONS

## 01 — PUBLIC HOME
- Premium navigation: logo, Home, About, All-in-One Program, Free Typing, Contact, language switch, Student Login, Apply for Admission.
- Hero headline: **“Learn Digital Skills. Build Your Future.”**
- Explain the integrated computer, office, creative, web, social and AI learning program.
- Hero image: authentic South Asian learner in modern computer lab, layered visual cards for design, coding, office and typing.
- CTAs: “Explore All-in-One Program” and “Try Free Typing”.
- Trust strip: practical learning, guided instruction, bilingual typing, progress tracking.
- Student of the Week and Student of the Month spotlight cards below hero: portrait, award illustration, achievement highlights; consent-safe. Beautiful empty states if no honoree.
- Image-led curriculum preview, Why Learn With Us, learning journey (Join → Learn → Practice → Build Projects → Grow), gallery, CTA, polished footer.
- Testimonials only if genuine supplied content; otherwise mark demo placeholders clearly.
- Mobile: compact menu, stacked hero, swipeable spotlights, responsive course cards.

## 02 — ABOUT THE ACADEMY
- Editorial hero and academy/lab imagery.
- Mission, vision, values.
- CEO/Lead Instructor Mr Adeel Bhatti feature with replaceable portrait placeholder.
- Learning environment gallery.
- Practical learning, daily practice, progress tracking, portfolio building.
- Four batch schedule preview and admissions CTA.

## 03 — ALL-IN-ONE PROGRAM & COURSES
- Hero names **All-in-One Digital Skills Program** and explains all subjects are taught together.
- Ten image-led subject cards listed in Section 3.
- MS Word, Excel and PowerPoint grouped under one MS Office card.
- Connected learning roadmap and practical project outcomes.
- Fee/duration only when configured; never invent prices.
- Admissions CTA and FAQ accordion.

## 04 — PUBLIC TYPING PRACTICE
- Clearly label “Free Public Typing Practice”; no login.
- Language selector English QWERTY / Urdu Phonetic.
- Mode: 1 min / 3 min / 5 min / Free Practice.
- Passage area with word highlighting and error feedback; large typing input.
- Live WPM, accuracy, correct characters, errors and timer.
- Visual on-screen keyboard/finger placement guide.
- Start, pause, restart, result summary, Try Again, All-in-One CTA.
- Explicitly say public practice does not save official student progress.
- Mobile: collapsible keyboard guide; typing area remains usable when mobile keyboard is visible.

## 05 — ADMISSIONS & CONTACT
- Inquiry fields: Student Name, Student Phone, Email, Father's/Guardian Name, Father's/Guardian Phone, Gender, Preferred Batch, Preferred Program (All-in-One default), Qualification, Message.
- Validation, phone formatting, required markers, bot-protection placeholder, submit and confirmation/reference state.
- Contact +92 309 3534289; theinspirebusinessacademy@gmail.com; Sadiqabad, Punjab, Pakistan.
- Map placeholder only; do not invent exact street address.
- WhatsApp CTA, FAQs, responsive grouped form.

## 06 — STUDENT LOGIN
- Branded split-screen with inspiring learning image and focused login card.
- Email/username, password, show/hide, sign in, activation/reset help, language switch.
- No public signup.
- Loading, invalid credentials, inactive account, expired/used activation, network error and success states.

## 07 — STUDENT DASHBOARD
- Welcome, profile photo, name and assigned batch.
- Summary: attendance, typing progress, recent test performance, private fee balance.
- Today's timeline: Daily Typing 20m; Revision 25m (Batch 4 shows Maghrib Prayer); Daily Test 25m; Lecture 35m; Daily Diary 15m.
- Current class-time notice with next session time outside class hours.
- Exactly one quick action called **Daily Typing**. No other typing tile.
- Links: Daily Test, Daily Diary, Attendance, Fees, Learning Hub, Progress.
- Announcements and weekly learning summary.
- Mobile bottom nav: Home, Daily Class, Learning, Progress, Profile. Daily Typing appears once inside Daily Class.

## 08 — STUDENT DAILY TYPING
- The only student typing destination.
- Assigned language for today, lesson title, server-based session status/countdown.
- 20-minute slot visual and 12-minute compulsory active time.
- Large typing workspace with live WPM, accuracy, active time, errors.
- English/Urdu alternate-day indicator, starting English.
- Collapsible keyboard/finger guide.
- States: outside class (locked + next class), ready, active, reconnect, minimum reached, under 12 active minutes, completed.
- Tabs within this same screen: Today, Lesson Progress, History & Analytics. These are not separate tools/pages.
- WPM and accuracy trend charts.
- Never trust client-reported time or score.

## 09 — STUDENT DAILY TEST
- Test date, batch, availability.
- Outside class window: locked state and next available class.
- During test: 20–40 MCQs, 25-minute timer, progress, question navigator, previous/next, submit confirmation.
- Selected/unanswered states, autosave/reconnect status; never claim offline submission succeeded.
- Answer key hidden until final batch closes at 7:00 PM PKT.
- Historical tests read-only 24/7.
- Mobile one-question-at-a-time interface.

## 10 — STUDENT DAILY DIARY
- Date, lecture/topic, learning summary, diary photo upload.
- Preview, compression notice, upload progress, replace/remove before submission.
- Draft/uploading/submitted/reviewed statuses.
- Diary history gallery and empty state.
- Mobile camera/gallery upload.

## 11 — STUDENT ATTENDANCE & SCHEDULE
- Monthly calendar with Present/Absent/Leave/Holiday legend.
- Summary: present, absent, approved leave, attendance %, late minutes.
- Daily detail with in/out times.
- Assigned batch schedule, weekly timetable and holidays.
- Read-only student view. Mobile agenda/list alternative.

## 12 — STUDENT FEES & RECEIPTS
- Private total course fee, admission fee, collected, remaining, next installment.
- Installment timeline with due date, amount, paid/unpaid/overdue.
- Payment history, receipt preview/download, Contact Admin.
- Read-only; no payment entry or edit controls.

## 13 — STUDENT LEARNING HUB
- Central resources: PDFs, documents, prompts, lecture materials and external video links.
- Search/filter by subject, module, category and type.
- Image-led resource cards, notices with pinned/unread states, learning roadmap.
- 24/7 published-resource access, preview/download.

## 14 — STUDENT PROGRESS & ACHIEVEMENTS
- Performance overview and trends.
- One unified overall ranking; no separate English/Urdu leaderboards.
- Batch/Academy tabs; Weekly/Monthly/All-Time filters.
- Top-three podium, personal rank highlight.
- Weight breakdown: typing 35%, daily tests 30%, diary 10%, attendance 15%, punctuality 10% (total 100%).
- English/Urdu contributions inside one typing pillar.
- Earned/locked badges, 10-lesson typing milestones and certificates.
- This is read-only progress, not a second typing tool.

## 15 — STUDENT PROFILE & PORTFOLIO
- Read-only profile photo, name, ID, batch and personal details.
- Portfolio project cards with images, descriptions, skills and external video links.
- No direct video upload; YouTube/Google Drive URLs only.
- Private by default; explicit consent for public sharing.
- Public-safe preview separated from private data; certificates gallery.

## 16 — ADMIN LOGIN
- Premium secure admin login.
- Email/username, password, show/hide, reset flow.
- No admin signup.
- Invalid, deactivated, locked, loading, network error and success states.

## 17 — ADMIN EXECUTIVE DASHBOARD
Premium SaaS analytics dashboard with collapsible sidebar and topbar (global search, date/month selector, notifications, language, profile).

Sidebar: Overview, Students, Attendance, Fees, Expenses, Reports, Learning Operations, Team & Settings.

**Three separate financial KPI cards, never combine:**
1. Expected Fees — expected for selected period.
2. Collected Fees — actually received in selected period.
3. Remaining Fees — unpaid/outstanding balance.

**Operational cards:**
- Total Active Students
- Total Left Students
- New Admissions This Month
- Fees Collected Today
- Expenses Today
- Total Expenses This Month

**Dashboard content:**
- Monthly expected-vs-collected chart.
- Expense trend.
- Net cash position (collected minus expenses; do not call it profit).
- Batch-wise student distribution.
- Top Performing Students list with portrait, name, batch, score, badge.
- Students with Remaining Fees list near bottom: name, batch, balance, due status, open profile.
- Recent admissions, collections and expenses.
- Today's attendance snapshot and alerts for overdue fees, consecutive absences and pending actions.
- Use charts, tables, portraits and differentiated KPI layouts; no repetitive tiny white cards.
- No invented real figures; use labeled demo data only.
- Batch Admin sees assigned batch only. Mobile KPIs stack/scroll and remaining-fee/top-performer sections remain accessible.

## 18 — STUDENT DIRECTORY & COMPLETE PROFILE
**Directory:** Search name, ID, phone, email; filter batch, gender, active/left, admission month, fee status. Tabs Active/Left/All. Summary counts. Table columns: photo, name/ID, batch, All-in-One, admission date, fee status, account status, actions. Add Student CTA, pagination and empty/loading/error states.

Clicking any student opens a complete profile page or wide drawer:
- Header: photo, name, ID, batch, active/left, program, quick actions.
- Personal details (sensitive fields admin-only).
- Academic: All-in-One and included modules.
- Attendance: present/absent/leave, in/out, late minutes.
- Daily Typing: English/Urdu history, WPM, accuracy, active time, lesson progress.
- Daily Tests: chronological scores and integrity notes.
- Daily Diary: images and summaries.
- Fees: total, admission, installments, collected, remaining, receipts.
- Portfolio, certificates, badges.
- Internal admin notes (never student-visible).
- Audit/history.
- Edit, deactivate/reactivate, mark left, print summary.
- Sensitive/destructive actions require confirmation and reason.

## 19 — ADD / EDIT STUDENT
This is a critical screen. Include every field, grouped into a beautiful stepper/multi-section form.

**Personal:** Student Name; Father Name; DOB; CNIC; Phone; Guardian Phone; Address; Gender; Profile Photo upload/crop/preview.

**Education:** Qualification.

**Admission:** Admission Date; Email; Batch (1–4, display group and time); Program = **All-in-One** by default; Total Duration in Months; Total Fees; Admission Fee; Monthly Installment auto-calculated; **Generate Single-Use Activation**.

When All-in-One is selected, automatically include every subject/module in Section 3. Show included subjects as a read-only summary. Do not force ten individual checkboxes.

**Fee calculation UI:**
Show Total Program Fee, Admission Fee, Remaining Course Balance, Duration, Estimated Monthly Installment.
Default calculation: `(Total Fees − Admission Fee) ÷ Duration in Months`.
If Total Fees is defined as tuition excluding admission fee, display admission fee as an additional charge and calculate installments from Total Fees ÷ Duration. Make labels/helper text explicit so admission fee is never double-counted. Do not silently change entered amounts.

**Activation:** Generate Single-Use Activation Link/Code; success state with copy link and expiry/one-use notice. Design expired/used/revoked states. Never assign/display plaintext passwords.

**UX:** Stepper Personal → Education → Admission & Fees → Activation → Review. Inline validation, batch/gender mismatch warning, Save Draft, Create Student, Cancel, final review. After creation show student summary and activation status. Edit mode never reveals passwords. Mobile one-column, sticky actions.

## 20 — ATTENDANCE MANAGEMENT
- Date and batch filters; Batch Admin sees only assigned batch.
- Student list with photo, name, Present/Absent/Leave, in/out, late minutes.
- Quick status controls, clock-in/out fields, automatic late calculation.
- Bulk actions with confirmation and selected count.
- Calendar, daily summary, holiday shortcut.
- Historical edits require reason/audit note.
- Mobile cards with large controls.

## 21 — FEES & INSTALLMENTS MANAGEMENT
- Three separate KPI cards: Expected, Collected, Remaining.
- Search/filter student, batch, month, paid/unpaid/overdue.
- Student fee ledger: total, admission, duration, plan, payment history.
- Add Payment: amount, date, installment/month, payment method/reference, admin note.
- Partial and multiple installment support.
- Due-date timeline and statuses.
- Receipt preview/print/download.
- Adjustments/discounts/waivers permission-gated and audited.
- Separate expected, actual collected and remaining. Batch-scoped permissions.

## 22 — EXPENSES MANAGEMENT
- Separate page; KPI: Expenses Today, Expenses This Month, selected-period expenses.
- Add Expense: title, category, amount PKR, date, payment method, vendor (optional), description/note, receipt upload (optional).
- Categories: Rent, Electricity, Internet, Salaries, Equipment, Maintenance, Marketing, Supplies, Other; admin can manage categories.
- History table: date, title, category, amount, method, entered-by.
- Search, date/category filters, edit with audit history, delete only with permission/confirmation.
- Monthly trend and category breakdown.
- Never combine expense and fee collection totals.

## 23 — MONTHLY REPORTS & ANALYTICS
Dedicated reports page. Month/year selector and reverse-chronological month cards. Each month card: period, expected, collected, remaining, expenses, active students. Clicking opens that historical month's full report.

Detailed monthly report:
1. Financial: expected, collected, remaining, expenses, net cash position (collected minus expenses).
2. Fee collection: daily/weekly/monthly chart, unpaid/overdue, batch breakdown.
3. Expenses: total, category breakdown, dated entries and trend.
4. Student movement: opening active, new admissions, left students, closing active.
5. Attendance: present/absent/leave, attendance %, late minutes, batch comparison.
6. Academic: daily test average, top performers, participation.
7. Typing: bilingual combined score, English/Urdu breakdown, WPM, accuracy, lesson milestones. Do not create duplicate typing products.
8. Daily Diary completion.
9. Students of the Week for each week in selected month.
10. Student of the Month.
11. Weekly/monthly top performer rankings.
12. Badges and certificates issued.
13. Batch-wise comparison for all four batches.
14. Admin notes and data gaps.

Actions: Print, PDF, CSV (permitted fields), WhatsApp share button that opens prefilled message for admin review/send. Historical month must remain independently reproducible. Empty/no-data state must be honest.

## 24 — LEARNING OPERATIONS
Organized sub-navigation/tabs:
- Daily Tests: list by date/batch; create/edit 20–40 MCQs, options and answer key; preview; schedule; draft/scheduled/active/completed/locked/released. Answer key released only after final batch closes 7 PM PKT.
- Typing Curriculum: English/Urdu lessons, 10-lesson progression, targets, thresholds and student history. This administers the single student Daily Typing experience; it does not create another student typing page.
- Daily Diary Review: gallery by student/batch/date/status; preview and approve/flag with feedback.
- Sources: upload/manage PDF, DOC/DOCX, TXT, MD, JSON and allowed docs; external video URLs; categorize by module/batch; publish/archive. Student read-only.
- Announcements: academy-wide or batch-specific; draft, publish, schedule, pin, archive; preview cards.

## 25 — ADMIN SETTINGS & TEAM
- Academy profile/contact and logo/brand assets.
- Four batch schedules and holiday calendar.
- All-in-One program and module catalog.
- Super Admin management of exactly four isolated Batch Admin assignments.
- Role/permission matrix.
- Account activation/reset, single-use links.
- Security overview and audit log.
- Public showcase consent and Student of Week/Month selection.
- Ranking weights and eligibility thresholds.
- Notifications/report preferences.
- PWA/install info.
- Regional settings: PKR, Asia/Karachi.
- Destructive actions separated and confirmation-protected.

# 6. NAVIGATION ARCHITECTURE

**Public:** Home | About | All-in-One Program | Free Typing Practice | Admissions & Contact | Student Login

**Student:** Dashboard | Daily Class | Learning Hub | Attendance | Fees | Progress | Profile. Daily Class contains Daily Typing (one only), Daily Test, Daily Diary and lecture/revision timeline. Progress may show read-only typing analytics but never another practice tool.

**Admin:** Overview | Students | Attendance | Fees | Expenses | Reports | Learning Operations | Team & Settings.

# 7. FINANCIAL UI RULES
- Currency PKR formatted `Rs. 25,000/-`.
- Expected, collected and remaining are always separate.
- Expenses separate from fee payments.
- Net Cash Position = collected minus recorded expenses; do not call profit.
- Period filter must be obvious.
- Never invent real financial figures or student totals. Mark all sample data as demo.

# 8. SECURITY & PRIVACY UI RULES
- No public student/admin signup.
- Admin-created student accounts only.
- Never display or store plaintext passwords.
- Secure time-limited single-use activation/reset links.
- CNIC, address, guardian phone, fees, attendance, scores and private portfolio are not public.
- Batch Admins only see assigned batch.
- Sensitive Super Admin actions require confirmation and audit context.
- Public certificate verification only shows validity, student name, credential title and issue date.
- Public student spotlights require explicit consent.

# 9. PWA UI
Include install prompt/banner, academy app icon direction, offline screen, retry action, update-available prompt and iPhone “Share → Add to Home Screen” guidance. Never imply private/admin data is cached or available offline; never show offline submission as successful.

# 10. REUSABLE COMPONENT SYSTEM
Create consistent public navigation/footer, admin sidebar/topbar/mobile drawer, student bottom navigation, button variants, form controls, uploaders, KPI/finance cards, student portrait cards, tables/filters/pagination, tabs, accordions, drawers, dialogs, status chips, charts, progress rings, podiums, badges, certificates, toasts, alerts, skeletons, empty states and error states.

# 11. FINAL QUALITY CHECKLIST
- New visual design clearly differs from old website.
- Beautiful consistent colors; premium readable English and Urdu typography.
- Image-led design; no generic icon-heavy decoration.
- Polished restrained animations; reduced-motion support.
- Same brand across public, student and admin areas.
- All 25 screens have desktop and mobile layouts.
- Public typing is login-free and separate.
- Student Portal has exactly one Daily Typing experience.
- All-In-One auto-selects every subject/module.
- Add Student contains every required field and single-use activation.
- Fee calculation explains admission-fee treatment.
- Student Directory opens complete profile and all records.
- Dashboard has separate Expected, Collected, Remaining cards and all specified operational metrics/lists.
- Dedicated Expenses page exists.
- Monthly Reports opens any previous month and displays complete report.
- Four batches/schedules correct.
- Batch Admin restrictions and Super Admin access reflected.
- No private data on public pages.
- PWA install/offline/update states designed.
- Forms include focused/invalid/submitting/success/error states.
- Tables include loading/empty/filtered-empty/error states.
- Mobile controls touch-friendly; Urdu RTL genuinely mirrored.

Do not declare a screen complete if it is only a wireframe. Build polished UI with realistic content and all key states.

**Start with Screens 01–05 only. After completing them, ask exactly: “Agli 5 screens bana doon?”**
