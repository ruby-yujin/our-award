begin;
-- Existing goals table and its RLS read policy are retained.
-- The caller can create goals; shared goals may be edited/completed by either member.
-- Only the creator can delete a goal. Personal goals may only be changed by their author.
create function public.mutate_goal(p_event_id uuid,p_operation text,p_goal_id uuid default null,
  p_kind text default null,p_title text default null,p_target_date date default null,p_completed boolean default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); ev public.events%rowtype; g public.goals%rowtype; result_id uuid;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
 select * into ev from public.events e where e.id=p_event_id and app_private.is_member(e.couple_id) for update;
 if not found then raise exception 'NOT_MEMBER' using errcode='42501'; end if;
 if p_operation is null or p_operation not in ('create','edit','complete','delete') then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
 if p_operation in ('create','edit') then
   if p_title is null or p_title !~ '[^[:space:]]' or char_length(btrim(p_title))>100 then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
   if p_target_date is not null and (extract(year from p_target_date)<>ev.season_year+1 or not isfinite(p_target_date))
     then raise exception 'INVALID_GOAL_YEAR' using errcode='22023'; end if;
 end if;
 if p_operation='create' then
   if p_goal_id is not null or p_kind is null or p_kind not in ('shared','personal') then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
   if (select count(*) from public.goals x where x.event_id=ev.id and x.kind::text=p_kind and (p_kind='shared' or x.author_id=uid))>=30
     then raise exception 'GOAL_LIMIT' using errcode='22023'; end if;
   insert into public.goals(event_id,couple_id,author_id,kind,title,target_date)
     values(ev.id,ev.couple_id,uid,p_kind::public.goal_kind,btrim(p_title),p_target_date) returning id into result_id;
   return result_id;
 end if;
 select * into g from public.goals x where x.id=p_goal_id and x.event_id=ev.id and x.couple_id=ev.couple_id
   and (x.author_id=uid or (x.kind='shared' and p_operation<>'delete'));
 if not found then raise exception 'NOT_ALLOWED' using errcode='42501'; end if;
 if p_operation='edit' then
   update public.goals set title=btrim(p_title),target_date=p_target_date where id=g.id;
 elsif p_operation='complete' then
   if p_completed is null then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
   update public.goals set completed_at=case when p_completed then coalesce(g.completed_at,clock_timestamp()) else null end where id=g.id;
 else
   delete from public.goals where id=g.id;
 end if;
 return g.id;
end; $$;
revoke all on function public.mutate_goal(uuid,text,uuid,text,text,date,boolean) from public,anon,authenticated;
grant execute on function public.mutate_goal(uuid,text,uuid,text,text,date,boolean) to authenticated;

-- One letter per author/event; drafts remain private even after reveal.
create table public.new_year_letters (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null,
  couple_id uuid not null,
  author_id uuid not null,
  recipient_id uuid not null,
  body text not null check(char_length(body)<=600),
  state public.submission_state not null default 'draft',
  submitted_at timestamptz,
  updated_at timestamptz not null default now(),
  foreign key(event_id,couple_id) references public.events(id,couple_id) on delete cascade,
  foreign key(couple_id,author_id) references public.couple_members(couple_id,user_id),
  foreign key(couple_id,recipient_id) references public.couple_members(couple_id,user_id),
  unique(event_id,author_id),
  check(author_id<>recipient_id),
  check((state='draft' and submitted_at is null) or (state='submitted' and submitted_at is not null and body ~ '[^[:space:]]'))
);
alter table public.new_year_letters enable row level security;
revoke all on public.new_year_letters from public,anon,authenticated;
grant select on public.new_year_letters to authenticated;
create policy new_year_letters_read on public.new_year_letters for select to authenticated
using (app_private.is_member(couple_id) and (
  author_id=(select auth.uid()) or
  (recipient_id=(select auth.uid()) and state='submitted' and app_private.event_revealed(event_id,couple_id))
));

create function public.save_new_year_letter(p_event_id uuid,p_body text,p_submit boolean default false)
returns uuid language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); ev public.events%rowtype; recipient uuid; result_id uuid;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
 select * into ev from public.events e where e.id=p_event_id and app_private.is_member(e.couple_id) for update;
 if not found then raise exception 'NOT_MEMBER' using errcode='42501'; end if;
 if ev.reveal_at<=clock_timestamp() then raise exception 'REVEALED'; end if;
 select m.user_id into recipient from public.couple_members m where m.couple_id=ev.couple_id and m.user_id<>uid;
 if recipient is null then raise exception 'PARTNER_REQUIRED' using errcode='22023'; end if;
 if p_body is null or char_length(p_body)>600 or p_submit is null or (p_submit and p_body !~ '[^[:space:]]')
   then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
 insert into public.new_year_letters(event_id,couple_id,author_id,recipient_id,body,state,submitted_at)
 values(ev.id,ev.couple_id,uid,recipient,btrim(p_body),
   case when p_submit then 'submitted'::public.submission_state else 'draft'::public.submission_state end,
   case when p_submit then clock_timestamp() else null end)
 on conflict(event_id,author_id) do update set body=excluded.body,state=excluded.state,
   submitted_at=excluded.submitted_at,recipient_id=excluded.recipient_id,updated_at=clock_timestamp()
 returning id into result_id;
 if ev.reveal_at<=clock_timestamp() then raise exception 'REVEALED'; end if;
 return result_id;
end; $$;
revoke all on function public.save_new_year_letter(uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.save_new_year_letter(uuid,text,boolean) to authenticated;
commit;
