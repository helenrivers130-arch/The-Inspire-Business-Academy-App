ALTER TABLE public.daily_test_questions
  ADD COLUMN IF NOT EXISTS module_code text;
