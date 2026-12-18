# The Inspire Business Academy — Product Requirements Document
**Version:** 2.0 | **Baseline:** Stitch Visual Redesign ZIP | **Status:** Build specification

## 1. Product vision
Deliver a polished, bilingual digital academy platform for The Inspire Business Academy, Sadiqabad, Punjab, combining a public marketing website, a private student learning portal and a secure academy administration console.

**Business identity**
- Academy: The Inspire Business Academy
- CEO / Lead Instructor: Mr Adeel Bhatti
- Phone / WhatsApp: +92 309 3534289
- Email: theinspirebusinessacademy@gmail.com
- Timezone: Asia/Karachi (PKT, UTC+05:00)
- Working days: Monday–Friday; Saturday/Sunday off.

## 2. Goals
1. Present a premium, image-led public academy experience and increase qualified admission inquiries.
2. Offer a separate free public typing practice tool that requires no login.
3. Give students one clear Daily Typing destination plus tests, diary, attendance, fees, learning resources and progress.
4. Let authorized admins manage admissions, student records, attendance, fees, expenses, reports and learning operations.
5. Enforce student privacy, batch isolation, auditability and server-authoritative assessment/typing.
6. Deliver an installable responsive PWA with English and Urdu RTL support.

## 3. User roles
- Public visitor: public pages, admissions inquiry, public typing.
- Student: own records only; no public signup.
- Batch Admin: operational access limited to exactly one assigned batch.
- Super Admin: academy-wide management and governance.
No parent accounts. No student self-registration. Admin-created accounts only.

## 4. Flagship program and curriculum
Normal enrollment is **All-in-One Program**. One program enrollment includes:
1. Computer Basics
2. MS Office (Word, Excel, PowerPoint as submodules)
3. Graphic Design
4. Video Editing
5. Web Development
6. Bilingual Typing & Office Automation
7. YouTube
8. Facebook
9. AI Website Development
10. Android App Development
The admission UI selects All-in-One once and displays included modules read-only; it must not require ten independent course selections.

## 5. Batch schedule
| Batch | Group | Time |
|---|---|---|
| 1 | Girls | 10:00–12:00 |
| 2 | Boys | 12:00–14:00 |
| 3 | Girls | 14:00–16:00 |
| 4 | Boys | 17:00–19:00 |
All times Asia/Karachi. Saturday/Sunday are weekly off; holidays configurable by authorized admin.

## 6. Daily class structure
- Typing: 20 minutes.
- Revision: 25 minutes; Batch 4 uses this period for Maghrib prayer.
- Daily Test: 25 minutes.
- Teacher Lecture: 35 minutes.
- Daily Diary: 15 minutes.

## 7. Typing experiences — exactly two
### 7.1 Free Public Typing Practice
Public website page, no authentication. English QWERTY and Urdu Phonetic, 1/3/5-minute tests and free practice, live WPM/accuracy/errors/timer, keyboard/finger guide, result summary and All-in-One/admission CTAs. It must not create official student records, attendance, ranking, certificates or progression.

### 7.2 Student Daily Typing
Exactly one student typing destination named **Daily Typing**. The 20-minute class slot includes at least 12 minutes compulsory active typing. English and Urdu alternate on instructional days, starting English. Session time, WPM and accuracy are server-authoritative. Lesson progress, keyboard guide, history and analytics live inside this same feature. Progress screen may display read-only typing analytics but must not create a second typing tool.

## 8. Student requirements
- Secure login and activation/reset flow; no public signup.
- Dashboard with batch, class timeline, attendance, test and typing progress, private fee balance and announcements.
- Daily Typing, Daily Test, Daily Diary.
- Attendance and schedule read-only.
- Fees ledger and receipts read-only.
- Published Learning Hub resources available 24/7.
- Progress, unified ranking, badges and certificates.
- Private profile and portfolio; external video links only, no direct video uploads.
- Public portfolio/showcase only after explicit consent.

## 9. Admin requirements
- Executive dashboard: separate Expected Fees, Collected Fees, Remaining Fees; active students; left students; admissions this month; fees collected today; expenses today; expenses this month; top performers; students with remaining fees.
- Student directory with search/filter and complete profile drill-down.
- Admission form: name, father name, DOB, CNIC, phone, guardian phone, address, total fees, duration months, auto-calculated monthly installment, admission fee, gender, profile photo, qualification, admission date, email, batch and single-use activation generation.
- Attendance marking: Present/Absent/Leave, in/out, late minutes.
- Fees and installments with partial/full payments, receipts and adjustments under permission.
- Separate expenses module.
- Historical month reports with financial, expense, student movement, attendance, academic, typing, diary and weekly/monthly performer sections.
- Learning operations: daily MCQ tests, typing curriculum administration, diary review, resources, announcements.
- Team/settings: Super Admin, four isolated Batch Admins, batches, holidays, security, consent and audit.

## 10. Financial rules
- Currency format: `Rs. 25,000/-`.
- Expected, collected and remaining are distinct values and period definitions must be visible.
- Expenses are separate from fee collections.
- Net cash position = collected fees minus recorded expenses; never label this “profit”.
- Monthly installment default: `(Total Fees − Admission Fee) ÷ Duration Months` when Total Fees includes admission fee. If tuition total excludes admission fee, show admission fee as additional charge and calculate tuition installments separately. Never double-count or silently reinterpret amounts.

## 11. Ranking and assessments
Overall score weights: Typing 35% (English/Urdu split equally inside typing), Daily Tests 30%, Diary 10%, Attendance 15%, Punctuality 10%. One unified overall ranking; filters may include batch/academy and weekly/monthly/all-time. Daily tests contain 20–40 MCQs, 25-minute duration. Answer key remains hidden until final batch closes at 7:00 PM PKT. Historical tests and learning records are viewable 24/7. Absence/leave must not create missed typing/test/diary backlog.

Typing curriculum has 10 progressive rounds/lessons, 10 questions each, including MCQ, short and long typed responses as configured; admin JSON import. Completion criteria and certificate issuance must be explicitly configured and audited.

## 12. Reports
Each month is independently selectable and reproducible. Include expected/collected/remaining, expenses, net cash position, daily/weekly collection, student movement, attendance, academic performance, bilingual typing, diary completion, Students of the Week, Student of the Month, batch comparisons, badges/certificates and data gaps. WhatsApp action opens a prefilled message for admin review; admin manually sends.

## 13. Public website
Home, About, All-in-One Program, Free Public Typing Practice, Admissions & Contact. Use only genuine testimonials and consented student spotlights; sample data must be labelled demo. No invented street address.

## 14. Non-functional requirements
Responsive desktop/tablet/mobile; English LTR and Urdu true RTL; accessible contrast and keyboard operation; reduced-motion support; secure server-side authorization; audit trail; reliable uploads; clear empty/loading/error states; performance-conscious images; PWA install/update/offline states that never falsely claim private data or submissions are available offline.

## 15. Success criteria
- All 25 approved Stitch screen concepts represented in the application.
- Public typing and student Daily Typing remain separate; student portal has exactly one typing destination.
- All-In-One enrollment automatically includes the complete curriculum.
- All requested admission fields and single-use activation exist.
- Student profile exposes the complete authorized record.
- Admin dashboard and monthly report requirements are met.
- Batch Admin cannot access another batch; student cannot access another student.
- No private data appears on public pages.
- No false success states for uploads, tests, offline actions or payments.
