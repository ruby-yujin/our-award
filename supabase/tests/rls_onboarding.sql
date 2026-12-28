-- Test on an isolated LOCAL database only. Everything rolls back.
-- psql -v ON_ERROR_STOP=1 "$LOCAL_DB_URL" -f supabase/tests/rls_onboarding.sql
begin;
create function pg_temp.assert_true(ok boolean, label text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'FAIL: %',label; end if; end; $$;
insert into auth.users(id,email) values
 ('10000000-0000-0000-0000-000000000001','awards-test-a@example.invalid'),
 ('10000000-0000-0000-0000-000000000002','awards-test-b@example.invalid'),
 ('10000000-0000-0000-0000-000000000003','awards-test-c@example.invalid'),
 ('10000000-0000-0000-0000-000000000004','awards-test-d@example.invalid');
create temporary table test_ctx (key text primary key, value text);
grant select,insert,update on test_ctx to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',true);
select public.bootstrap_profile('A');
insert into test_ctx values('cid',public.create_couple('A+B')::text);
insert into test_ctx select 'token',token from public.issue_invite((select value::uuid from test_ctx where key='cid'));
select pg_temp.assert_true((select count(*)=1 from public.couple_members),'creator is only member before invite');
select pg_temp.assert_true(not has_table_privilege('public.couple_invites','SELECT'),'invite digests not readable');
select pg_temp.assert_true(not has_table_privilege('public.events','UPDATE'),'no direct reveal time changes');
select pg_temp.assert_true(not has_table_privilege('public.award_entries','INSERT'),'no direct award writes');
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000002',true);
select public.bootstrap_profile('B');
select pg_temp.assert_true((select status='OK' from public.accept_invite((select value from test_ctx where key='token'))),'partner joins');
select pg_temp.assert_true((select count(*)=2 from public.couple_members),'two slots');
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000003',true);
select public.bootstrap_profile('C');
select pg_temp.assert_true((select count(*)=0 from public.couples),'outsider cannot see couple');
select pg_temp.assert_true((select status='INVITE_INVALID' from public.accept_invite((select value from test_ctx where key='token'))),'used invite rejected');
insert into test_ctx values('other',public.create_couple('C only')::text);
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000004',true);
select public.bootstrap_profile('D');
do $$ begin
 for i in 1..10 loop
  perform pg_temp.assert_true((select status='INVITE_INVALID' from public.accept_invite('WRONG')),'invalid attempts counted');
 end loop;
 perform pg_temp.assert_true((select status='RATE_LIMITED' from public.accept_invite('WRONG')),'rate limit persists');
end $$;
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',true);
insert into test_ctx values('future',public.create_event((select value::uuid from test_ctx where key='cid'),2026,'Our Awards',clock_timestamp()+interval '1 day','Asia/Seoul')::text);
-- Only the migration owner seeds fixture rows; the app cannot alter timing or submit directly.
reset role;
insert into public.events(id,couple_id,season_year,name,reveal_at,created_at)
 values('20000000-0000-0000-0000-000000000001',(select value::uuid from test_ctx where key='cid'),2027,'Revealed',now(),now()-interval '1 day');
insert into public.award_submissions(id,event_id,couple_id,author_id,category_key,state,submitted_at)
 values
 ('30000000-0000-0000-0000-000000000001',(select value::uuid from test_ctx where key='future'),(select value::uuid from test_ctx where key='cid'),'10000000-0000-0000-0000-000000000002','funny','submitted',now()),
 ('30000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000001',(select value::uuid from test_ctx where key='cid'),'10000000-0000-0000-0000-000000000002','funny','submitted',now()-interval '1 hour'),
 ('30000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000001',(select value::uuid from test_ctx where key='cid'),'10000000-0000-0000-0000-000000000002','gratitude','draft',null);
insert into public.award_entries(id,submission_id,rank,title,reason,image_ready) values
 ('40000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001',1,'before secret','test',true),
 ('40000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000002',1,'revealed','test',true),
 ('40000000-0000-0000-0000-000000000003','30000000-0000-0000-0000-000000000003',1,'draft secret','test',true);
insert into storage.objects(bucket_id,name)
 select 'our-awards-media','award/'||submission_id||'/'||id||'.webp' from public.award_entries;
insert into public.album_items(id,event_id,couple_id,author_id,title,image_ready) values
 ('50000000-0000-0000-0000-000000000001',(select value::uuid from test_ctx where key='future'),(select value::uuid from test_ctx where key='cid'),'10000000-0000-0000-0000-000000000002','shared photo',true);
insert into storage.objects(bucket_id,name)
 select 'our-awards-media','album/'||couple_id||'/'||id||'.webp' from public.album_items;
insert into public.goals(event_id,couple_id,author_id,kind,title) values
 ((select value::uuid from test_ctx where key='future'),(select value::uuid from test_ctx where key='cid'),'10000000-0000-0000-0000-000000000002','shared','shared goal'),
 ((select value::uuid from test_ctx where key='future'),(select value::uuid from test_ctx where key='cid'),'10000000-0000-0000-0000-000000000002','personal','personal secret');
-- Deliberately overly permissive policy to test the restrictive guard against OR-combination.
create policy test_broad_storage_read on storage.objects for select to authenticated,anon using (true);
set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',true);
select pg_temp.assert_true((select count(*)=1 and min(title)='revealed' from public.award_entries),'only submitted entry at exact reveal is visible');
select pg_temp.assert_true((select count(*)=2 from storage.objects where bucket_id='our-awards-media'),'only revealed and shared album images');
select pg_temp.assert_true((select count(*)=1 and min(title)='shared goal' from public.goals),'personal goal hidden before reveal');
select pg_temp.assert_true((select count(*)=1 from public.album_items),'album shared immediately');
select pg_temp.assert_true((select partner_done=1 and own_done=0 from public.event_progress((select value::uuid from test_ctx where key='future'))),'count only progress');
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000002',true);
select pg_temp.assert_true((select count(*)=3 from public.award_entries),'author reads own draft and submitted entries');
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000003',true);
select pg_temp.assert_true((select count(*)=0 from public.award_entries),'outsider cannot read entries');
select pg_temp.assert_true((select count(*)=0 from public.events),'outsider cannot read events');
select pg_temp.assert_true((select count(*)=0 from public.album_items),'outsider cannot read album');
select pg_temp.assert_true((select count(*)=0 from public.goals),'outsider cannot read goals');
select pg_temp.assert_true((select count(*)=0 from public.event_progress((select value::uuid from test_ctx where key='future'))),'outsider cannot read progress');
select pg_temp.assert_true((select count(*)=0 from storage.objects where bucket_id='our-awards-media'),'outsider cannot read storage even with broad policy');
reset role;
set local role anon;
select pg_temp.assert_true(not has_function_privilege('public.create_couple(text)','EXECUTE'),'anon cannot invoke write RPC');
select pg_temp.assert_true((select count(*)=0 from storage.objects where bucket_id='our-awards-media'),'anon cannot read storage even with broad policy');
reset role;
rollback;
