CREATE OR REPLACE FUNCTION private.guard_daily_test_scope()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public, private
AS $$
DECLARE
  v_question_count integer;
BEGIN
  IF NEW.target_all_batches AND NOT private.has_role('super_admin') THEN
    RAISE EXCEPTION 'Only the Super Admin can publish an all-batches test.' USING ERRCODE = '42501';
  END IF;

  IF NEW.status = 'published' THEN
    SELECT count(*) INTO v_question_count
    FROM public.daily_test_questions q
    WHERE q.test_id = NEW.id;
    IF v_question_count < 20 OR v_question_count > 40 OR v_question_count <> NEW.question_count THEN
      RAISE EXCEPTION 'A test must have its complete 20–40 question set before publishing.' USING ERRCODE = '22023';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS daily_tests_scope_guard ON public.daily_tests;
CREATE TRIGGER daily_tests_scope_guard
  BEFORE INSERT OR UPDATE OF target_all_batches, batch_id, status
  ON public.daily_tests
  FOR EACH ROW EXECUTE FUNCTION private.guard_daily_test_scope();
