ALTER TABLE public.student_fee_accounts
  ADD COLUMN IF NOT EXISTS discount_note text,
  ADD COLUMN IF NOT EXISTS plan_type text
    CHECK (plan_type IS NULL OR plan_type IN ('6_month_monthly','2_part_split','3_part_split','custom')),
  ADD COLUMN IF NOT EXISTS reminders_active boolean NOT NULL DEFAULT false;
