-- Persist internal student notes and manual award badges without creating demo records.

create table if not exists public.student_admin_notes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 140),
  content text not null check (char_length(btrim(content)) between 1 and 5000),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_by_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists student_admin_notes_student_created_idx
  on public.student_admin_notes (student_id, created_at desc);

alter table public.student_admin_notes enable row level security;
revoke all on public.student_admin_notes from public, anon;
grant select, insert, update, delete on public.student_admin_notes to authenticated;

create policy student_admin_notes_scoped_read
on public.student_admin_notes for select to authenticated
using (
  private.has_role('super_admin')
  or (
    private.has_role('batch_admin')
    and exists (
      select 1 from public.students s
      where s.id = student_admin_notes.student_id
        and s.batch_id = private.assigned_batch_id()
    )
  )
);

create policy student_admin_notes_admin_insert
on public.student_admin_notes for insert to authenticated
with check (
  created_by = auth.uid()
  and (
    private.has_role('super_admin')
    or (
      private.has_role('batch_admin')
      and exists (
        select 1 from public.students s
        where s.id = student_admin_notes.student_id
          and s.batch_id = private.assigned_batch_id()
      )
    )
  )
);

create policy student_admin_notes_admin_update
on public.student_admin_notes for update to authenticated
using (
  private.has_role('super_admin')
  or (
    private.has_role('batch_admin')
    and exists (
      select 1 from public.students s
      where s.id = student_admin_notes.student_id
        and s.batch_id = private.assigned_batch_id()
    )
  )
)
with check (
  private.has_role('super_admin')
  or (
    private.has_role('batch_admin')
    and exists (
      select 1 from public.students s
      where s.id = student_admin_notes.student_id
        and s.batch_id = private.assigned_batch_id()
    )
  )
);

create policy student_admin_notes_admin_delete
on public.student_admin_notes for delete to authenticated
using (
  private.has_role('super_admin')
  or (
    private.has_role('batch_admin')
    and exists (
      select 1 from public.students s
      where s.id = student_admin_notes.student_id
        and s.batch_id = private.assigned_batch_id()
    )
  )
);

create table if not exists public.student_award_badges (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  badge_type text not null check (badge_type in ('student_of_week','student_of_month','typing_star','attendance_excellence','milestone_level','custom')),
  description text not null default '',
  awarded_at timestamptz not null default now(),
  awarded_by uuid not null references auth.users(id) on delete restrict,
  awarded_by_name text not null
);

create index if not exists student_award_badges_student_awarded_idx
  on public.student_award_badges (student_id, awarded_at desc);

alter table public.student_award_badges enable row level security;
revoke all on public.student_award_badges from public, anon;
grant select, insert, update, delete on public.student_award_badges to authenticated;

create policy student_award_badges_scoped_read
on public.student_award_badges for select to authenticated
using (
  student_id = private.current_student_id()
  or private.has_role('super_admin')
  or (
    private.has_role('batch_admin')
    and exists (
      select 1 from public.students s
      where s.id = student_award_badges.student_id
        and s.batch_id = private.assigned_batch_id()
    )
  )
);

create policy student_award_badges_admin_insert
on public.student_award_badges for insert to authenticated
with check (
  awarded_by = auth.uid()
  and (
    private.has_role('super_admin')
    or (
      private.has_role('batch_admin')
      and exists (
        select 1 from public.students s
        where s.id = student_award_badges.student_id
          and s.batch_id = private.assigned_batch_id()
      )
    )
  )
);

create policy student_award_badges_admin_update
on public.student_award_badges for update to authenticated
using (
  private.has_role('super_admin')
  or (
    private.has_role('batch_admin')
    and exists (
      select 1 from public.students s
      where s.id = student_award_badges.student_id
        and s.batch_id = private.assigned_batch_id()
    )
  )
)
with check (
  private.has_role('super_admin')
  or (
    private.has_role('batch_admin')
    and exists (
      select 1 from public.students s
      where s.id = student_award_badges.student_id
        and s.batch_id = private.assigned_batch_id()
    )
  )
);

create policy student_award_badges_admin_delete
on public.student_award_badges for delete to authenticated
using (
  private.has_role('super_admin')
  or (
    private.has_role('batch_admin')
    and exists (
      select 1 from public.students s
      where s.id = student_award_badges.student_id
        and s.batch_id = private.assigned_batch_id()
    )
  )
);
