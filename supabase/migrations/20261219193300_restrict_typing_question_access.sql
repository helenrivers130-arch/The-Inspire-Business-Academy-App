revoke all on public.typing_lessons, public.typing_questions from public, anon;
grant select, insert, update, delete on public.typing_lessons to authenticated;
grant select, insert, update, delete on public.typing_questions to authenticated;
create index if not exists typing_questions_lesson_order_idx on public.typing_questions(lesson_id, display_order);
