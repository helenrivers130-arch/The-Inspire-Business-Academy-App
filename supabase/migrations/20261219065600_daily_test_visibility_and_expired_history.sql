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
        'status', CASE WHEN t.status = 'published' AND now() > t.scheduled_end THEN 'closed' ELSE t.status END,
        'answerKeyReleased', (now() >= t.answer_key_release_at),
        'questions', COALESCE((
          SELECT jsonb_agg(
            jsonb_build_object(
              'id', q.id,
              'prompt', q.prompt,
              'options', q.options,
              'correctKey', CASE WHEN now() >= t.answer_key_release_at THEN q.correct_option_key ELSE NULL END,
              'moduleCode', q.module_code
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
    AND t.test_date <= (now() AT TIME ZONE 'Asia/Karachi')::date
    AND (t.batch_id = v_batch_id OR t.target_all_batches);
  RETURN v_result;
END;
$$;
REVOKE ALL ON FUNCTION public.get_student_daily_tests() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_student_daily_tests() TO authenticated;
