drop policy if exists diary_entries_student_insert on public.diary_entries;
create policy diary_entries_student_insert
on public.diary_entries for insert to authenticated
with check (
  student_id = private.current_student_id()
  and batch_id = (
    select s.batch_id from public.students s
    where s.id = private.current_student_id()
  )
  and status = 'draft'
);

drop policy if exists diary_entry_media_student_insert on public.diary_entry_media;
create policy diary_entry_media_student_insert
on public.diary_entry_media for insert to authenticated
with check (
  exists (
    select 1
    from public.diary_entries d
    join public.media_objects m on m.id = diary_entry_media.media_object_id
    where d.id = diary_entry_media.diary_entry_id
      and d.student_id = private.current_student_id()
      and d.status = 'draft'
      and m.owner_student_id = d.student_id
      and m.bucket = 'inspire-academy-private'
      and m.visibility = 'private'
      and m.purpose = 'diary'
      and m.deleted_at is null
  )
);
