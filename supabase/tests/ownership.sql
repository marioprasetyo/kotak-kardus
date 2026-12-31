begin;
do $$begin
  assert (select count(*)=30 and min(id)=1 and max(id)=30 from public.chapters);
  assert (select array_agg(id)='{1}' from public.chapters where released);
  assert not has_function_privilege('anon','public.save_lia_room(integer,bigint,jsonb,integer,text,text)','execute');
  assert not has_table_privilege('authenticated','public.room_saves','update');
  assert (select not public from storage.buckets where id='lia-album');
end$$;
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
set local request.jwt.claims='{"app_metadata":{"provider":"google"},"amr":[{"method":"oauth"}]}';
insert into storage.objects values('lia-album',auth.uid()||'/1/a.jpg');
do $$
declare
  doc jsonb := jsonb_build_object('gone','[true,true,true,true,true,true,true]'::jsonb,
    'placed',array_fill('{"slot":5}'::jsonb,array[54]),'seen',true,
    'doors','[]'::jsonb,'lowerFirst',false,'evening',false);
begin
  begin perform public.save_lia_room(2,0,doc,20,null,null); raise exception 'unreleased'; exception when insufficient_privilege then null; end;
  begin perform public.save_lia_room(1,0,'{}',0,null,null); raise exception 'invalid'; exception when invalid_parameter_value then null; end;
  assert public.save_lia_room(1,0,doc,53,auth.uid()||'/1/a.jpg','Bunny')=1;
  begin perform public.save_lia_room(1,0,doc,1,null,null); raise exception 'stale'; exception when sqlstate 'PT409' then null; end;
  for i in 1..6 loop assert public.save_lia_room(1,i,doc,4,null,null)=i+1; end loop;
  assert (select best_points=53 and completed_at is not null from public.chapter_progress);
  assert (select count(*)=3 from public.save_history);
  assert (select count(*)=1 from public.album_entries);
end$$;
set local request.jwt.claims='{"app_metadata":{"provider":"email"},"amr":[{"method":"password"}]}';
do $$begin
 assert not exists(select from public.room_saves);
 assert not exists(select from storage.objects);
 begin perform public.save_lia_room(1,7,'{}',0,null,null); raise exception 'non google'; exception when insufficient_privilege then null; end;
end$$;
set local request.jwt.claims='{"app_metadata":{"provider":"google"},"amr":[{"method":"oauth"}]}';
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';
do $$begin
  assert not exists(select from public.room_saves);
  begin
    perform public.save_lia_room(1,0,jsonb_build_object('gone','[true,true,true,true,true,true,true]'::jsonb,
      'placed',array_fill('{"slot":5}'::jsonb,array[54]),'seen',true,
      'doors','[]'::jsonb,'lowerFirst',false,'evening',false),1,
      '00000000-0000-0000-0000-000000000001/1/a.jpg','Not mine');
    raise exception 'album from another account';
  exception when insufficient_privilege then null; end;
  assert not exists(select from public.room_saves);
  assert not exists(select from public.chapter_progress);
  assert not exists(select from public.album_entries);
  assert not exists(select from public.save_history);
  assert not exists(select from storage.objects);
  begin insert into storage.objects values('lia-album','00000000-0000-0000-0000-000000000001/1/b.jpg'); raise exception 'foreign photo'; exception when insufficient_privilege then null; end;
  begin update public.chapters set released=true; raise exception 'unlocked'; exception when insufficient_privilege then null; end;
end$$;
rollback;
select 'OK: chapters, permissions, conflict, history, scores and private album' as result;
