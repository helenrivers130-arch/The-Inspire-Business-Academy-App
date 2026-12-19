drop policy if exists ranking_snapshots_admin_insert on public.ranking_snapshots;
create policy ranking_snapshots_admin_insert on public.ranking_snapshots for insert to authenticated
with check (
  private.has_role('super_admin') or
  (private.has_role('batch_admin') and scope_type = 'batch' and batch_id = private.assigned_batch_id())
);

drop policy if exists report_snapshots_admin_insert on public.report_snapshots;
create policy report_snapshots_admin_insert on public.report_snapshots for insert to authenticated
with check (
  private.has_role('super_admin') or
  (private.has_role('batch_admin') and scope_type = 'batch' and batch_id = private.assigned_batch_id())
);

revoke all on public.ranking_snapshots, public.report_snapshots from public, anon, authenticated;
grant select, insert on public.ranking_snapshots, public.report_snapshots to authenticated;

create or replace function public.save_report_and_ranking_snapshot(
  p_period_month text,
  p_period_start date,
  p_period_end date,
  p_scope_type text,
  p_batch_id uuid,
  p_report_payload jsonb,
  p_rankings jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_report_id uuid;
  v_rankings_saved integer := 0;
  v_row jsonb;
  v_student_id uuid;
  v_rank integer;
  v_typing numeric;
  v_test numeric;
  v_diary numeric;
  v_attendance numeric;
  v_punctuality numeric;
  v_overall numeric;
begin
  if (select auth.uid()) is null or not (private.has_role('super_admin') or private.has_role('batch_admin')) then
    raise exception 'Admin permission required';
  end if;
  if p_period_month !~ '^\d{4}-\d{2}$' or p_period_start is null or p_period_end < p_period_start then
    raise exception 'Invalid report period';
  end if;
  if p_scope_type not in ('academy','batch') then raise exception 'Invalid report scope'; end if;
  if p_scope_type = 'academy' and not private.has_role('super_admin') then
    raise exception 'Academy-wide snapshots require Super Admin';
  end if;
  if p_scope_type = 'batch' and (p_batch_id is null or (private.has_role('batch_admin') and p_batch_id <> private.assigned_batch_id())) then
    raise exception 'Batch snapshot scope is not permitted';
  end if;
  if jsonb_typeof(p_report_payload) is distinct from 'object'
     or jsonb_typeof(p_rankings) is distinct from 'array'
     or jsonb_array_length(p_rankings) > 1000 then
    raise exception 'Invalid snapshot payload';
  end if;

  insert into public.report_snapshots(period_month, generated_by, scope_type, batch_id, payload)
  values (p_period_month, (select auth.uid()), p_scope_type, p_batch_id, p_report_payload)
  returning id into v_report_id;

  for v_row in select value from jsonb_array_elements(p_rankings)
  loop
    v_student_id := nullif(v_row->>'studentId','')::uuid;
    v_rank := nullif(v_row->>'rank','')::integer;
    v_typing := nullif(v_row->>'typingScore','')::numeric;
    v_test := nullif(v_row->>'testScore','')::numeric;
    v_diary := nullif(v_row->>'diaryScore','')::numeric;
    v_attendance := nullif(v_row->>'attendanceScore','')::numeric;
    v_punctuality := nullif(v_row->>'punctualityScore','')::numeric;
    v_overall := nullif(v_row->>'overallScore','')::numeric;

    if v_student_id is null or v_rank is null or v_rank < 1
       or v_typing is null or v_test is null or v_diary is null
       or v_attendance is null or v_punctuality is null or v_overall is null
       or least(v_typing,v_test,v_diary,v_attendance,v_punctuality,v_overall) < 0
       or greatest(v_typing,v_test,v_diary,v_attendance,v_punctuality,v_overall) > 100 then
      raise exception 'Invalid ranking row';
    end if;
    if not exists (
      select 1 from public.students s
      where s.id = v_student_id
        and (p_scope_type = 'academy' or s.batch_id = p_batch_id)
    ) then
      raise exception 'Ranking student is outside the selected scope';
    end if;

    insert into public.ranking_snapshots(
      period_type, period_start, period_end, scope_type, batch_id, student_id,
      typing_score, test_score, diary_score, attendance_score, punctuality_score, overall_score, rank
    ) values (
      'monthly', p_period_start, p_period_end, p_scope_type, p_batch_id, v_student_id,
      v_typing, v_test, v_diary, v_attendance, v_punctuality, v_overall, v_rank
    );
    v_rankings_saved := v_rankings_saved + 1;
  end loop;

  return jsonb_build_object('ok', true, 'reportSnapshotId', v_report_id, 'rankingRowsSaved', v_rankings_saved);
end;
$$;
revoke all on function public.save_report_and_ranking_snapshot(text,date,date,text,uuid,jsonb,jsonb) from public, anon;
grant execute on function public.save_report_and_ranking_snapshot(text,date,date,text,uuid,jsonb,jsonb) to authenticated;
