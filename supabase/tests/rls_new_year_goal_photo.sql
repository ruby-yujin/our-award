begin;
create function pg_temp.assert_photo(ok boolean,label text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'FAIL: %',label; end if; end; $$;
insert into auth.users(id,email) values
 ('35000000-0000-0000-0000-000000000001','goal-photo-a@example.invalid'),
 ('35000000-0000-0000-0000-000000000002','goal-photo-b@example.invalid'),
 ('35000000-0000-0000-0000-000000000003','goal-photo-c@example.invalid');
create temp table gp(key text primary key,val text);
grant select,insert,update on gp to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub','35000000-0000-0000-0000-000000000001',true);
select public.bootstrap_profile('A');
insert into gp values('couple',public.create_couple('Photo fixture')::text);
insert into gp select 'code',code from public.issue_invite((select val::uuid from gp where key='couple'));
select set_config('request.jwt.claim.sub','35000000-0000-0000-0000-000000000002',true);
select public.bootstrap_profile('B');
select pg_temp.assert_photo((select status='OK' from public.accept_invite((select val from gp where key='code'))),'joins');
select set_config('request.jwt.claim.sub','35000000-0000-0000-0000-000000000001',true);
insert into gp values('event',public.create_event((select val::uuid from gp where key='couple'),2026,'Photo',clock_timestamp()+interval '1 day','Asia/Seoul')::text);
insert into gp values('photo','new-year-goal/'||(select val from gp where key='event')||'/35000000-0000-0000-0000-000000000001/35000000-0000-0000-0000-000000000011.webp');
insert into gp values('photo2','new-year-goal/'||(select val from gp where key='event')||'/35000000-0000-0000-0000-000000000001/35000000-0000-0000-0000-000000000012.webp');
select public.save_new_year_award((select val::uuid from gp where key='event'),'Old draft','A','Private',false);
reset role;
insert into storage.objects(bucket_id,name) select 'our-awards-media',val from gp where key in ('photo','photo2');
set local role authenticated;
select public.save_new_year_goal_photo((select val::uuid from gp where key='event'),(select val from gp where key='photo'));
select pg_temp.assert_photo((select count(*)=1 from public.new_year_goal_photos),'own photo');
select pg_temp.assert_photo((select count(*)=1 from storage.objects where name=(select val from gp where key='photo')),'own storage photo');
select pg_temp.assert_photo((select count(*)=1 and min(state::text)='draft' from public.new_year_awards),'old draft unchanged');
select set_config('request.jwt.claim.sub','35000000-0000-0000-0000-000000000002',true);
select pg_temp.assert_photo((select count(*)=0 from public.new_year_goal_photos),'partner before reveal hidden');
select pg_temp.assert_photo((select count(*)=0 from storage.objects where name=(select val from gp where key='photo')),'partner storage hidden');
do $$ begin
 begin perform public.save_new_year_goal_photo((select val::uuid from gp where key='event'),(select val from gp where key='photo'));raise exception 'unexpected success'; exception when sqlstate '22023' then null;end;
end $$;
reset role;
alter table public.events disable trigger event_guard;
update public.events set reveal_at=clock_timestamp()-interval '1 second',created_at=clock_timestamp()-interval '1 day' where id=(select val::uuid from gp where key='event');
alter table public.events enable trigger event_guard;
set local role authenticated;
select pg_temp.assert_photo((select count(*)=1 from public.new_year_goal_photos),'partner after reveal');
select pg_temp.assert_photo((select count(*)=0 from public.new_year_awards),'old text draft remains hidden');
select set_config('request.jwt.claim.sub','35000000-0000-0000-0000-000000000001',true);
select public.save_new_year_goal_photo((select val::uuid from gp where key='event'),(select val from gp where key='photo2'));
select pg_temp.assert_photo((select count(*)=1 and min(image_path)=(select val from gp where key='photo2') from public.new_year_goal_photos),'replacement after ceremony');
select pg_temp.assert_photo((select count(*)=0 from storage.objects where name=(select val from gp where key='photo')),'old photo inaccessible');
select set_config('request.jwt.claim.sub','35000000-0000-0000-0000-000000000003',true);
select pg_temp.assert_photo((select count(*)=0 from public.new_year_goal_photos),'outsider denied');
select pg_temp.assert_photo((select count(*)=0 from storage.objects where name=(select val from gp where key='photo2')),'outsider storage denied');
reset role;
rollback;
