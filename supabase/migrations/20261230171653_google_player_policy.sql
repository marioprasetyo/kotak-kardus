-- Only a Google OAuth session may read or write player data.
create schema if not exists lia_private;
revoke all on schema lia_private from public;
grant usage on schema lia_private to authenticated;
create function lia_private.google_session() returns boolean
language sql stable security invoker set search_path='' as $$
  select coalesce((auth.jwt()->'app_metadata'->>'provider')='google'
    and (auth.jwt()->'amr') @> '[{"method":"oauth"}]'::jsonb,false)
$$;
revoke all on function lia_private.google_session() from public,anon;
grant execute on function lia_private.google_session() to authenticated;

create policy google_only on public.room_saves as restrictive for select to authenticated
  using ((select lia_private.google_session()));
create policy google_only on public.save_history as restrictive for select to authenticated
  using ((select lia_private.google_session()));
create policy google_only on public.chapter_progress as restrictive for select to authenticated
  using ((select lia_private.google_session()));
create policy google_only on public.album_entries as restrictive for select to authenticated
  using ((select lia_private.google_session()));

create policy lia_album_google on storage.objects as restrictive for all to authenticated
  using (bucket_id<>'lia-album' or (select lia_private.google_session()))
  with check (bucket_id<>'lia-album' or (select lia_private.google_session()));

create or replace function public.save_lia_room(
  chapter integer, expected bigint, room jsonb, points integer, photo text, words text
) returns bigint language plpgsql security definer set search_path='' as $$
declare
  who uuid := auth.uid();
  current_save public.room_saves;
  total integer;
  finished boolean;
begin
  if who is null or not lia_private.google_session() then raise insufficient_privilege; end if;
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
