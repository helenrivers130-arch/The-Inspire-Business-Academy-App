CREATE OR REPLACE FUNCTION private.validate_daily_test_answers(
  p_test_id uuid,
  p_answers jsonb
)
RETURNS numeric
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public, private
AS $$
DECLARE
  v_entry record;
  v_question public.daily_test_questions%ROWTYPE;
  v_question_count integer;
  v_total_points numeric(12,2);
  v_earned_points numeric(12,2) := 0;
BEGIN
  IF p_answers IS NULL OR jsonb_typeof(p_answers) <> 'object' THEN
    RAISE EXCEPTION 'Answers must be a JSON object.' USING ERRCODE = '22023';
  END IF;
  SELECT count(*), COALESCE(sum(q.points), 0)
  INTO v_question_count, v_total_points
  FROM public.daily_test_questions q WHERE q.test_id = p_test_id;
  IF v_question_count < 20 OR v_question_count > 40 OR v_total_points <= 0 THEN
    RAISE EXCEPTION 'Test question set is incomplete.' USING ERRCODE = '22023';
  END IF;
  IF jsonb_object_length(p_answers) > v_question_count THEN
    RAISE EXCEPTION 'Too many answers were submitted.' USING ERRCODE = '22023';
  END IF;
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
  RETURN v_earned_points;
END;
$$;

CREATE OR REPLACE FUNCTION public.start_student_daily_test(p_test_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, private, extensions
AS $$
DECLARE
  v_student_id uuid;
  v_batch_id uuid;
  v_test public.daily_tests%ROWTYPE;
  v_attempt public.daily_test_attempts%ROWTYPE;
  v_seconds_remaining integer;
BEGIN
  IF auth.uid() IS NULL OR NOT private.has_role('student') THEN
    RAISE EXCEPTION 'Student sign-in required.' USING ERRCODE = '42501';
  END IF;
  v_student_id := private.current_student_id();
  IF v_student_id IS NULL THEN RAISE EXCEPTION 'Student profile not found.' USING ERRCODE = '42501'; END IF;
  SELECT s.batch_id INTO v_batch_id FROM public.students s WHERE s.id = v_student_id;
  SELECT * INTO v_test FROM public.daily_tests t
  WHERE t.id = p_test_id AND t.status = 'published'
    AND (t.batch_id = v_batch_id OR t.target_all_batches)
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'This test is not available for your batch.' USING ERRCODE = '42501'; END IF;
  IF now() < v_test.scheduled_start OR now() > v_test.scheduled_end THEN
    RAISE EXCEPTION 'Test is outside its scheduled window.' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.daily_test_attempts (test_id, student_id, started_at, status, integrity_flags)
  VALUES (p_test_id, v_student_id, now(), 'in_progress', '{}'::jsonb)
  ON CONFLICT (test_id, student_id) DO NOTHING;
  SELECT * INTO v_attempt FROM public.daily_test_attempts a
  WHERE a.test_id = p_test_id AND a.student_id = v_student_id FOR UPDATE;

  IF v_attempt.status = 'in_progress'
     AND (now() > v_attempt.started_at + make_interval(secs => v_test.duration_seconds)
       OR now() > v_test.scheduled_end) THEN
    UPDATE public.daily_test_attempts
    SET status = 'expired', submitted_at = now(), updated_at = now()
    WHERE id = v_attempt.id RETURNING * INTO v_attempt;
  END IF;

  v_seconds_remaining := CASE WHEN v_attempt.status = 'in_progress'
    THEN GREATEST(0, v_test.duration_seconds - floor(extract(epoch FROM (now() - v_attempt.started_at)))::integer)
    ELSE 0 END;
  RETURN jsonb_build_object(
    'id', v_attempt.id, 'testId', v_attempt.test_id, 'studentId', v_attempt.student_id,
    'status', v_attempt.status, 'startedAt', v_attempt.started_at,
    'submittedAt', v_attempt.submitted_at, 'scorePercent', v_attempt.server_score,
    'answers', COALESCE((
      SELECT jsonb_object_agg(da.question_id::text, da.selected_option_key)
      FROM public.daily_test_answers da WHERE da.attempt_id = v_attempt.id
    ), '{}'::jsonb),
    'secondsRemaining', v_seconds_remaining
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.save_student_daily_test_answers(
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
  v_test public.daily_tests%ROWTYPE;
  v_attempt public.daily_test_attempts%ROWTYPE;
  v_entry record;
  v_tab_switches integer := 0;
  v_offline_seconds integer := 0;
  v_offline_drops integer := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT private.has_role('student') THEN
    RAISE EXCEPTION 'Student sign-in required.' USING ERRCODE = '42501';
  END IF;
  v_student_id := private.current_student_id();
  SELECT * INTO v_attempt FROM public.daily_test_attempts a
  WHERE a.test_id = p_test_id AND a.student_id = v_student_id FOR UPDATE;
  IF NOT FOUND OR v_attempt.status <> 'in_progress' THEN
    RAISE EXCEPTION 'No active test attempt was found.' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO v_test FROM public.daily_tests t WHERE t.id = p_test_id;
  IF now() > v_attempt.started_at + make_interval(secs => v_test.duration_seconds)
     OR now() > v_test.scheduled_end THEN
    UPDATE public.daily_test_attempts
    SET status = 'expired', submitted_at = now(), updated_at = now()
    WHERE id = v_attempt.id;
    RETURN jsonb_build_object('saved', false, 'expired', true, 'status', 'expired');
  END IF;
  PERFORM private.validate_daily_test_answers(p_test_id, p_answers);
  FOR v_entry IN SELECT key, value #>> '{}' AS selected_key FROM jsonb_each(p_answers)
  LOOP
    INSERT INTO public.daily_test_answers (attempt_id, question_id, selected_option_key)
    VALUES (v_attempt.id, v_entry.key::uuid, upper(v_entry.selected_key))
    ON CONFLICT (attempt_id, question_id)
    DO UPDATE SET selected_option_key = EXCLUDED.selected_option_key, answered_at = now();
  END LOOP;
  v_tab_switches := CASE WHEN COALESCE(p_integrity->>'tabSwitchCount', '') ~ '^\d{1,5}$'
    THEN LEAST((p_integrity->>'tabSwitchCount')::integer, 10000) ELSE 0 END;
  v_offline_seconds := CASE WHEN COALESCE(p_integrity->>'offlineSeconds', '') ~ '^\d{1,7}$'
    THEN LEAST((p_integrity->>'offlineSeconds')::integer, 86400) ELSE 0 END;
  v_offline_drops := CASE WHEN COALESCE(p_integrity->>'offlineDropCount', '') ~ '^\d{1,5}$'
    THEN LEAST((p_integrity->>'offlineDropCount')::integer, 10000) ELSE 0 END;
  UPDATE public.daily_test_attempts
  SET integrity_flags = jsonb_build_object(
        'tabSwitchCount', v_tab_switches, 'offlineSeconds', v_offline_seconds,
        'offlineDropCount', v_offline_drops, 'telemetrySource', 'client_unverified'
      ), updated_at = now()
  WHERE id = v_attempt.id;
  RETURN jsonb_build_object('saved', true, 'expired', false, 'status', 'in_progress');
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
  v_test public.daily_tests%ROWTYPE;
  v_attempt public.daily_test_attempts%ROWTYPE;
  v_earned_points numeric(12,2);
  v_total_points numeric(12,2);
  v_score numeric(6,2);
  v_entry record;
  v_tab_switches integer := 0;
  v_offline_seconds integer := 0;
  v_offline_drops integer := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT private.has_role('student') THEN
    RAISE EXCEPTION 'Student sign-in required.' USING ERRCODE = '42501';
  END IF;
  v_student_id := private.current_student_id();
  SELECT * INTO v_attempt FROM public.daily_test_attempts a
  WHERE a.test_id = p_test_id AND a.student_id = v_student_id FOR UPDATE;
  IF NOT FOUND OR v_attempt.status <> 'in_progress' THEN
    RAISE EXCEPTION 'No active test attempt was found.' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO v_test FROM public.daily_tests t WHERE t.id = p_test_id;
  IF now() > v_attempt.started_at + make_interval(secs => v_test.duration_seconds)
     OR now() > v_test.scheduled_end THEN
    UPDATE public.daily_test_attempts
    SET status = 'expired', submitted_at = now(), updated_at = now()
    WHERE id = v_attempt.id;
    RETURN jsonb_build_object('id', v_attempt.id, 'status', 'expired', 'expired', true);
  END IF;
  v_earned_points := private.validate_daily_test_answers(p_test_id, p_answers);
  SELECT COALESCE(sum(q.points), 0) INTO v_total_points
  FROM public.daily_test_questions q WHERE q.test_id = p_test_id;
  v_score := round((v_earned_points / v_total_points) * 100, 2);
  FOR v_entry IN SELECT key, value #>> '{}' AS selected_key FROM jsonb_each(p_answers)
  LOOP
    INSERT INTO public.daily_test_answers (attempt_id, question_id, selected_option_key)
    VALUES (v_attempt.id, v_entry.key::uuid, upper(v_entry.selected_key))
    ON CONFLICT (attempt_id, question_id)
    DO UPDATE SET selected_option_key = EXCLUDED.selected_option_key, answered_at = now();
  END LOOP;
  v_tab_switches := CASE WHEN COALESCE(p_integrity->>'tabSwitchCount', '') ~ '^\d{1,5}$'
    THEN LEAST((p_integrity->>'tabSwitchCount')::integer, 10000) ELSE 0 END;
  v_offline_seconds := CASE WHEN COALESCE(p_integrity->>'offlineSeconds', '') ~ '^\d{1,7}$'
    THEN LEAST((p_integrity->>'offlineSeconds')::integer, 86400) ELSE 0 END;
  v_offline_drops := CASE WHEN COALESCE(p_integrity->>'offlineDropCount', '') ~ '^\d{1,5}$'
    THEN LEAST((p_integrity->>'offlineDropCount')::integer, 10000) ELSE 0 END;
  UPDATE public.daily_test_attempts
  SET submitted_at = now(), server_score = v_score, status = 'submitted',
      integrity_flags = jsonb_build_object(
        'tabSwitchCount', v_tab_switches, 'offlineSeconds', v_offline_seconds,
        'offlineDropCount', v_offline_drops, 'telemetrySource', 'client_unverified'
      ), updated_at = now()
  WHERE id = v_attempt.id;
  RETURN jsonb_build_object(
    'id', v_attempt.id, 'testId', p_test_id, 'studentId', v_student_id,
    'answers', p_answers, 'submittedAt', now(), 'startedAt', v_attempt.started_at,
    'scorePercent', v_score, 'status', 'submitted',
    'integrityFlagged', (v_tab_switches > 3 OR v_offline_seconds > 30 OR v_offline_drops > 0),
    'tabSwitchCount', v_tab_switches, 'offlineSeconds', v_offline_seconds,
    'offlineDropCount', v_offline_drops
  );
END;
$$;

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
  IF v_student_id IS NULL THEN RAISE EXCEPTION 'Student profile not found.' USING ERRCODE = '42501'; END IF;
  SELECT s.batch_id INTO v_batch_id FROM public.students s WHERE s.id = v_student_id;
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', t.id, 'date', t.test_date, 'batchNumber', b.batch_number,
        'batchId', t.batch_id, 'targetAllBatches', t.target_all_batches,
        'title', t.title, 'durationSeconds', t.duration_seconds,
        'status', CASE WHEN t.status = 'published' AND now() > t.scheduled_end THEN 'closed' ELSE t.status END,
        'answerKeyReleased', (now() >= t.answer_key_release_at),
        'questions', COALESCE((
          SELECT jsonb_agg(jsonb_build_object(
            'id', q.id, 'prompt', q.prompt, 'options', q.options,
            'correctKey', CASE WHEN now() >= t.answer_key_release_at THEN q.correct_option_key ELSE NULL END,
            'moduleCode', q.module_code
          ) ORDER BY q.display_order)
          FROM public.daily_test_questions q WHERE q.test_id = t.id
        ), '[]'::jsonb),
        'attempt', (
          SELECT jsonb_build_object(
            'id', a.id, 'status', a.status, 'startedAt', a.started_at,
            'submittedAt', a.submitted_at, 'scorePercent', a.server_score,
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
    AND t.test_date <= (now() AT TIME ZONE 'Asia/Karachi')::date
    AND (t.batch_id = v_batch_id OR t.target_all_batches);
  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION private.validate_daily_test_answers(uuid, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.start_student_daily_test(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.save_student_daily_test_answers(uuid, jsonb, jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.submit_student_daily_test(uuid, jsonb, jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_student_daily_tests() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_student_daily_test(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_student_daily_test_answers(uuid, jsonb, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_student_daily_test(uuid, jsonb, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_student_daily_tests() TO authenticated;
