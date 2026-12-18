# The Inspire Business Academy — Backend Schema & Data Security
**Version:** 2.0 | **Database:** Supabase PostgreSQL | **Media:** Cloudflare R2

## 1. Schema conventions
- UUID primary keys (`gen_random_uuid()`), `created_at`/`updated_at` timestamptz, UTC storage and Asia/Karachi presentation.
- Use foreign keys, check constraints, unique constraints and indexes for all relationship/filter columns.
- Financial amounts use `numeric(12,2)` in PKR, never floating point.
- Store event timestamps in UTC; derive academy dates using `Asia/Karachi`.
- Soft deactivate business accounts where history must remain. Do not hard-delete financial/audit records.
- Tables below are logical canonical targets; reconcile against the live database before applying migrations. Never assume existing names/columns or mutate production without reviewed migration and backup.

## 2. Identity and access
### `profiles`
`id uuid PK references auth.users(id)`, `display_name`, `email`, `phone`, `avatar_object_id nullable`, `preferred_language` (`en|ur`), `is_active`, timestamps.

### `user_roles`
`id`, `user_id FK profiles`, `role` (`super_admin|batch_admin|student`), `created_by`, `created_at`. Unique appropriate user-role pair. Role changes Super Admin only and audited.

### `batch_admin_assignments`
`id`, `admin_user_id FK profiles`, `batch_id FK batches`, `assigned_by`, `created_at`, `revoked_at`. Enforce one active batch per Batch Admin and prevent self-assignment.

### `students`
`id`, `user_id unique FK profiles nullable until provisioned`, `student_code unique`, `full_name`, `father_name`, `date_of_birth`, `cnic`, `phone`, `guardian_phone`, `address`, `gender`, `qualification`, `profile_photo_object_id`, `batch_id FK batches`, `admission_date`, `status` (`active|left|inactive`), `left_at`, `left_reason`, timestamps. Sensitive fields never public.

### `activation_tokens`
`id`, `user_id`, `token_hash unique`, `purpose` (`initial_activation|password_reset`), `expires_at`, `consumed_at`, `revoked_at`, `created_by`, `created_at`. Store hash only; consume atomically; single use.

## 3. Academy catalog and schedule
### `batches`
`id`, `batch_number` unique check 1–4, `group_type` (`girls|boys`), `start_time`, `end_time`, `is_active`, timestamps. Seed the four approved batch times.

### `courses`
`id`, `code unique`, `name`, `description`, `is_flagship`, `is_active`, `display_order`.

### `course_modules`
`id`, `course_id FK courses`, `name`, `description`, `display_order`, `is_active`. MS Office parent/module structure must preserve Word, Excel, PowerPoint submodules.

### `programs`
`id`, `code unique` (e.g. `ALL_IN_ONE`), `name`, `description`, `is_active`.

### `program_modules`
`program_id FK programs`, `module_id FK course_modules`, composite PK. All-In-One includes all ten subject groups and MS Office submodules.

### `student_enrollments`
`id`, `student_id FK students`, `program_id FK programs`, `status`, `start_date`, `end_date`, `duration_months`, `total_fee`, `admission_fee`, `fee_includes_admission boolean`, `created_by`, timestamps. Prevent ambiguous duplicate active enrollment unless explicitly supported.

### `holidays`
`id`, `holiday_date unique`, `title`, `description`, `created_by`.

### `class_schedule`
`id`, `batch_id FK batches`, `weekday`, `activity_code`, `label`, `start_time`, `end_time`, `display_order`, `is_active`. Store the approved class blocks and Batch 4 revision/Maghrib label.

## 4. Attendance
### `attendance`
`id`, `student_id`, `batch_id`, `attendance_date`, `status` (`present|absent|leave|holiday`), `check_in_at`, `check_out_at`, `late_minutes`, `marked_by`, `reason`, timestamps. Unique `(student_id, attendance_date)`. Late calculation server-side. Historical edits require reason and audit event.

## 5. Typing
### `typing_lessons`
`id`, `lesson_number` (1–10), `language` (`en|ur`), `title`, `content`, `target_wpm`, `is_published`, `display_order`.

### `typing_questions`
`id`, `lesson_id`, `question_type` (`mcq|short|long|passage`), `prompt`, `options jsonb nullable`, `answer_key jsonb nullable`, `max_score`, `display_order`. Answer keys restricted to server/admin.

### `typing_sessions`
`id`, `student_id`, `batch_id`, `lesson_id`, `language`, `session_date`, `started_at`, `ended_at`, `active_seconds`, `status`, `server_wpm`, `accuracy_percent`, `error_count`, `score`, `created_at`. No client-authored authoritative score/time. Enforce schedule and overlap rules in server transaction.

### `typing_heartbeats`
`id`, `session_id`, `received_at`, `client_sequence`, `accepted_active_seconds`, `integrity_flags`. Restrict direct student writes; API only.

Public typing sessions, if persisted for abuse/analytics, must be anonymous and segregated from student records with short retention; never feed rankings/certificates.

## 6. Daily tests
### `daily_tests`
`id`, `test_date`, `batch_id`, `title`, `duration_seconds` default 1500, `question_count`, `status`, `scheduled_start`, `scheduled_end`, `answer_key_release_at`, `created_by`, timestamps.

### `daily_test_questions`
`id`, `test_id`, `prompt`, `options jsonb`, `correct_option_key`, `points`, `display_order`. Correct answer never exposed to student until release policy permits.

### `daily_test_attempts`
`id`, `test_id`, `student_id`, `started_at`, `submitted_at`, `server_score`, `status`, `integrity_flags`, timestamps. Unique active/finished attempt policy enforced.

### `daily_test_answers`
`id`, `attempt_id`, `question_id`, `selected_option_key`, `answered_at`. Unique `(attempt_id, question_id)`.

## 7. Diary, resources and announcements
### `diary_entries`
`id`, `student_id`, `batch_id`, `entry_date`, `topic`, `summary`, `image_object_id`, `status`, `reviewed_by`, `reviewed_at`, `feedback`, timestamps. Unique student/date unless multiple entries are explicitly approved.

### `resources`
`id`, `title`, `description`, `module_id`, `resource_type`, `object_id nullable`, `external_url nullable`, `visibility`, `batch_id nullable`, `published_at`, `created_by`, timestamps. Validate URLs and file types.

### `announcements`
`id`, `title`, `body`, `scope` (`academy|batch`), `batch_id nullable`, `status`, `publish_at`, `created_by`, timestamps.

## 8. Fees and expenses
### `student_fee_accounts`
`id`, `student_id unique`, `total_fee`, `admission_fee`, `fee_includes_admission`, `duration_months`, `installment_amount`, `discount_total`, `adjustment_total`, `created_at`, `updated_at`.

### `fee_installments`
`id`, `fee_account_id`, `installment_number`, `due_date`, `amount_due`, `status`, timestamps. Keep schedule separate from actual receipts.

### `fee_payments`
`id`, `fee_account_id`, `student_id`, `amount`, `paid_at`, `payment_method`, `reference`, `receipt_number unique`, `recorded_by`, `notes`, `reversed_at`, `reversal_reason`, `created_at`. Payment corrections use reversal/adjustment entries, not destructive edits.

### `expenses`
`id`, `title`, `category_id`, `amount`, `expense_date`, `payment_method`, `vendor`, `description`, `receipt_object_id`, `recorded_by`, `updated_by`, timestamps, `voided_at`, `void_reason`.

### `expense_categories`
`id`, `name`, `is_active`, `display_order`.

Expected fees must be defined consistently (scheduled due amounts in selected period); collected = non-reversed payments received in period; remaining = outstanding student liability as-of report date. Do not conflate period expected with lifetime remaining.

## 9. Portfolio, recognition and consent
### `portfolio_projects`
`id`, `student_id`, `title`, `description`, `skills`, `image_object_id`, `external_video_url`, `repo_url`, `live_url`, `visibility` (`private|public`), `created_at`, `updated_at`.

### `showcase_consents`
`id`, `student_id`, `consent_type`, `granted_at`, `revoked_at`, `recorded_by`, `evidence_note`.

### `ranking_snapshots`
`id`, `period_type`, `period_start`, `period_end`, `scope_type`, `batch_id nullable`, `student_id`, `typing_score`, `test_score`, `diary_score`, `attendance_score`, `punctuality_score`, `overall_score`, `rank`, `calculated_at`. Preserve one agreed weighting version per snapshot.

### `badges`
`id`, `code unique`, `name`, `description`, `criteria jsonb`, `is_active`.

### `student_badges`
`student_id`, `badge_id`, `awarded_at`, `period_start`, `period_end`, `awarded_by`, composite uniqueness.

### `certificates`
`id`, `student_id`, `credential_title`, `certificate_number unique`, `issued_at`, `status`, `verification_token_hash unique`, `issued_by`, `revoked_at`. Public verification exposes only validity, student name, credential title and issue date.

## 10. Audit and settings
### `audit_log`
`id`, `actor_user_id`, `action`, `entity_type`, `entity_id`, `before_data jsonb`, `after_data jsonb`, `reason`, `ip_hash`, `user_agent_summary`, `created_at`. Append-only; no update/delete for normal roles. Minimize sensitive values in snapshots.

### `academy_settings`
`key PK`, `value jsonb`, `updated_by`, `updated_at`. Restrict keys and validate values; secrets never stored here.

### `report_snapshots`
`id`, `period_month`, `generated_at`, `generated_by`, `scope_type`, `batch_id nullable`, `payload jsonb`, `schema_version`. Snapshots are reproducible and include data-as-of timestamp.

## 11. RLS policy matrix
| Data | Public | Student | Batch Admin | Super Admin |
|---|---|---|---|---|
| Published public pages/program | Read | Read | Read | Manage |
| Own student profile | No | Own limited fields | Assigned batch | All |
| Other student private data | No | No | Assigned batch only | All |
| Attendance | No | Own read | Assigned batch manage | All |
| Typing sessions/results | No | Own read | Assigned batch manage/read | All |
| Daily tests/attempts | Published test only | Own attempts | Assigned batch manage | All |
| Fees/payments | No | Own read | Assigned batch manage | All |
| Expenses | No | No | Only if explicitly granted | All |
| Resources | Published only | Published scope | Assigned batch manage | All |
| Audit log | No | No | Own permitted events only if needed | All |
| Showcase | Consent-safe fields only | Own | Assigned scope | All |

RLS must use trusted role/assignment lookup, not client-editable metadata. Test policies using real JWT identities for all roles. Deny by default.

## 12. R2 object model
Buckets:
- `inspire-academy-private`: student documents, diary images, private portfolio, receipts and sensitive uploads.
- `inspire-academy-public`: approved public brand assets and consented showcase media only.
Object metadata table `media_objects`: `id`, `bucket`, `object_key`, `owner_student_id nullable`, `mime_type`, `byte_size`, `checksum`, `visibility`, `uploaded_by`, `created_at`, `deleted_at`.
Diary image max 1.5MB; portfolio image max 5MB; approx. 250MB/student quota configurable. Worker validates token, role, scope, signature, size and MIME; random key; re-encode image/strip EXIF; private access via authorization or short-lived signed URL.

## 13. Indexes and constraints
Index all FK columns and frequent filters: students `(batch_id,status,admission_date)`, attendance `(student_id,attendance_date)` and `(batch_id,attendance_date)`, payments `(paid_at,student_id)`, expenses `(expense_date,category_id)`, tests `(test_date,batch_id)`, typing `(student_id,session_date,language)`, resources `(visibility,published_at,batch_id)`, audit `(created_at,actor_user_id)`. Unique student/date attendance, unique receipt/certificate codes, unique active activation token hash, and validated positive monetary/duration values.

## 14. Migration and data safety
Before schema work: introspect actual production schema, compare this target, identify existing data and applied migration versions, create verified backup, prepare additive migration and rollback plan. Never reset/drop production to match this document. Do not edit already-applied migrations. Resolve duplicate migration filename prefixes before using CLI; preserve migration history and registry integrity.
