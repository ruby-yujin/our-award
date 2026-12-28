begin;
-- One certificate per giver, season and category (four regular + one special).
-- Keep the unused album table and existing P1 records intact.
create table public.award_certificates (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null,
  couple_id uuid not null,
  author_id uuid not null,
  recipient_id uuid not null,
  category_key text not null check (category_key in ('funny','admiration','gratitude','happiness','special')),
  entry_id uuid references public.award_entries(id) on delete cascade,
  source_updated_at timestamptz,
  award_title text not null check (char_length(btrim(award_title)) between 1 and 80),
  source_title text check (char_length(source_title)<=80),
  message text not null check (char_length(btrim(message)) between 1 and 300),
  giver_name text not null check (char_length(giver_name) between 1 and 40),
  recipient_name text not null check (char_length(recipient_name) between 1 and 40),
  updated_at timestamptz not null default now(),
  foreign key(event_id,couple_id) references public.events(id,couple_id) on delete cascade,
  foreign key(couple_id,author_id) references public.couple_members(couple_id,user_id),
  foreign key(couple_id,recipient_id) references public.couple_members(couple_id,user_id),
  unique(event_id,author_id,category_key),
  check(author_id<>recipient_id),
  check ((category_key='special' and entry_id is null and source_updated_at is null and source_title is null)
      or (category_key<>'special' and entry_id is not null and source_updated_at is not null and source_title is not null))
);
alter table public.award_certificates enable row level security;
revoke all on public.award_certificates from public,anon,authenticated;
grant select on public.award_certificates to authenticated;
-- A P1 edit invalidates the old selection; the giver can see it and re-save.
-- The recipient only sees current, submitted selections after reveal.
create policy certificates_read on public.award_certificates for select to authenticated
using (app_private.is_member(couple_id) and (
  author_id=(select auth.uid()) or (
    recipient_id=(select auth.uid()) and app_private.event_revealed(event_id,couple_id)
    and (category_key='special' or exists(
      select 1 from public.award_entries a join public.award_submissions s on a.submission_id=s.id
      where a.id=award_certificates.entry_id and a.updated_at=award_certificates.source_updated_at
      and s.event_id=award_certificates.event_id and s.author_id=award_certificates.author_id
      and s.category_key=award_certificates.category_key and s.state='submitted'
    ))
  )
));
create function public.save_award_certificate(p_event_id uuid,p_category_key text,p_entry_id uuid,
  p_source_updated_at timestamptz,p_title text,p_message text)
returns uuid language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); ev public.events%rowtype; partner uuid; giver text; recipient text;
  source public.award_entries%rowtype; cert_id uuid; title_value text;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
 -- Same event lock as P1 writes prevents concurrent source changes during certificate creation.
 select * into ev from public.events e where e.id=p_event_id and app_private.is_member(e.couple_id) for update;
 if not found then raise exception 'NOT_MEMBER' using errcode='42501'; end if;
 select m.user_id,p.nickname into partner,recipient from public.couple_members m
 join public.profiles p on p.user_id=m.user_id where m.couple_id=ev.couple_id and m.user_id<>uid;
 if partner is null then raise exception 'PARTNER_REQUIRED' using errcode='22023'; end if;
 select nickname into giver from public.profiles where user_id=uid;
 if p_category_key is null or p_category_key not in ('funny','admiration','gratitude','happiness','special')
 or p_message is null or p_message !~ '[^[:space:]]' or char_length(btrim(p_message))>300
 then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
 if p_category_key='special' then
   if p_entry_id is not null or p_source_updated_at is not null or p_title is null or p_title !~ '[^[:space:]]'
   or char_length(btrim(p_title))>80 then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
   title_value:=btrim(p_title);
 else
   select a.* into source from public.award_entries a join public.award_submissions s on s.id=a.submission_id
   where a.id=p_entry_id and s.event_id=ev.id and s.couple_id=ev.couple_id and s.author_id=uid
   and s.category_key=p_category_key and s.state='submitted' and a.updated_at=p_source_updated_at;
   if not found then raise exception 'INVALID_SOURCE' using errcode='22023'; end if;
   title_value:=case p_category_key when 'funny' then '올해의 웃음상' when 'admiration' then '올해의 비주얼상'
     when 'gratitude' then '올해의 감사상' when 'happiness' then '올해의 행복상' end;
 end if;
 insert into public.award_certificates(event_id,couple_id,author_id,recipient_id,category_key,entry_id,
   source_updated_at,award_title,source_title,message,giver_name,recipient_name)
 values(ev.id,ev.couple_id,uid,partner,p_category_key,source.id,source.updated_at,title_value,source.title,
   btrim(p_message),giver,recipient)
 on conflict(event_id,author_id,category_key) do update set entry_id=excluded.entry_id,
   source_updated_at=excluded.source_updated_at,award_title=excluded.award_title,source_title=excluded.source_title,
   message=excluded.message,giver_name=excluded.giver_name,recipient_name=excluded.recipient_name,
   updated_at=clock_timestamp()
 returning id into cert_id;
 return cert_id;
end; $$;
revoke all on function public.save_award_certificate(uuid,text,uuid,timestamptz,text,text) from public,anon,authenticated;
grant execute on function public.save_award_certificate(uuid,text,uuid,timestamptz,text,text) to authenticated;
commit;
