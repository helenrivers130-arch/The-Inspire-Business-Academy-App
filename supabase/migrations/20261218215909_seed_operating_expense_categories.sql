INSERT INTO public.expense_categories (name, display_order)
SELECT seed.name, seed.display_order
FROM (VALUES
  ('Lab Utilities', 10),
  ('Equipment & Maintenance', 20),
  ('Instructor & Staff', 30),
  ('Rent & Facility', 40),
  ('Stationery & Print', 50),
  ('Other', 60)
) AS seed(name, display_order)
WHERE NOT EXISTS (
  SELECT 1 FROM public.expense_categories existing WHERE existing.name = seed.name
);
