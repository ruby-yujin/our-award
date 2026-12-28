-- Local simulated DB only. All fixtures roll back.
begin;
create function pg_temp.assert_p1(ok boolean,label text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'FAIL: %',label; end if; end; $$;
insert into auth.users(id,email) values
 ('31000000-0000-0000-0000-000000000001','p1-a@example.invalid'),
 ('31000000-0000-0000-0000-000000000002','p1-b@example.invalid'),
 ('31000000-0000-0000-0000-000000000003','p1-c@example.invalid');
create temp table p1(key text primary key,val text);
grant select,insert on p1 to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub','31000000-0000-0000-0000-000000000001',true);
select public.bootstrap_profile('MASTER');
insert into p1 values('couple',public.create_couple('P1 fixture')::text);
insert into p1 select 'code',code from public.issue_invite((select val::uuid from p1 where key='couple'));
select set_config('request.jwt.claim.sub','31000000-0000-0000-0000-000000000002',true);
select public.bootstrap_profile('PARTNER');
select pg_temp.assert_p1((select status='OK' from public.accept_invite((select val from p1 where key='code'))),'8-digit code joins');
select set_config('request.jwt.claim.sub','31000000-0000-0000-0000-000000000001',true);
insert into p1 values('event',public.create_event((select val::uuid from p1 where key='couple'),2026,'P1',clock_timestamp()+interval '1 day','Asia/Seoul')::text);
insert into p1 values('entries','[{"title":"one","reason":"r1"},{"title":"two","reason":"r2"},{"title":"three","reason":"r3"}]');
select public.save_award_category((select val::uuid from p1 where key='event'),'funny','[{"title":"","reason":""},{"title":"","reason":""},{"title":"","reason":""}]',false);
select pg_temp.assert_p1((select count(*)=3 from public.award_entries),'draft has exactly 3 ranks');
do $$ begin
 begin perform public.save_award_category((select val::uuid from p1 where key='event'),'funny','[{"title":"","reason":""},{"title":"","reason":""},{"title":"","reason":""}]',true);raise exception 'unexpected success';
 exception when sqlstate '22023' then null; end;
end $$;
select public.save_award_category((select val::uuid from p1 where key='event'),'funny',(select val::jsonb from p1 where key='entries'),true);
select pg_temp.assert_p1((select own_done=1 from public.event_progress((select val::uuid from p1 where key='event'))),'final submission progress');
select set_config('request.jwt.claim.sub','31000000-0000-0000-0000-000000000002',true);
select pg_temp.assert_p1((select count(*)=0 from public.award_entries),'partner cannot see before reveal');
select pg_temp.assert_p1((select partner_done=1 from public.event_progress((select val::uuid from p1 where key='event'))),'partner sees only count');
select public.save_award_category((select val::uuid from p1 where key='event'),'gratitude',(select val::jsonb from p1 where key='entries'),true);
select set_config('request.jwt.claim.sub','31000000-0000-0000-0000-000000000001',true);
select public.save_award_category((select val::uuid from p1 where key='event'),'funny',(select val::jsonb from p1 where key='entries'),false);
select pg_temp.assert_p1((select own_done=0 from public.event_progress((select val::uuid from p1 where key='event'))),'editing resets submitted to draft');
select set_config('request.jwt.claim.sub','31000000-0000-0000-0000-000000000003',true);
do $$ begin
 begin perform public.save_award_category((select val::uuid from p1 where key='event'),'funny',(select val::jsonb from p1 where key='entries'),true);raise exception 'unexpected success';
 exception when sqlstate '42501' then null; end;
end $$;
reset role;
-- Owner-only fixture manipulation, never grant this to app users.
alter table public.events disable trigger event_guard;
update public.events set reveal_at=clock_timestamp()-interval '1 second',created_at=clock_timestamp()-interval '1 day' where id=(select val::uuid from p1 where key='event');
alter table public.events enable trigger event_guard;
set local role authenticated;
select set_config('request.jwt.claim.sub','31000000-0000-0000-0000-000000000001',true);
select pg_temp.assert_p1((select count(*)=3 from public.award_entries a join public.award_submissions s on a.submission_id=s.id where s.author_id<>'31000000-0000-0000-0000-000000000001'),'partner submitted entries visible after reveal');
do $$ begin
 begin perform public.save_award_category((select val::uuid from p1 where key='event'),'funny',(select val::jsonb from p1 where key='entries'),true);raise exception 'unexpected success';
 exception when raise_exception then if sqlerrm<>'REVEALED' then raise;end if; end;
end $$;
select set_config('request.jwt.claim.sub','31000000-0000-0000-0000-000000000002',true);
select pg_temp.assert_p1((select count(*)=0 from public.award_submissions where author_id<>'31000000-0000-0000-0000-000000000002'),'partner draft remains hidden after reveal');
reset role;
set local role anon;
select pg_temp.assert_p1(not has_function_privilege('public.save_award_category(uuid,text,jsonb,boolean)','EXECUTE'),'anon cannot write');
reset role;
rollback;
