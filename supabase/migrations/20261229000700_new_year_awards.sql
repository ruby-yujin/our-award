begin;
-- One additional award per author per event. No changes to existing goals or letters.
create table public.new_year_awards (
 id uuid primary key default gen_random_uuid(),
 event_id uuid not null,
 couple_id uuid not null,
 author_id uuid not null,
 title text not null default '' check(char_length(title)<=80),
 recipient text not null default '' check(char_length(recipient)<=40),
 speech text not null default '' check(char_length(speech)<=300),
 image_path text unique,
 state public.submission_state not null default 'draft',
 submitted_at timestamptz,
 updated_at timestamptz not null default now(),
 foreign key(event_id,couple_id) references public.events(id,couple_id) on delete cascade,
 foreign key(couple_id,author_id) references public.couple_members(couple_id,user_id),
 unique(event_id,author_id),
 check((state='draft' and submitted_at is null) or
 (state='submitted' and submitted_at is not null and title ~ '[^[:space:]]' and recipient ~ '[^[:space:]]' and speech ~ '[^[:space:]]'))
);
alter table public.new_year_awards enable row level security;
revoke all on public.new_year_awards from public,anon,authenticated;
grant select on public.new_year_awards to authenticated;
create policy new_year_awards_read on public.new_year_awards for select to authenticated
using (app_private.is_member(couple_id) and (author_id=(select auth.uid()) or (state='submitted' and app_private.event_revealed(event_id,couple_id))));

-- Extend the existing private media policy, keeping the award and album rules intact.
create or replace function app_private.can_read_object(object_name text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(
   select 1 from public.award_entries a join public.award_submissions s on s.id=a.submission_id
   where object_name=coalesce(a.image_path,'award/'||s.id::text||'/'||a.id::text||'.webp')
   and a.image_ready and app_private.can_read_submission(s.id)
 ) or exists(
   select 1 from public.album_items a where object_name='album/'||a.couple_id::text||'/'||a.id::text||'.webp'
   and a.image_ready and app_private.is_member(a.couple_id)
 ) or exists(
   select 1 from public.new_year_awards a where object_name=a.image_path and app_private.is_member(a.couple_id)
   and (a.author_id=(select auth.uid()) or (a.state='submitted' and app_private.event_revealed(a.event_id,a.couple_id)))
 );
$$;

create function public.save_new_year_award(p_event_id uuid,p_title text,p_recipient text,p_speech text,p_submit boolean,p_image_action text default 'keep',p_image_path text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); ev public.events%rowtype; result_id uuid; prefix text;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
 select * into ev from public.events e where e.id=p_event_id and app_private.is_member(e.couple_id) for update;
 if not found then raise exception 'NOT_MEMBER' using errcode='42501'; end if;
 if ev.reveal_at<=clock_timestamp() then raise exception 'REVEALED'; end if;
 if p_title is null or p_recipient is null or p_speech is null or p_submit is null
   or char_length(btrim(p_title))>80 or char_length(btrim(p_recipient))>40 or char_length(btrim(p_speech))>300
   or p_image_action is null or p_image_action not in ('keep','remove','replace')
   then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
 if p_submit and (p_title !~ '[^[:space:]]' or p_recipient !~ '[^[:space:]]' or p_speech !~ '[^[:space:]]')
   then raise exception 'INCOMPLETE' using errcode='22023'; end if;
 if p_image_action='replace' then
   prefix:='new-year-award/'||ev.id::text||'/'||uid::text||'/';
   if p_image_path is null or left(p_image_path,length(prefix))<>prefix
     or substring(p_image_path from length(prefix)+1) !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$'
     or not exists(select 1 from storage.objects o where o.bucket_id='our-awards-media' and o.name=p_image_path)
   then raise exception 'INVALID_IMAGE' using errcode='22023'; end if;
 elsif p_image_path is not null then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
 insert into public.new_year_awards(event_id,couple_id,author_id,title,recipient,speech,image_path,state,submitted_at)
 values(ev.id,ev.couple_id,uid,btrim(p_title),btrim(p_recipient),btrim(p_speech),p_image_path,
 case when p_submit then 'submitted'::public.submission_state else 'draft'::public.submission_state end,
 case when p_submit then clock_timestamp() else null end)
 on conflict(event_id,author_id) do update set title=excluded.title,recipient=excluded.recipient,speech=excluded.speech,
 image_path=case when p_image_action='keep' then new_year_awards.image_path else excluded.image_path end,
 state=excluded.state,submitted_at=excluded.submitted_at,updated_at=clock_timestamp()
 returning id into result_id;
 if ev.reveal_at<=clock_timestamp() then raise exception 'REVEALED'; end if;
 return result_id;
end; $$;
revoke all on function public.save_new_year_award(uuid,text,text,text,boolean,text,text) from public,anon,authenticated;
grant execute on function public.save_new_year_award(uuid,text,text,text,boolean,text,text) to authenticated;
commit;
