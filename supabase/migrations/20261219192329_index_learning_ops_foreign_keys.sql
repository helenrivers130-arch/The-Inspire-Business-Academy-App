create index if not exists academy_settings_updated_by_idx on public.academy_settings(updated_by) where updated_by is not null;
create index if not exists lecture_archive_created_by_idx on public.lecture_archive(created_by) where created_by is not null;
create index if not exists syllabus_nodes_updated_by_idx on public.syllabus_nodes(updated_by) where updated_by is not null;
create index if not exists syllabus_batch_progress_node_idx on public.syllabus_batch_progress(node_id);
create index if not exists syllabus_batch_progress_updated_by_idx on public.syllabus_batch_progress(updated_by) where updated_by is not null;
create index if not exists syllabus_student_signoffs_node_idx on public.syllabus_student_signoffs(node_id);
create index if not exists syllabus_student_signoffs_signed_by_idx on public.syllabus_student_signoffs(signed_by);
create index if not exists hall_of_fame_archived_by_idx on public.hall_of_fame(archived_by) where archived_by is not null;
