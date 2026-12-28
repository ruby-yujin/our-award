begin;
-- Exactly one atomic write API for a category. All writes use caller identity,
-- membership and the database clock. No direct table write grants are added.
create function public.save_award_category(p_event_id uuid,p_category_key text,p_entries jsonb,p_submit boolean default false)
returns uuid language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); ev public.events%rowtype; sid uuid; item jsonb; n integer:=0; v_title text; v_reason text;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
 select * into ev from public.events e where e.id=p_event_id and app_private.is_member(e.couple_id) for update;
 if not found then raise exception 'NOT_MEMBER' using errcode='42501'; end if;
 if ev.reveal_at<=clock_timestamp() then raise exception 'REVEALED'; end if;
 if p_submit is null or not exists(select 1 from public.award_categories where key=p_category_key)
   or p_entries is null or jsonb_typeof(p_entries)<>'array' then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
 if jsonb_array_length(p_entries)<>3 then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
 -- Validate everything before updating. Array position is rank; client cannot supply an author or rank.
 for item in select value from jsonb_array_elements(p_entries) loop
   if jsonb_typeof(item)<>'object' or jsonb_typeof(item->'title') is distinct from 'string' or jsonb_typeof(item->'reason') is distinct from 'string' then
     raise exception 'INVALID_INPUT' using errcode='22023';
   end if;
   v_title:=btrim(item->>'title'); v_reason:=btrim(item->>'reason');
   if char_length(v_title)>80 or char_length(v_reason)>300 then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
   if p_submit and (v_title !~ '[^[:space:]]' or v_reason !~ '[^[:space:]]') then raise exception 'INCOMPLETE' using errcode='22023'; end if;
 end loop;
 insert into public.award_submissions(event_id,couple_id,author_id,category_key,state,submitted_at,updated_at)
 values(ev.id,ev.couple_id,uid,p_category_key,'draft',null,clock_timestamp())
 on conflict(event_id,author_id,category_key) do update set state='draft', submitted_at=null, updated_at=clock_timestamp()
 returning id into sid;
 for item in select value from jsonb_array_elements(p_entries) loop
   n:=n+1;
   insert into public.award_entries(submission_id,rank,title,reason,updated_at)
   values(sid,n,btrim(item->>'title'),btrim(item->>'reason'),clock_timestamp())
   on conflict(submission_id,rank) do update set title=excluded.title,reason=excluded.reason,updated_at=excluded.updated_at;
 end loop;
 -- P1 has no image processing yet; existing image IDs/flags remain intact.
 if p_submit then
   update public.award_submissions set state='submitted',submitted_at=clock_timestamp(),updated_at=clock_timestamp() where id=sid;
 end if;
 -- If the deadline elapsed during the write, roll the whole transaction back.
 if ev.reveal_at<=clock_timestamp() then raise exception 'REVEALED'; end if;
 return sid;
end; $$;
revoke all on function public.save_award_category(uuid,text,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.save_award_category(uuid,text,jsonb,boolean) to authenticated;
commit;
