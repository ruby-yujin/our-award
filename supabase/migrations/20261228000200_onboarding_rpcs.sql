begin;
-- All mutation entry points run as trusted migration owner; caller identity is auth.uid().
-- No direct table mutation grants are given to authenticated clients.
create table app_private.invite_attempts (
 user_id uuid primary key references auth.users(id) on delete cascade,
 window_start timestamptz not null,
 attempts integer not null check (attempts >= 1)
);
alter table app_private.invite_attempts enable row level security;
revoke all on app_private.invite_attempts from public, anon, authenticated;

create function public.bootstrap_profile(p_nickname text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
 if p_nickname is null or char_length(btrim(p_nickname)) not between 1 and 40 then
   raise exception 'INVALID_INPUT' using errcode = '22023';
 end if;
 insert into public.profiles(user_id,nickname) values(uid,btrim(p_nickname))
 on conflict(user_id) do update set nickname=excluded.nickname;
 return uid;
end; $$;

create function public.create_couple(p_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); cid uuid;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
 if p_name is null or char_length(btrim(p_name)) not between 1 and 60 then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
 perform 1 from public.profiles where user_id=uid for update;
 if not found then raise exception 'PROFILE_REQUIRED'; end if;
 if exists(select 1 from public.couple_members where user_id=uid) then raise exception 'ALREADY_JOINED'; end if;
 insert into public.couples(name,created_by) values(btrim(p_name),uid) returning id into cid;
 insert into public.couple_members(couple_id,user_id,slot) values(cid,uid,1);
 return cid;
end; $$;

create function public.issue_invite(p_couple_id uuid)
returns table(token text, code text, expires_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare uid uuid:=auth.uid(); c public.couples%rowtype; raw_token text; raw_code text;
  expiry timestamptz; issued_at timestamptz; new_id uuid;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
 select * into c from public.couples where id=p_couple_id and created_by=uid for update;
 if not found then raise exception 'NOT_MEMBER' using errcode='42501'; end if;
 if not exists(select 1 from public.couple_members where couple_id=c.id and user_id=uid and slot=1) then raise exception 'NOT_MEMBER' using errcode='42501'; end if;
 if exists(select 1 from public.couple_members where couple_id=c.id and slot=2) then raise exception 'COUPLE_FULL'; end if;
 issued_at:=clock_timestamp();
 -- Bound reissue frequency, including deliberate token churn.
 if exists(select 1 from public.couple_invites i where i.couple_id=c.id and i.created_at>issued_at-interval '10 seconds') then raise exception 'RATE_LIMITED'; end if;
 expiry:=issued_at+interval '24 hours';
 update public.couple_invites set revoked_at=issued_at where couple_id=c.id and revoked_at is null and consumed_at is null;
 for attempt in 1..10 loop
   raw_token:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
   raw_code:=upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
   new_id:=null;
   insert into public.couple_invites (couple_id,issued_by,token_digest,code_digest,created_at,expires_at)
   values(c.id,uid,sha256(convert_to(raw_token,'UTF8')),sha256(convert_to(raw_code,'UTF8')),issued_at,expiry)
   on conflict do nothing returning id into new_id;
   if new_id is not null then return query select raw_token,raw_code,expiry; return; end if;
 end loop;
 raise exception 'INVITE_RETRY';
end; $$;

-- Return failure status rather than throw after counting failed attempts: throwing
-- would roll back the rate-limit record, making brute-force protection ineffective.
create function public.accept_invite(p_secret text)
returns table(status text, couple_id uuid)
language plpgsql security definer set search_path = '' as $$
declare uid uuid:=auth.uid(); attempts_now integer; t timestamptz:=clock_timestamp();
 digest_value bytea; invite public.couple_invites%rowtype; cid uuid; normalized text;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
 insert into app_private.invite_attempts as a(user_id,window_start,attempts)
 values(uid,t,1)
 on conflict(user_id) do update set
   attempts=case when a.window_start<=t-interval '10 minutes' then 1 else least(a.attempts+1,11) end,
   window_start=case when a.window_start<=t-interval '10 minutes' then t else a.window_start end
 returning attempts into attempts_now;
 if attempts_now>10 then return query select 'RATE_LIMITED'::text,null::uuid; return; end if;
 perform 1 from public.profiles where user_id=uid for update;
 if not found then return query select 'PROFILE_REQUIRED'::text,null::uuid; return; end if;
 if exists(select 1 from public.couple_members m where m.user_id=uid) then return query select 'ALREADY_JOINED'::text,null::uuid; return; end if;
 if p_secret is null or char_length(p_secret)>80 then return query select 'INVITE_INVALID'::text,null::uuid; return; end if;
 normalized:=replace(btrim(p_secret),'-','');
 if normalized ~ '^[0-9a-fA-F]{8}$' then
   digest_value:=sha256(convert_to(upper(normalized),'UTF8'));
   select i.* into invite from public.couple_invites i where i.code_digest=digest_value and i.consumed_at is null and i.revoked_at is null;
 elsif normalized ~ '^[0-9a-fA-F]{64}$' then
   digest_value:=sha256(convert_to(lower(normalized),'UTF8'));
   select i.* into invite from public.couple_invites i where i.token_digest=digest_value;
 else return query select 'INVITE_INVALID'::text,null::uuid; return;
 end if;
 if not found then return query select 'INVITE_INVALID'::text,null::uuid; return; end if;
 cid:=invite.couple_id;
 -- Same lock order as issue_invite: couple first, then invite row.
 perform 1 from public.couples c where c.id=cid for update;
 if not found then return query select 'INVITE_INVALID'::text,null::uuid; return; end if;
 select i.* into invite from public.couple_invites i where i.id=invite.id for update;
 if not found or invite.revoked_at is not null or invite.consumed_at is not null or invite.expires_at<=clock_timestamp()
   or invite.issued_by=uid or exists(select 1 from public.couple_members m where m.couple_id=cid and m.slot=2)
 then return query select 'INVITE_INVALID'::text,null::uuid; return; end if;
 insert into public.couple_members(couple_id,user_id,slot) values(cid,uid,2);
 update public.couple_invites i set consumed_at=clock_timestamp() where i.id=invite.id;
 return query select 'OK'::text,cid;
end; $$;

create function public.create_event(p_couple_id uuid,p_season_year integer,p_name text,p_reveal_at timestamptz,p_timezone text default 'Asia/Seoul')
returns uuid language plpgsql security definer set search_path = '' as $$
declare uid uuid:=auth.uid(); eid uuid;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
 perform 1 from public.couples c where c.id=p_couple_id and c.created_by=uid for update;
 if not found or not app_private.is_member(p_couple_id) then raise exception 'NOT_MEMBER' using errcode='42501'; end if;
 if (select count(*) from public.couple_members where couple_id=p_couple_id)<>2 then raise exception 'COUPLE_NOT_READY'; end if;
 if p_season_year is null or p_season_year not between 2026 and 2200 or p_name is null or char_length(btrim(p_name)) not between 1 and 80
    or p_reveal_at is null or not isfinite(p_reveal_at) or p_reveal_at<=clock_timestamp()
    or p_timezone is null or not exists(select 1 from pg_catalog.pg_timezone_names where name=p_timezone)
 then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
 insert into public.events(couple_id,season_year,name,reveal_at,timezone)
 values(p_couple_id,p_season_year,btrim(p_name),p_reveal_at,p_timezone) returning id into eid;
 return eid;
end; $$;

revoke all on function public.bootstrap_profile(text),public.create_couple(text),public.issue_invite(uuid),
 public.accept_invite(text),public.create_event(uuid,integer,text,timestamptz,text) from public,anon,authenticated;
grant execute on function public.bootstrap_profile(text),public.create_couple(text),public.issue_invite(uuid),
 public.accept_invite(text),public.create_event(uuid,integer,text,timestamptz,text) to authenticated;
commit;
