ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'General'
    CHECK (category IN ('General','Holidays','Schedule','Tests/Events')),
  ADD COLUMN IF NOT EXISTS pinned boolean NOT NULL DEFAULT false;
