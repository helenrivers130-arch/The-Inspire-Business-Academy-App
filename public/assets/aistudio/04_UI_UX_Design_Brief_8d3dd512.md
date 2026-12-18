# The Inspire Business Academy — UI/UX Design Brief
**Version:** 2.0 | **Visual source:** `stitch_stitch_ui_visual_redesign.zip`

## 1. Approved source package audit
The supplied ZIP contains:
- 50 `code.html` files representing 25 screen concepts, each with Desktop and Mobile variants.
- `00_stitch_ui_prompts_3_3be28f.md`.
- `the_inspire_business_academy_design_system.md`.
- Per-screen image assets in screen folders.
The implementation must use the actual Stitch HTML/CSS structure and supplied images as the visual baseline. Do not replace it with a newly invented design system or generic dashboard.

## 2. Visual direction
“Modern Digital Academy”: warm, aspirational, image-led and polished. Public pages use editorial imagery and Soft Cream; student/admin workspaces use focused Mist/White surfaces and Midnight Navy/Indigo accents. Maintain one coherent brand across all experiences.

## 3. Design tokens
### Colors
| Token | Value |
|---|---|
| Midnight Navy | `#14213D` |
| Royal Indigo | `#3949AB` |
| Electric Blue | `#4F7CFF` |
| Inspire Teal | `#14B8A6` |
| Warm Amber | `#F4B544` |
| Soft Cream | `#FFF9F0` |
| Mist | `#F4F7FB` |
| White | `#FFFFFF` |
| Ink | `#172033` |
| Slate | `#64748B` |
| Border | `#E5EAF2` |
| Success | `#15803D` |
| Warning | `#D97706` |
| Danger | `#DC2626` |

### Typography
- Headings: Plus Jakarta Sans.
- Body/UI: Inter.
- Urdu: Noto Nastaliq Urdu, generous line height (32px baseline / 1.9+), true RTL.
- Use supplied design-system type scale and maintain readable mobile sizes.

### Layout
- Public max width 1280px.
- 8px spacing scale with 4px micro steps.
- Public section rhythm 64–96px desktop, 40–56px mobile.
- Cards 16–20px radius; hero containers 24–32px; controls 12px.
- Crisp 1px borders and subtle navy-tinted ambient shadows.
- Mobile touch targets at least 44px.

### Motion
150–280ms restrained transitions, subtle image scale on hover, surface entrance, state feedback. Respect `prefers-reduced-motion`; no distracting looping animation.

## 4. Imagery and icons
Use the exact image assets supplied inside the ZIP wherever they correspond to the design. Preserve image crop/aspect ratio and intended placement. Do not replace assets with unrelated stock photos. Use simple functional icons sparingly; do not turn the design into an icon-tile dashboard. Never use emoji as interface icons. Do not bake text into generated images.

## 5. Screen inventory and source folder mapping
| # | Screen concept | Desktop folder | Mobile folder |
|---:|---|---|---|
| 01 | Public Home | `01_public_home_desktop` | `01_public_home_mobile` |
| 02 | About Academy | `02_about_the_academy_desktop` | `02_about_the_academy_mobile` |
| 03 | All-in-One Program | `03_all_in_one_program_desktop` | `03_all_in_one_program_mobile` |
| 04 | Free Public Typing | `04_public_typing_practice_desktop` | `04_public_typing_practice_mobile` |
| 05 | Admissions & Contact | `05_admissions_contact_desktop` | `05_admissions_contact_mobile` |
| 06 | Student Login | `06_student_login_desktop` | `06_student_login_mobile` |
| 07 | Student Dashboard | `07_student_dashboard_desktop` | `07_student_dashboard_mobile` |
| 08 | Student Daily Typing | `08_student_daily_typing_desktop` | `08_student_daily_typing_mobile` |
| 09 | Student Daily Test | `09_student_daily_test_desktop` | `09_student_daily_test_mobile` |
| 10 | Student Daily Diary | `10_student_daily_diary_desktop` | `10_student_daily_diary_mobile` |
| 11 | Student Attendance & Schedule | `11_student_attendance_schedule_desktop` | `11_student_attendance_schedule_mobile` |
| 12 | Student Fees & Receipts | `12_student_fees_receipts_desktop` | `12_student_fees_receipts_mobile` |
| 13 | Student Learning Hub | `13_student_learning_hub_desktop` | `13_student_learning_hub_mobile` |
| 14 | Student Progress & Achievements | `14_student_progress_achievements_desktop` | `14_student_progress_achievements_mobile` |
| 15 | Student Profile & Portfolio | `15_student_profile_portfolio_desktop` | `15_student_profile_portfolio_mobile` |
| 16 | Admin Login | `16_admin_login_desktop` | `16_admin_login_mobile` |
| 17 | Admin Executive Dashboard | `17_admin_executive_dashboard_desktop` | `17_admin_executive_dashboard_mobile` |
| 18 | Student Directory & Profile | `18_student_directory_profile_desktop` | `18_student_directory_profile_mobile` |
| 19 | Add/Edit Student | `19_add_edit_student_desktop` | `19_add_edit_student_mobile` |
| 20 | Attendance Management | `20_attendance_management_desktop` | `20_attendance_management_mobile` |
| 21 | Admin Fees | `21_admin_fees_desktop` | `21_admin_fees_mobile` |
| 22 | Admin Expenses | `22_admin_expenses_desktop` | `22_admin_expenses_mobile` |
| 23 | Monthly Reports | `23_admin_monthly_reports_desktop` | `23_admin_monthly_reports_mobile` |
| 24 | Learning Operations | `24_admin_learning_operations_desktop` | `24_admin_learning_operations_mobile` |
| 25 | Team & Settings | `25_admin_team_settings_desktop` | `25_admin_team_settings_mobile` |

## 6. Route-to-screen mapping
- `/` → 01
- `/about` → 02
- `/programs/all-in-one` → 03
- `/typing` → 04
- `/admissions` → 05
- `/student/login` → 06
- `/student/dashboard` → 07
- `/student/daily-typing` → 08
- `/student/daily-test` → 09
- `/student/daily-diary` → 10
- `/student/attendance` → 11
- `/student/fees` → 12
- `/student/learning` → 13
- `/student/progress` → 14
- `/student/profile` → 15
- `/admin/login` → 16
- `/admin/dashboard` → 17
- `/admin/students` and `/admin/students/:id` → 18
- `/admin/students/new` → 19
- `/admin/attendance` → 20
- `/admin/fees` → 21
- `/admin/expenses` → 22
- `/admin/reports` → 23
- `/admin/learning-operations` → 24
- `/admin/settings` → 25

## 7. Stitch-to-code fidelity requirements
1. Extract the ZIP without renaming or flattening folders.
2. Port each `code.html` into React components while preserving layout, CSS, typography, colors, spacing, responsive breakpoints, imagery and interactions.
3. Copy supplied image assets into stable app asset paths; update references only as required by the build system, without changing the images.
4. Create shared components only after identifying genuinely repeated patterns; shared components must visually match source markup.
5. Do not substitute generic icon libraries or fresh stock imagery for supplied image-led layouts.
6. Keep Desktop and Mobile as responsive variants of the same route; do not build separate duplicate business pages.
7. Implement interactions and real data bindings without changing approved visual hierarchy.
8. If an element is not functional in static Stitch HTML, wire it to the specified app flow while retaining its appearance.
9. Record any unavoidable deviation in a design deviation log and obtain approval for major changes.
10. Run screenshot comparisons at representative desktop/mobile widths.

## 8. Screen-specific functional fidelity
- Public typing page is separate from authenticated student Daily Typing.
- Student dashboard exposes one Daily Typing action.
- Student Daily Typing owns all typing lesson/history/analytics tabs.
- Admin Dashboard keeps Expected, Collected, Remaining separate and Expenses distinct.
- Student Directory opens complete profile.
- Add Student form contains every required field and All-in-One automatic inclusion.
- Reports month archive opens a complete historical month report.
- Urdu layout must be real RTL, not merely right-aligned LTR.

## 9. Content and demo-data rules
All sample student names, balances, scores, portraits, rankings and testimonials in the Stitch design are demo placeholders. Do not seed them into production as real people or financial records. Use neutral empty states until real data is entered. Public spotlights require explicit consent.

## 10. Design acceptance checklist
- All 25 concepts and 50 HTML variants accounted for.
- Correct brand palette and typography.
- Supplied image assets preserved.
- Public, student and admin visual systems consistent.
- Responsive layouts match intended Desktop/Mobile variants.
- Exactly one student Daily Typing route.
- All-In-One enrollment UI is single-select and auto-includes modules.
- Required admin fields and dashboard/report elements present.
- Accessible contrast, keyboard focus, reduced motion and touch sizes.
- No private information leaks into public UI.
