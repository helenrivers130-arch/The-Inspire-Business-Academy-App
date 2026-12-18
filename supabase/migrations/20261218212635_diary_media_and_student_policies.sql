-- Complete the diary schema to match the approved student diary composer.
alter table public.diary_entries
  add column if not exists module_name text,
  add column if not exists key_takeaways text[] not null default '{}',
  add column if not exists practice_minutes integer not null default 0
    check (practice_minutes between 0 and 480),
  add column if not exists self_rating text
    check (self_rating is null or self_rating in ('need_help', 'practicing', 'confident', 'mastered')),
  add column if not exists question_for_instructor text;

alter table public.media_objects
  add column if not exists purpose text not null default 'diary'
    check (purpose in ('diary', 'portfolio', 'receipt', 'public_asset')),
  add column if not exists original_filename text;

create table if not exists public.diary_entry_media (
  id uuid primary key default gen_random_uuid(),
  diary_entry_id uuid not null references public.diary_entries(id) on delete cascade,
  media_object_id uuid not null references public.media_objects(id) on delete restrict,
  sort_order smallint not null default 0 check (sort_order between 0 and 3),
  created_at timestamptz not null default now(),
  unique (diary_entry_id, media_object_id),
  unique (diary_entry_id, sort_order)
);

create index if not exists idx_diary_entry_media_entry on public.diary_entry_media(diary_entry_id);
create index if not exists idx_diary_entry_media_media on public.diary_entry_media(media_object_id);

alter table public.diary_entry_media enable row level security;
revoke all on public.diary_entry_media from public, anon;
grant select, insert, delete on public.diary_entry_media to authenticated;

drop policy if exists diary_entries_student_read on public.diary_entries;
create policy diary_entries_student_read
on public.diary_entries for select to authenticated
using (student_id = private.current_student_id());

create policy diary_entries_student_insert
on public.diary_entries for insert to authenticated
with check (
  student_id = private.current_student_id()
  and batch_id = (
    select s.batch_id from public.students s
    where s.id = private.current_student_id()
  )
  and status in ('draft', 'pending')
);

create policy diary_entries_student_update_draft
on public.diary_entries for update to authenticated
using (
  student_id = private.current_student_id()
  and status = 'draft'
)
with check (
  student_id = private.current_student_id()
  and status in ('draft', 'pending')
);

create policy diary_entries_student_delete_draft
on public.diary_entries for delete to authenticated
using (
  student_id = private.current_student_id()
  and status = 'draft'
);

create policy diary_entry_media_scoped_read
on public.diary_entry_media for select to authenticated
using (
  exists (
    select 1 from public.diary_entries d
    where d.id = diary_entry_media.diary_entry_id
      and (
        d.student_id = private.current_student_id()
        or private.has_role('super_admin')
        or (
          private.has_role('batch_admin')
          and d.batch_id = private.assigned_batch_id()
        )
      )
  )
);

create policy diary_entry_media_student_insert
on public.diary_entry_media for insert to authenticated
with check (
  exists (
    select 1
    from public.diary_entries d
    join public.media_objects m on m.id = diary_entry_media.media_object_id
    where d.id = diary_entry_media.diary_entry_id
      and d.student_id = private.current_student_id()
      and d.status in ('draft', 'pending')
      and m.owner_student_id = d.student_id
      and m.bucket = 'inspire-academy-private'
      and m.visibility = 'private'
      and m.purpose = 'diary'
      and m.deleted_at is null
  )
);

create policy diary_entry_media_student_delete_draft
on public.diary_entry_media for delete to authenticated
using (
  exists (
    select 1 from public.diary_entries d
    where d.id = diary_entry_media.diary_entry_id
      and d.student_id = private.current_student_id()
      and d.status = 'draft'
  )
);
