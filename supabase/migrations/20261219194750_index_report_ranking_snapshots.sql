create index if not exists ranking_snapshots_student_idx on public.ranking_snapshots(student_id, calculated_at desc);
create index if not exists ranking_snapshots_batch_idx on public.ranking_snapshots(batch_id, period_type, period_start desc) where batch_id is not null;
create index if not exists report_snapshots_batch_idx on public.report_snapshots(batch_id, generated_at desc) where batch_id is not null;
create index if not exists report_snapshots_generated_by_idx on public.report_snapshots(generated_by) where generated_by is not null;
create index if not exists report_snapshots_period_idx on public.report_snapshots(period_month, generated_at desc);
