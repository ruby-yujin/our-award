begin;
create function pg_temp.assert_p3(ok boolean,label text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'FAIL: %',label; end if; end; $$;
insert into auth.users(id,email) values
 ('33000000-0000-0000-0000-000000000001','p3-a@example.invalid'),
 ('33000000-0000-0000-0000-000000000002','p3-b@example.invalid'),
 ('33000000-0000-0000-0000-000000000003','p3-c@example.invalid');
create temp table p3(key text primary key,val text);
grant select,insert,update on p3 to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub','33000000-0000-0000-0000-000000000001',true);
select public.bootstrap_profile('A');
insert into p3 values('couple',public.create_couple('P3 fixture')::text);
insert into p3 select 'code',code from public.issue_invite((select val::uuid from p3 where key='couple'));
select set_config('request.jwt.claim.sub','33000000-0000-0000-0000-000000000002',true);
select public.bootstrap_profile('B');
select pg_temp.assert_p3((select status='OK' from public.accept_invite((select val from p3 where key='code'))),'joins');
select set_config('request.jwt.claim.sub','33000000-0000-0000-0000-000000000001',true);
insert into p3 values('event',public.create_event((select val::uuid from p3 where key='couple'),2026,'P3',clock_timestamp()+interval '1 day','Asia/Seoul')::text);
insert into p3 values('shared',public.mutate_goal((select val::uuid from p3 where key='event'),'create',null,'shared','Travel','2027-06-01')::text);
insert into p3 values('personal',public.mutate_goal((select val::uuid from p3 where key='event'),'create',null,'personal','Read',null)::text);
select public.save_new_year_letter((select val::uuid from p3 where key='event'),'Thank you',true);
do $$ begin
 begin perform public.mutate_goal((select val::uuid from p3 where key='event'),'create',null,'shared','Wrong year','2026-06-01');raise exception 'unexpected success'; exception when sqlstate '22023' then null;end;
 begin perform public.mutate_goal((select val::uuid from p3 where key='event'),'create',null,'personal',repeat('a',101));raise exception 'unexpected success'; exception when sqlstate '22023' then null;end;
 begin perform public.save_new_year_letter((select val::uuid from p3 where key='event'),repeat('a',601),false);raise exception 'unexpected success'; exception when sqlstate '22023' then null;end;
 begin update public.goals set title='direct';raise exception 'unexpected success'; exception when insufficient_privilege then null;end;
 begin update public.new_year_letters set body='direct';raise exception 'unexpected success'; exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','33000000-0000-0000-0000-000000000002',true);
select pg_temp.assert_p3((select count(*)=1 and min(title)='Travel' from public.goals),'only shared visible before reveal');
select pg_temp.assert_p3((select count(*)=0 from public.new_year_letters),'letter hidden before reveal');
select public.mutate_goal((select val::uuid from p3 where key='event'),'edit',(select val::uuid from p3 where key='shared'),null,'Travel together','2027-07-01');
select public.mutate_goal((select val::uuid from p3 where key='event'),'complete',(select val::uuid from p3 where key='shared'),null,null,null,true);
select pg_temp.assert_p3((select title='Travel together' and completed_at is not null from public.goals where id=(select val::uuid from p3 where key='shared')),'partner edits and completes shared');
do $$ begin
 begin perform public.mutate_goal((select val::uuid from p3 where key='event'),'delete',(select val::uuid from p3 where key='shared'));raise exception 'unexpected success'; exception when insufficient_privilege then null;end;
 begin perform public.mutate_goal((select val::uuid from p3 where key='event'),'edit',(select val::uuid from p3 where key='personal'),null,'No');raise exception 'unexpected success'; exception when insufficient_privilege then null;end;
end $$;
select public.save_new_year_letter((select val::uuid from p3 where key='event'),'Private draft',false);
select public.mutate_goal((select val::uuid from p3 where key='event'),'create',null,'personal','Run');
do $$ begin
 for i in 1..29 loop perform public.mutate_goal((select val::uuid from p3 where key='event'),'create',null,'personal','Goal '||i); end loop;
 begin perform public.mutate_goal((select val::uuid from p3 where key='event'),'create',null,'personal','Too many');raise exception 'unexpected success'; exception when sqlstate '22023' then if sqlerrm<>'GOAL_LIMIT' then raise; end if; end;
end $$;
select set_config('request.jwt.claim.sub','33000000-0000-0000-0000-000000000003',true);
select pg_temp.assert_p3((select count(*)=0 from public.goals),'outsider cannot read goals');
select pg_temp.assert_p3((select count(*)=0 from public.new_year_letters),'outsider cannot read letters');
do $$ begin
 begin perform public.mutate_goal((select val::uuid from p3 where key='event'),'create',null,'shared','No');raise exception 'unexpected success'; exception when insufficient_privilege then null;end;
 begin perform public.save_new_year_letter((select val::uuid from p3 where key='event'),'No',true);raise exception 'unexpected success'; exception when insufficient_privilege then null;end;
end $$;
reset role;
alter table public.events disable trigger event_guard;
update public.events set reveal_at=clock_timestamp()-interval '1 second',created_at=clock_timestamp()-interval '1 day' where id=(select val::uuid from p3 where key='event');
alter table public.events enable trigger event_guard;
set local role authenticated;
select set_config('request.jwt.claim.sub','33000000-0000-0000-0000-000000000002',true);
select pg_temp.assert_p3((select count(*)=32 from public.goals),'partner personal visible after reveal');
select pg_temp.assert_p3((select count(*)=2 from public.new_year_letters),'submitted letter visible to recipient after reveal');
do $$ begin
 begin perform public.mutate_goal((select val::uuid from p3 where key='event'),'complete',(select val::uuid from p3 where key='personal'),null,null,null,true);raise exception 'unexpected success'; exception when insufficient_privilege then null;end;
 begin perform public.save_new_year_letter((select val::uuid from p3 where key='event'),'Late',true);raise exception 'unexpected success'; exception when raise_exception then if sqlerrm<>'REVEALED' then raise;end if;end;
end $$;
select set_config('request.jwt.claim.sub','33000000-0000-0000-0000-000000000001',true);
select pg_temp.assert_p3((select count(*)=1 and min(body)='Thank you' from public.new_year_letters),'partner draft remains private after reveal');
select public.mutate_goal((select val::uuid from p3 where key='event'),'delete',(select val::uuid from p3 where key='shared'));
reset role;
set local role anon;
select pg_temp.assert_p3(not has_function_privilege('public.mutate_goal(uuid,text,uuid,text,text,date,boolean)','EXECUTE'),'anonymous goal writes denied');
select pg_temp.assert_p3(not has_table_privilege('public.new_year_letters','SELECT'),'anonymous letter reads denied');
reset role;
rollback;
