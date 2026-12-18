# The Inspire Business Academy — Application Flow
**Version:** 2.0 | **Reference:** Approved 25-screen Stitch concept set

## 1. Global entry and language
Visitor opens public Home. English is default. Language switch changes content to Urdu and applies true RTL without changing route or losing form state. Public visitor can browse, inquire or open Free Public Typing Practice. Student/Admin login are separate entry points.

## 2. Public journey
1. Home → About / All-in-One Program / Free Public Typing / Admissions.
2. All-in-One Program → review ten integrated subject groups → admissions inquiry.
3. Free Public Typing → choose English QWERTY or Urdu Phonetic → choose 1/3/5 minutes or free practice → start → live metrics → result → retry or admissions CTA.
4. Admissions → enter inquiry details → client validation → bot protection → server submit → confirmation/reference. Public inquiry does not create an active student account.
5. Student Login → activation/login. No public signup.

## 3. Student journey
### 3.1 Authentication
Student enters credentials → server validates account status → session created → student dashboard. Invalid, inactive, reset-required, expired activation and network states are explicit. Student can request reset through controlled flow.

### 3.2 Dashboard and daily class
Dashboard shows assigned batch and today's class timeline. Daily Class contains:
- Daily Typing (one destination)
- Revision (Batch 4 shows Maghrib Prayer)
- Daily Test
- Teacher Lecture
- Daily Diary
No duplicate typing entry may appear in dashboard, sidebar, bottom navigation or nested pages.

### 3.3 Daily Typing
Student opens `/student/daily-typing` → server checks batch/date/session window and assigned language → ready state → start → server records session → heartbeat updates active time → client displays live metrics → server validates active time and calculates final score → completion/history. Under 12 active minutes is visibly incomplete; client timer cannot override server. Student history/analytics are tabs in this same feature. Progress page may show read-only summaries only.

### 3.4 Daily Test
Student opens Daily Test → server checks assigned batch and availability → locked or active. Active test has 20–40 MCQs and 25-minute server timer. Answers save securely; submit or expiry closes attempt → server grades → result visibility follows release policy. Answer key remains hidden until last batch closes at 19:00 PKT. Historical records read-only.

### 3.5 Daily Diary
Student opens diary → selects date/topic → writes summary → uploads image → server validates ownership/type/size → preview → submit → status pending/reviewed with feedback. Retry states must not create duplicate entries.

### 3.6 Other student areas
- Attendance & Schedule: read-only calendar, in/out history and assigned timetable.
- Fees & Receipts: read-only account summary, installment timeline and receipts.
- Learning Hub: browse/search published resources, preview/download; 24/7.
- Progress: unified ranking and weighted score, badges, certificates; typing stats read-only.
- Profile & Portfolio: private details, portfolio and external video links. Public sharing requires explicit consent.

## 4. Admin journey
### 4.1 Admin authentication
Admin Login → server authenticates → role and batch assignment loaded → Super Admin or Batch Admin shell. Batch Admin sees only assigned batch. Unauthorized route/API requests are denied server-side.

### 4.2 Executive dashboard
Select reporting period → load separate Expected, Collected and Remaining fee cards; operational metrics; separate expense totals; charts; top performers; remaining-fee students; recent activity. All metrics obey role scope.

### 4.3 Student directory and profile
Students → search/filter → select student → full profile page/drawer. Tabs/sections include personal, admission, attendance, Daily Typing history, tests, diary, fees, portfolio, certificates, internal notes and audit history. Edit/deactivate/mark-left actions require permission and audit reason as applicable.

### 4.4 Add student
Add Student → Personal Details → Education → Admission & Fees → Activation → Review.
- Enter all required personal/contact fields.
- Select batch.
- Select All-in-One; included modules appear read-only.
- Enter duration, total fees and admission fee.
- Show calculation convention and monthly installment.
- Generate single-use activation token/link.
- Review → create student → show success and activation status.
Errors preserve entered data. No password is shown or generated for admin viewing.

### 4.5 Attendance
Choose date and authorized batch → list students → set Present/Absent/Leave and in/out → preview late minutes → save → audit event. Historical changes require reason. Leave/absence do not create missed-work backlog.

### 4.6 Fees
Fees → period/batch/student filter → ledger → Add Payment → amount/date/method/reference → validate against allowed balance/adjustment rules → save transaction → receipt. Partial payments supported. Corrections/waivers are permission-gated and audited.

### 4.7 Expenses
Expenses → add category/title/amount/date/method/vendor/note/receipt → validate → save → history and monthly/category totals. Expense totals never get mixed into collected fees.

### 4.8 Monthly reports
Reports → choose any month/year → month archive card → detailed monthly report. Report includes finance, expenses, net cash position, student movement, attendance, academic, bilingual typing, diary, Students of the Week, Student of the Month, batch comparison, awards and data gaps. Print/PDF/CSV. WhatsApp action opens a prefilled draft for human review and manual send.

### 4.9 Learning operations
Daily Tests: create/edit questions, schedule by batch, preview, publish, monitor, release results only after 19:00 PKT. Typing Curriculum: manage 10 progressive rounds and question import, while preserving one student Daily Typing experience. Diary Review: review submissions. Sources: manage learning materials. Announcements: publish academy-wide or batch-scoped notices.

### 4.10 Settings and team
Super Admin manages academy settings, batches, holidays, All-in-One modules, four isolated Batch Admin assignments, permissions, activation/reset, audit, ranking weights, showcase consent and PWA preferences. Batch Admin cannot alter own scope or academy-wide security settings.

## 5. Navigation map
### Public
Home | About | All-in-One Program | Free Typing Practice | Admissions & Contact | Student Login

### Student
Dashboard | Daily Class | Learning Hub | Attendance | Fees | Progress | Profile
Daily Class contains Daily Typing, Daily Test, Daily Diary and schedule. Exactly one Daily Typing destination.

### Admin
Overview | Students | Attendance | Fees | Expenses | Reports | Learning Operations | Team & Settings

## 6. State and error flows
Every data-driven screen must define loading, empty, filtered-empty, validation error, permission denied, network error, retry and success states. Mutations use pending state and prevent duplicate submission. Offline mode is explicit and never reports a server mutation as successful.

## 7. Critical invariants
- No public signup.
- Exactly two distinct typing experiences total: public Free Public Typing and student Daily Typing.
- Exactly one student typing route/navigation destination.
- All-In-One auto-includes all subjects.
- Student reads own records only.
- Batch Admin scope fixed to one batch.
- Public never sees private student details.
- Financial totals are reconciled and separately labelled.
- Answer keys are not exposed before release.
- Single-use activation tokens cannot be replayed.
