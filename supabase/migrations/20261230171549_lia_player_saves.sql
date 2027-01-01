-- Each move has one stable layout per player. Only chapter 1 is playable.
create table public.chapters (
  id integer primary key check (id between 1 and 30),
  released boolean not null default false,
  inventory_size integer check (inventory_size > 0),
  check (not released or inventory_size is not null)
);
insert into public.chapters
  select i, i=1, case when i=1 then 54 end from generate_series(1,30) as i;
create table public.room_saves (
  player_id uuid references auth.users on delete cascade,
  chapter_id integer references public.chapters,
  revision bigint not null check (revision>0),
  layout jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (player_id,chapter_id)
);
create table public.save_history (
  player_id uuid, chapter_id integer, revision bigint, layout jsonb not null, updated_at timestamptz not null,
  primary key (player_id,chapter_id,revision),
  foreign key (player_id,chapter_id) references public.room_saves on delete cascade
);
create table public.chapter_progress (
  player_id uuid, chapter_id integer, completed_at timestamptz, best_points integer not null,
  primary key (player_id,chapter_id),
  foreign key (player_id,chapter_id) references public.room_saves on delete cascade
);
create table public.album_entries (
  player_id uuid, chapter_id integer, object_path text not null, caption text not null,
  primary key (player_id,chapter_id),
  foreign key (player_id,chapter_id) references public.room_saves on delete cascade
);
alter table public.chapters enable row level security;
alter table public.room_saves enable row level security;
alter table public.chapter_progress enable row level security;
alter table public.album_entries enable row level security;
alter table public.save_history enable row level security;
revoke all on public.chapters,public.room_saves,public.chapter_progress,public.album_entries,public.save_history
  from public,anon,authenticated;
grant select on public.chapters,public.room_saves,public.chapter_progress,public.album_entries,public.save_history
  to authenticated;
create policy catalog on public.chapters for select to authenticated using (true);
create policy own_layout on public.room_saves for select to authenticated using ((select auth.uid())=player_id);
create policy own_record on public.chapter_progress for select to authenticated using ((select auth.uid())=player_id);
create policy own_album on public.album_entries for select to authenticated using ((select auth.uid())=player_id);
create policy own_backups on public.save_history for select to authenticated using ((select auth.uid())=player_id);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values ('lia-album','lia-album',false,1048576,array['image/jpeg']);
create policy lia_photo_read on storage.objects for select to authenticated
  using (bucket_id='lia-album' and split_part(name,'/',1)=(select auth.uid())::text);
create policy lia_photo_insert on storage.objects for insert to authenticated
  with check (bucket_id='lia-album' and name ~ ('^'||(select auth.uid())::text||'/1/[a-f0-9-]{1,36}[.]jpg$'));
create policy lia_photo_delete on storage.objects for delete to authenticated
  using (bucket_id='lia-album' and split_part(name,'/',1)=(select auth.uid())::text);

-- This is the only client write path. A stale device can never overwrite a newer room.
create function public.save_lia_room(
  chapter integer, expected bigint, room jsonb, points integer, photo text, words text
) returns bigint language plpgsql security definer set search_path='' as $$
declare
  who uuid := auth.uid();
  current_save public.room_saves;
  total integer;
  finished boolean;
begin
  if who is null then raise insufficient_privilege; end if;
  select inventory_size into total from public.chapters where id=chapter and released;
  if not found or (chapter>1 and not exists (
    select 1 from public.chapter_progress where player_id=who and chapter_id=chapter-1 and completed_at is not null
  )) then raise insufficient_privilege; end if;
  if expected is null or expected<0 or points is null or points not between 0 and total
    or room is null or octet_length(room::text)>65536 or jsonb_typeof(room)<>'object'
    or not (room ?& array['gone','placed','doors','evening','lowerFirst','seen'])
    or jsonb_typeof(room->'seen')<>'boolean' or jsonb_typeof(room->'evening')<>'boolean'
    or jsonb_typeof(room->'lowerFirst')<>'boolean' or jsonb_typeof(room->'gone')<>'array'
    or jsonb_typeof(room->'doors')<>'array' or jsonb_typeof(room->'placed')<>'array'
  then raise invalid_parameter_value; end if;
  if jsonb_array_length(room->'gone')<>7 or jsonb_array_length(room->'placed') not in (total,total+1)
    or exists (select 1 from jsonb_array_elements((room->'gone')||(room->'doors')) as e(v) where jsonb_typeof(v)<>'boolean')
  then raise invalid_parameter_value; end if;
  finished := (room->>'seen')::boolean;
  if finished and ((room->'gone') @> '[false]'::jsonb or (room->'placed') @> '[null]'::jsonb)
  then raise invalid_parameter_value; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(who::text,chapter));
  select * into current_save from public.room_saves where player_id=who and chapter_id=chapter for update;
  if coalesce(current_save.revision,0)<>expected then
    raise sqlstate 'PT409' using message='Another device saved this room.';
  end if;
  if expected>0 then
    insert into public.save_history values(who,chapter,expected,current_save.layout,current_save.updated_at);
    delete from public.save_history where player_id=who and chapter_id=chapter and revision<=expected-3;
  end if;
  insert into public.room_saves values(who,chapter,expected+1,room,now())
    on conflict (player_id,chapter_id) do update
    set revision=excluded.revision,layout=excluded.layout,updated_at=excluded.updated_at;
  insert into public.chapter_progress as p values(who,chapter,case when finished then now() end,points)
    on conflict (player_id,chapter_id) do update
    set best_points=greatest(p.best_points,excluded.best_points),
        completed_at=coalesce(p.completed_at,excluded.completed_at);
  if photo is not null then
    if split_part(photo,'/',1)<>who::text or split_part(photo,'/',2)<>chapter::text
      or not exists (select from storage.objects where bucket_id='lia-album' and name=photo)
      or not exists (select from public.chapter_progress where player_id=who and chapter_id=chapter and completed_at is not null)
    then raise insufficient_privilege; end if;
    insert into public.album_entries values(who,chapter,photo,left(coalesce(words,''),500))
      on conflict (player_id,chapter_id) do update set object_path=excluded.object_path,caption=excluded.caption;
  end if;
  return expected+1;
end$$;
revoke all on function public.save_lia_room(integer,bigint,jsonb,integer,text,text) from public,anon,authenticated;
grant execute on function public.save_lia_room(integer,bigint,jsonb,integer,text,text) to authenticated;
