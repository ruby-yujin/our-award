begin;
create function pg_temp.assert_ny(ok boolean,label text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'FAIL: %',label; end if; end; $$;
insert into auth.users(id,email) values
 ('34000000-0000-0000-0000-000000000001','nya-a@example.invalid'),
 ('34000000-0000-0000-0000-000000000002','nya-b@example.invalid'),
 ('34000000-0000-0000-0000-000000000003','nya-c@example.invalid');
create temp table ny(key text primary key,val text);
grant select,insert,update on ny to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub','34000000-0000-0000-0000-000000000001',true);
select public.bootstrap_profile('A');
insert into ny values('couple',public.create_couple('NY fixture')::text);
insert into ny select 'code',code from public.issue_invite((select val::uuid from ny where key='couple'));
select set_config('request.jwt.claim.sub','34000000-0000-0000-0000-000000000002',true);
select public.bootstrap_profile('B');
select pg_temp.assert_ny((select status='OK' from public.accept_invite((select val from ny where key='code'))),'joins');
select set_config('request.jwt.claim.sub','34000000-0000-0000-0000-000000000001',true);
insert into ny values('event',public.create_event((select val::uuid from ny where key='couple'),2026,'NY',clock_timestamp()+interval '1 day','Asia/Seoul')::text);
insert into ny values('photo','new-year-award/'||(select val from ny where key='event')||'/34000000-0000-0000-0000-000000000001/34000000-0000-0000-0000-000000000011.webp');
insert into ny values('photo2','new-year-award/'||(select val from ny where key='event')||'/34000000-0000-0000-0000-000000000001/34000000-0000-0000-0000-000000000012.webp');
reset role;
insert into storage.objects(bucket_id,name) select 'our-awards-media',val from ny where key in ('photo','photo2');
set local role authenticated;
select public.save_new_year_award((select val::uuid from ny where key='event'),'First','A','Speech',false,'replace',(select val from ny where key='photo'));
select pg_temp.assert_ny((select count(*)=1 from public.new_year_awards),'author draft');
select pg_temp.assert_ny((select count(*)=1 from storage.objects where name=(select val from ny where key='photo')),'author image visible');
select public.save_new_year_award((select val::uuid from ny where key='event'),'Updated','A','Updated speech',true,'replace',(select val from ny where key='photo2'));
select pg_temp.assert_ny((select count(*)=1 and min(title)='Updated' from public.new_year_awards),'single award per author');
select pg_temp.assert_ny((select count(*)=0 from storage.objects where name=(select val from ny where key='photo')),'old image hidden');
select public.save_new_year_award((select val::uuid from ny where key='event'),'Final','A','Speech',true);
select pg_temp.assert_ny((select count(*)=1 from storage.objects where name=(select val from ny where key='photo2')),'keep image');
do $$ begin
 begin perform public.save_new_year_award((select val::uuid from ny where key='event'),'','A','Speech',true);raise exception 'unexpected success'; exception when sqlstate '22023' then null;end;
 begin perform public.save_new_year_award((select val::uuid from ny where key='event'),'A','A',repeat('a',301),true);raise exception 'unexpected success'; exception when sqlstate '22023' then null;end;
 begin update public.new_year_awards set title='direct';raise exception 'unexpected success'; exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','34000000-0000-0000-0000-000000000002',true);
select pg_temp.assert_ny((select count(*)=0 from public.new_year_awards),'partner award private');
select pg_temp.assert_ny((select count(*)=0 from storage.objects where name=(select val from ny where key='photo2')),'partner image private');
do $$ begin
 begin perform public.save_new_year_award((select val::uuid from ny where key='event'),'B','B','Speech',true,'replace',(select val from ny where key='photo2'));raise exception 'unexpected success'; exception when sqlstate '22023' then null;end;
end $$;
select public.save_new_year_award((select val::uuid from ny where key='event'),'B draft','B','Draft',false);
select set_config('request.jwt.claim.sub','34000000-0000-0000-0000-000000000003',true);
select pg_temp.assert_ny((select count(*)=0 from public.new_year_awards),'outsider denied');
do $$ begin
 begin perform public.save_new_year_award((select val::uuid from ny where key='event'),'C','C','Speech',true);raise exception 'unexpected success'; exception when insufficient_privilege then null;end;
end $$;
reset role;
alter table public.events disable trigger event_guard;
update public.events set reveal_at=clock_timestamp()-interval '1 second',created_at=clock_timestamp()-interval '1 day' where id=(select val::uuid from ny where key='event');
alter table public.events enable trigger event_guard;
set local role authenticated;
select set_config('request.jwt.claim.sub','34000000-0000-0000-0000-000000000002',true);
select pg_temp.assert_ny((select count(*)=2 from public.new_year_awards),'partner reads submitted after reveal');
select pg_temp.assert_ny((select count(*)=1 from storage.objects where name=(select val from ny where key='photo2')),'partner reads submitted image after reveal');
select set_config('request.jwt.claim.sub','34000000-0000-0000-0000-000000000001',true);
select pg_temp.assert_ny((select count(*)=1 from public.new_year_awards),'draft hidden after reveal');
do $$ begin
 begin perform public.save_new_year_award((select val::uuid from ny where key='event'),'A','A','Late',true);raise exception 'unexpected success'; exception when raise_exception then if sqlerrm<>'REVEALED' then raise;end if;end;
end $$;
select set_config('request.jwt.claim.sub','34000000-0000-0000-0000-000000000003',true);
select pg_temp.assert_ny((select count(*)=0 from public.new_year_awards),'outsider denied after reveal');
select pg_temp.assert_ny((select count(*)=0 from storage.objects where name=(select val from ny where key='photo2')),'outsider image denied');
reset role;
set local role anon;
select pg_temp.assert_ny(not has_table_privilege('public.new_year_awards','SELECT'),'anon denied read');
select pg_temp.assert_ny(not has_function_privilege('public.save_new_year_award(uuid,text,text,text,boolean,text,text)','EXECUTE'),'anon denied RPC');
reset role;
rollback;
