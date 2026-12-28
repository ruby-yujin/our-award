begin;
create function pg_temp.assert_p2(ok boolean,label text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'FAIL: %',label; end if; end; $$;
insert into auth.users(id,email) values
 ('32000000-0000-0000-0000-000000000001','p2-a@example.invalid'),
 ('32000000-0000-0000-0000-000000000002','p2-b@example.invalid'),
 ('32000000-0000-0000-0000-000000000003','p2-c@example.invalid');
create temp table p2(key text primary key,val text);
grant select,insert,update on p2 to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub','32000000-0000-0000-0000-000000000001',true);
select public.bootstrap_profile('GIVER');
insert into p2 values('couple',public.create_couple('P2 fixture')::text);
insert into p2 select 'code',code from public.issue_invite((select val::uuid from p2 where key='couple'));
select set_config('request.jwt.claim.sub','32000000-0000-0000-0000-000000000002',true);
select public.bootstrap_profile('RECIPIENT');
select pg_temp.assert_p2((select status='OK' from public.accept_invite((select val from p2 where key='code'))),'joins');
select set_config('request.jwt.claim.sub','32000000-0000-0000-0000-000000000001',true);
insert into p2 values('event',public.create_event((select val::uuid from p2 where key='couple'),2026,'P2',clock_timestamp()+interval '1 day','Asia/Seoul')::text);
insert into p2 values('entries','[{"title":"one","reason":"r1"},{"title":"two","reason":"r2"},{"title":"three","reason":"r3"}]');
select public.save_award_category((select val::uuid from p2 where key='event'),'funny',(select val::jsonb from p2 where key='entries'),true);
insert into p2 select 'entry',id::text from public.award_entries where rank=1;
insert into p2 select 'revision',updated_at::text from public.award_entries where rank=1;
select public.save_award_certificate((select val::uuid from p2 where key='event'),'funny',(select val::uuid from p2 where key='entry'),(select val::timestamptz from p2 where key='revision'),'ignored','First message');
select public.save_award_certificate((select val::uuid from p2 where key='event'),'funny',(select val::uuid from p2 where key='entry'),(select val::timestamptz from p2 where key='revision'),'ignored','Updated message');
select pg_temp.assert_p2((select count(*)=1 and min(message)='Updated message' and min(award_title)='올해의 웃음상' and min(recipient_name)='RECIPIENT' from public.award_certificates),'one certificate; server derives names and title');
select public.save_award_certificate((select val::uuid from p2 where key='event'),'special',null,null,'Special','Thank you');
do $$ begin
 begin perform public.save_award_certificate((select val::uuid from p2 where key='event'),'gratitude',(select val::uuid from p2 where key='entry'),(select val::timestamptz from p2 where key='revision'),'ignored','wrong category');raise exception 'unexpected success'; exception when sqlstate '22023' then null;end;
 begin perform public.save_award_certificate((select val::uuid from p2 where key='event'),'special',(select val::uuid from p2 where key='entry'),null,'Special','bad');raise exception 'unexpected success'; exception when sqlstate '22023' then null;end;
 begin perform public.save_award_certificate((select val::uuid from p2 where key='event'),'special',null,null,'Special',repeat('a',301));raise exception 'unexpected success'; exception when sqlstate '22023' then null;end;
 begin update public.award_certificates set message='direct';raise exception 'unexpected success'; exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','32000000-0000-0000-0000-000000000002',true);
select pg_temp.assert_p2((select count(*)=0 from public.award_certificates),'partner hidden before reveal including special');
do $$ begin
 begin perform public.save_award_certificate((select val::uuid from p2 where key='event'),'funny',(select val::uuid from p2 where key='entry'),(select val::timestamptz from p2 where key='revision'),'ignored','other author');raise exception 'unexpected success'; exception when sqlstate '22023' then null;end;
end $$;
select set_config('request.jwt.claim.sub','32000000-0000-0000-0000-000000000001',true);
select public.save_award_category((select val::uuid from p2 where key='event'),'funny',(select val::jsonb from p2 where key='entries'),true);
do $$ begin
 begin perform public.save_award_certificate((select val::uuid from p2 where key='event'),'funny',(select val::uuid from p2 where key='entry'),(select val::timestamptz from p2 where key='revision'),'ignored','stale revision');raise exception 'unexpected success'; exception when sqlstate '22023' then null;end;
end $$;
-- Reveal with a stale regular certificate: only special is visible.
reset role;
alter table public.events disable trigger event_guard;
update public.events set reveal_at=clock_timestamp()-interval '1 second',created_at=clock_timestamp()-interval '1 day' where id=(select val::uuid from p2 where key='event');
alter table public.events enable trigger event_guard;
set local role authenticated;
select set_config('request.jwt.claim.sub','32000000-0000-0000-0000-000000000002',true);
select pg_temp.assert_p2((select count(*)=1 and min(category_key)='special' from public.award_certificates),'stale certificate not exposed after reveal');
select set_config('request.jwt.claim.sub','32000000-0000-0000-0000-000000000001',true);
update p2 set val=(select updated_at::text from public.award_entries where id=(select val::uuid from p2 where key='entry')) where key='revision';
select public.save_award_certificate((select val::uuid from p2 where key='event'),'funny',(select val::uuid from p2 where key='entry'),(select val::timestamptz from p2 where key='revision'),'ignored','Confirmed');
select set_config('request.jwt.claim.sub','32000000-0000-0000-0000-000000000002',true);
select pg_temp.assert_p2((select count(*)=2 from public.award_certificates),'partner sees current regular + special after reveal');
select set_config('request.jwt.claim.sub','32000000-0000-0000-0000-000000000003',true);
select pg_temp.assert_p2((select count(*)=0 from public.award_certificates),'outsider not visible after reveal');
do $$ begin
 begin perform public.save_award_certificate((select val::uuid from p2 where key='event'),'special',null,null,'Special','other couple');raise exception 'unexpected success'; exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role anon;
select pg_temp.assert_p2(not has_function_privilege('public.save_award_certificate(uuid,text,uuid,timestamptz,text,text)','EXECUTE'),'anon denied execute');
select pg_temp.assert_p2(not has_table_privilege('public.award_certificates','SELECT'),'anon denied read');
reset role;
rollback;
