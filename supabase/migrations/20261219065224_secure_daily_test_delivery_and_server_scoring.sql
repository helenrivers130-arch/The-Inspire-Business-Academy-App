-- Secure daily test delivery and scoring.
-- Existing daily test operational tables were verified empty before replacing the old uniqueness rule.
ALTER TABLE public.daily_tests
  ADD COLUMN IF NOT EXISTS target_all_batches boolean NOT NULL DEFAULT false;

ALTER TABLE public.daily_tests
  DROP CONSTRAINT IF EXISTS daily_tests_test_date_batch_id_key;

CREATE UNIQUE INDEX IF NOT EXISTS daily_tests_batch_date_unique
  ON public.daily_tests (test_date, batch_id)
  WHERE target_all_batches = false;

CREATE UNIQUE INDEX IF NOT EXISTS daily_tests_all_batches_date_unique
  ON public.daily_tests (test_date)
  WHERE target_all_batches = true;

DROP POLICY IF EXISTS daily_tests_scoped_read ON public.daily_tests;
CREATE POLICY daily_tests_scoped_read
  ON public.daily_tests
  FOR SELECT TO authenticated
  USING (
    (
      status IN ('published', 'closed')
      AND (
        target_all_batches
        OR EXISTS (
          SELECT 1 FROM public.students s
          WHERE s.id = private.current_student_id()
            AND s.batch_id = daily_tests.batch_id
        )
      )
    )
    OR private.has_role('super_admin')
    OR (private.has_role('batch_admin') AND batch_id = private.assigned_batch_id())
  );

CREATE OR REPLACE FUNCTION private.guard_daily_test_scope()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public, private
AS $$
BEGIN
  IF NEW.target_all_batches AND NOT private.has_role('super_admin') THEN
    RAISE EXCEPTION 'Only the Super Admin can publish an all-batches test.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS daily_tests_scope_guard ON public.daily_tests;
CREATE TRIGGER daily_tests_scope_guard
  BEFORE INSERT OR UPDATE OF target_all_batches, batch_id ON public.daily_tests
  FOR EACH ROW EXECUTE FUNCTION private.guard_daily_test_scope();

CREATE OR REPLACE FUNCTION public.get_student_daily_tests()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, private, extensions
AS $$
DECLARE
  v_student_id uuid;
  v_batch_id uuid;
  v_result jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT private.has_role('student') THEN
    RAISE EXCEPTION 'Student sign-in required.' USING ERRCODE = '42501';
  END IF;
  v_student_id := private.current_student_id();
  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'Student profile not found.' USING ERRCODE = '42501';
  END IF;
  SELECT s.batch_id INTO v_batch_id FROM public.students s WHERE s.id = v_student_id;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', t.id,
        'date', t.test_date,
        'batchNumber', b.batch_number,
        'batchId', t.batch_id,
        'targetAllBatches', t.target_all_batches,
        'title', t.title,
        'durationSeconds', t.duration_seconds,
        'status', t.status,
        'answerKeyReleased', (now() >= t.answer_key_release_at),
        'questions', COALESCE((
          SELECT jsonb_agg(
            jsonb_build_object(
              'id', q.id,
              'prompt', q.prompt,
              'options', q.options,
              'correctKey', CASE WHEN now() >= t.answer_key_release_at THEN q.correct_option_key ELSE NULL END,
              'moduleCode', NULL,
              'points', q.points
            ) ORDER BY q.display_order
          )
          FROM public.daily_test_questions q WHERE q.test_id = t.id
        ), '[]'::jsonb),
        'attempt', (
          SELECT jsonb_build_object(
            'id', a.id,
            'status', a.status,
            'submittedAt', a.submitted_at,
            'scorePercent', a.server_score,
            'answers', COALESCE((
              SELECT jsonb_object_agg(da.question_id::text, da.selected_option_key)
              FROM public.daily_test_answers da WHERE da.attempt_id = a.id
            ), '{}'::jsonb),
            'integrityFlags', a.integrity_flags
          )
          FROM public.daily_test_attempts a
          WHERE a.test_id = t.id AND a.student_id = v_student_id
          LIMIT 1
        )
      ) ORDER BY t.test_date DESC, t.created_at DESC
    ), '[]'::jsonb
  ) INTO v_result
  FROM public.daily_tests t
  JOIN public.batches b ON b.id = t.batch_id
  WHERE t.status IN ('published', 'closed')
    AND (t.batch_id = v_batch_id OR t.target_all_batches);
  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_student_daily_test(
  p_test_id uuid,
  p_answers jsonb,
  p_integrity jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, private, extensions
AS $$
DECLARE
  v_student_id uuid;
  v_batch_id uuid;
  v_test public.daily_tests%ROWTYPE;
  v_question_count integer;
  v_total_points numeric(12,2);
  v_earned_points numeric(12,2);
  v_score numeric(6,2);
  v_attempt_id uuid;
  v_now timestamptz := now();
  v_entry record;
  v_question public.daily_test_questions%ROWTYPE;
  v_tab_switches integer := 0;
  v_offline_seconds integer := 0;
  v_offline_drops integer := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT private.has_role('student') THEN
    RAISE EXCEPTION 'Student sign-in required.' USING ERRCODE = '42501';
  END IF;
  v_student_id := private.current_student_id();
  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'Student profile not found.' USING ERRCODE = '42501';
  END IF;
  IF p_answers IS NULL OR jsonb_typeof(p_answers) <> 'object' THEN
    RAISE EXCEPTION 'Answers must be a JSON object.' USING ERRCODE = '22023';
  END IF;
  SELECT s.batch_id INTO v_batch_id FROM public.students s WHERE s.id = v_student_id;

  SELECT * INTO v_test
  FROM public.daily_tests t
  WHERE t.id = p_test_id AND t.status = 'published'
    AND (t.batch_id = v_batch_id OR t.target_all_batches)
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This test is not available for your batch.' USING ERRCODE = '42501';
  END IF;
  IF v_now < v_test.scheduled_start OR v_now > v_test.scheduled_end THEN
    RAISE EXCEPTION 'Test submission window is closed.' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.daily_test_attempts a
    WHERE a.test_id = p_test_id AND a.student_id = v_student_id
  ) THEN
    RAISE EXCEPTION 'You have already submitted this test.' USING ERRCODE = '23505';
  END IF;

  SELECT count(*), COALESCE(sum(q.points), 0)
  INTO v_question_count, v_total_points
  FROM public.daily_test_questions q WHERE q.test_id = p_test_id;
  IF v_question_count < 20 OR v_question_count > 40
     OR v_question_count <> v_test.question_count OR v_total_points <= 0 THEN
    RAISE EXCEPTION 'Test question set is incomplete.' USING ERRCODE = '22023';
  END IF;
  IF jsonb_object_length(p_answers) > v_question_count THEN
    RAISE EXCEPTION 'Too many answers were submitted.' USING ERRCODE = '22023';
  END IF;

  v_earned_points := 0;
  FOR v_entry IN SELECT key, value #>> '{}' AS selected_key FROM jsonb_each(p_answers)
  LOOP
    BEGIN
      PERFORM v_entry.key::uuid;
    EXCEPTION WHEN invalid_text_representation THEN
      RAISE EXCEPTION 'Invalid question identifier.' USING ERRCODE = '22023';
    END;
    SELECT * INTO v_question
    FROM public.daily_test_questions q
    WHERE q.id = v_entry.key::uuid AND q.test_id = p_test_id;
    IF NOT FOUND OR upper(v_entry.selected_key) NOT IN ('A', 'B', 'C', 'D') THEN
      RAISE EXCEPTION 'An answer does not belong to this test.' USING ERRCODE = '22023';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements(v_question.options) opt
      WHERE upper(opt->>'key') = upper(v_entry.selected_key)
    ) THEN
      RAISE EXCEPTION 'Selected option is invalid.' USING ERRCODE = '22023';
    END IF;
    IF upper(v_entry.selected_key) = v_question.correct_option_key THEN
      v_earned_points := v_earned_points + v_question.points;
    END IF;
  END LOOP;

  v_score := round((v_earned_points / v_total_points) * 100, 2);
  v_tab_switches := CASE WHEN COALESCE(p_integrity->>'tabSwitchCount', '') ~ '^\d{1,5}$'
    THEN LEAST((p_integrity->>'tabSwitchCount')::integer, 10000) ELSE 0 END;
  v_offline_seconds := CASE WHEN COALESCE(p_integrity->>'offlineSeconds', '') ~ '^\d{1,7}$'
    THEN LEAST((p_integrity->>'offlineSeconds')::integer, 86400) ELSE 0 END;
  v_offline_drops := CASE WHEN COALESCE(p_integrity->>'offlineDropCount', '') ~ '^\d{1,5}$'
    THEN LEAST((p_integrity->>'offlineDropCount')::integer, 10000) ELSE 0 END;

  INSERT INTO public.daily_test_attempts (
    test_id, student_id, started_at, submitted_at, server_score, status, integrity_flags
  ) VALUES (
    p_test_id, v_student_id, v_now, v_now, v_score, 'submitted',
    jsonb_build_object(
      'tabSwitchCount', v_tab_switches,
      'offlineSeconds', v_offline_seconds,
      'offlineDropCount', v_offline_drops,
      'telemetrySource', 'client_unverified'
    )
  ) RETURNING id INTO v_attempt_id;

  FOR v_entry IN SELECT key, value #>> '{}' AS selected_key FROM jsonb_each(p_answers)
  LOOP
    INSERT INTO public.daily_test_answers (attempt_id, question_id, selected_option_key)
    VALUES (v_attempt_id, v_entry.key::uuid, upper(v_entry.selected_key));
  END LOOP;

  RETURN jsonb_build_object(
    'id', v_attempt_id, 'testId', p_test_id, 'studentId', v_student_id,
    'answers', p_answers, 'submittedAt', v_now, 'scorePercent', v_score,
    'status', 'submitted',
    'integrityFlagged', (v_tab_switches > 3 OR v_offline_seconds > 30 OR v_offline_drops > 0),
    'tabSwitchCount', v_tab_switches,
    'offlineSeconds', v_offline_seconds,
    'offlineDropCount', v_offline_drops
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_student_daily_tests() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.submit_student_daily_test(uuid, jsonb, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_student_daily_tests() TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_student_daily_test(uuid, jsonb, jsonb) TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.daily_test_attempts FROM anon, authenticated, public;
REVOKE INSERT, UPDATE, DELETE ON public.daily_test_answers FROM anon, authenticated, public;
GRANT SELECT ON public.daily_test_attempts, public.daily_test_answers TO authenticated;
