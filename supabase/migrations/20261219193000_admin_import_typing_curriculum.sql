create or replace function public.admin_import_typing_curriculum(p_lessons jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_lesson jsonb;
  v_question jsonb;
  v_lesson_id uuid;
  v_number integer;
  v_language text;
  v_target_wpm integer;
  v_title text;
  v_content text;
  v_seen text[] := '{}'::text[];
  v_question_count integer := 0;
  v_lesson_count integer := 0;
  v_order bigint;
  v_question_type text;
  v_max_score numeric(8,2);
  v_correct_key text;
begin
  if (select auth.uid()) is null or not private.has_role('super_admin') then
    raise exception 'Super Admin permission required';
  end if;
  if jsonb_typeof(p_lessons) is distinct from 'array'
     or jsonb_array_length(p_lessons) < 1
     or jsonb_array_length(p_lessons) > 10 then
    raise exception 'Import must contain between 1 and 10 lessons.';
  end if;

  for v_lesson in select value from jsonb_array_elements(p_lessons)
  loop
    if coalesce(v_lesson->>'lessonNumber','') !~ '^(10|[1-9])$' then
      raise exception 'Lesson number must be between 1 and 10.';
    end if;
    v_number := (v_lesson->>'lessonNumber')::integer;
    v_language := v_lesson->>'language';
    v_title := nullif(btrim(v_lesson->>'title'),'');
    v_content := nullif(btrim(v_lesson->>'content'),'');
    if v_language is null or v_language not in ('en','ur') or v_title is null or v_content is null then
      raise exception 'Each lesson needs valid language, title and passage content.';
    end if;
    if coalesce(v_lesson->>'targetWpm','') !~ '^[1-9][0-9]{0,2}$' then
      raise exception 'Target WPM must be a positive integer.';
    end if;
    v_target_wpm := (v_lesson->>'targetWpm')::integer;
    if v_target_wpm > 200 then raise exception 'Target WPM cannot exceed 200.'; end if;
    if (v_number::text || ':' || v_language) = any(v_seen) then
      raise exception 'Duplicate lesson number and language in import.';
    end if;
    v_seen := array_append(v_seen, v_number::text || ':' || v_language);

    insert into public.typing_lessons (lesson_number, language, title, content, target_wpm, is_published, display_order)
    values (v_number, v_language, v_title, v_content, v_target_wpm, true, v_number)
    on conflict (lesson_number, language)
    do update set title = excluded.title, content = excluded.content,
      target_wpm = excluded.target_wpm, is_published = true, display_order = excluded.display_order
    returning id into v_lesson_id;
    v_lesson_count := v_lesson_count + 1;

    if v_lesson ? 'questions' then
      if jsonb_typeof(v_lesson->'questions') is distinct from 'array'
         or jsonb_array_length(v_lesson->'questions') <> 10 then
        raise exception 'Each configured lesson must contain exactly 10 questions.';
      end if;
      delete from public.typing_questions where lesson_id = v_lesson_id;

      for v_question, v_order in
        select value, ordinality from jsonb_array_elements(v_lesson->'questions') with ordinality
      loop
        v_question_type := v_question->>'questionType';
        if v_question_type is null or v_question_type not in ('mcq','short','long')
           or nullif(btrim(v_question->>'prompt'),'') is null then
          raise exception 'Question type or prompt is invalid.';
        end if;
        if coalesce(v_question->>'maxScore','10') !~ '^[0-9]+(\.[0-9]{1,2})?$' then
          raise exception 'Question maxScore must be a valid positive number.';
        end if;
        v_max_score := coalesce((v_question->>'maxScore')::numeric, 10);
        if v_max_score <= 0 or v_max_score > 100 then
          raise exception 'Question maxScore must be between 0 and 100.';
        end if;

        if v_question_type = 'mcq' then
          if jsonb_typeof(v_question->'options') is distinct from 'array'
             or jsonb_array_length(v_question->'options') < 2
             or jsonb_array_length(v_question->'options') > 6
             or jsonb_typeof(v_question->'answerKey') is distinct from 'object' then
            raise exception 'MCQ needs 2–6 options and an answerKey object.';
          end if;
          v_correct_key := v_question->'answerKey'->>'correctKey';
          if v_correct_key is null or not exists (
            select 1 from jsonb_array_elements(v_question->'options') as option_rows(value)
            where option_rows.value->>'key' = v_correct_key
              and nullif(btrim(option_rows.value->>'text'),'') is not null
          ) then
            raise exception 'MCQ correctKey must match one of its options.';
          end if;
        else
          if v_question->'answerKey' is null
             or jsonb_typeof(v_question->'answerKey') not in ('string','object') then
            raise exception 'Short and long questions need an expected answer or marking rubric.';
          end if;
        end if;

        insert into public.typing_questions
          (lesson_id, question_type, prompt, options, answer_key, max_score, display_order)
        values (
          v_lesson_id, v_question_type, btrim(v_question->>'prompt'),
          case when v_question_type = 'mcq' then v_question->'options' else null end,
          v_question->'answerKey', v_max_score, v_order::integer
        );
        v_question_count := v_question_count + 1;
      end loop;
    end if;
  end loop;

  return jsonb_build_object('ok', true, 'lessonsImported', v_lesson_count, 'questionsImported', v_question_count);
end;
$$;
revoke all on function public.admin_import_typing_curriculum(jsonb) from public, anon;
grant execute on function public.admin_import_typing_curriculum(jsonb) to authenticated;
