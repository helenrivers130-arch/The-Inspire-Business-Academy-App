create index if not exists student_admin_notes_created_by_idx
  on public.student_admin_notes (created_by);

create index if not exists student_award_badges_awarded_by_idx
  on public.student_award_badges (awarded_by);
