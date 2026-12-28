begin;
-- Existing long reasons are preserved. The replacement RPC enforces 100 characters
-- on every new save; no existing text is silently truncated.
alter table public.award_entries add column image_path text;
create unique index award_entry_image_path_unique on public.award_entries(image_path) where image_path is not null;
alter table public.award_entries add constraint award_image_path_requires_ready check(image_path is null or image_ready);
create or replace function app_private.can_read_object(object_name text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(
   select 1 from public.award_entries a join public.award_submissions s on s.id=a.submission_id
   where object_name=coalesce(a.image_path,'award/'||s.id::text||'/'||a.id::text||'.webp')
   and a.image_ready and app_private.can_read_submission(s.id)
 ) or exists(
   select 1 from public.album_items a where object_name='album/'||a.couple_id::text||'/'||a.id::text||'.webp'
   and a.image_ready and app_private.is_member(a.couple_id)
 );
$$;
-- The existing RPC is replaced in-place, preserving signature and caller authorization.
create or replace function public.save_award_category(p_event_id uuid,p_category_key text,p_entries jsonb,p_submit boolean default false)
returns uuid language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); ev public.events%rowtype; sid uuid; item jsonb; n integer:=0; v_title text; v_reason text; image_action text; image_path_value text; path_prefix text;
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
   if char_length(v_title)>80 or char_length(v_reason)>100 then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
   image_action:=coalesce(item->>'image_action','keep');
   image_path_value:=item->>'image_path';
   if image_action not in ('keep','remove','replace') then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
   if image_action='replace' then
     path_prefix:='award/'||ev.id::text||'/'||uid::text||'/';
     if image_path_value is null or left(image_path_value,length(path_prefix))<>path_prefix
        or substring(image_path_value from length(path_prefix)+1) !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$'
        or not exists(select 1 from storage.objects o where o.bucket_id='our-awards-media' and o.name=image_path_value)
     then raise exception 'INVALID_IMAGE' using errcode='22023'; end if;
   elsif image_path_value is not null then raise exception 'INVALID_INPUT' using errcode='22023';
   end if;
   if p_submit and (v_title !~ '[^[:space:]]' or v_reason !~ '[^[:space:]]') then raise exception 'INCOMPLETE' using errcode='22023'; end if;
 end loop;
 insert into public.award_submissions(event_id,couple_id,author_id,category_key,state,submitted_at,updated_at)
 values(ev.id,ev.couple_id,uid,p_category_key,'draft',null,clock_timestamp())
 on conflict(event_id,author_id,category_key) do update set state='draft', submitted_at=null, updated_at=clock_timestamp()
 returning id into sid;
 for item in select value from jsonb_array_elements(p_entries) loop
   n:=n+1;
   image_action:=coalesce(item->>'image_action','keep');
   image_path_value:=item->>'image_path';
   insert into public.award_entries(submission_id,rank,title,reason,updated_at)
   values(sid,n,btrim(item->>'title'),btrim(item->>'reason'),clock_timestamp())
   on conflict(submission_id,rank) do update set title=excluded.title,reason=excluded.reason,updated_at=excluded.updated_at;
   if image_action='replace' then
     update public.award_entries set image_path=image_path_value,image_ready=true where submission_id=sid and rank=n;
   elsif image_action='remove' then
     update public.award_entries set image_path=null,image_ready=false where submission_id=sid and rank=n;
   end if;
 end loop;
 -- Storage remains private and direct client writes stay prohibited. Old unreferenced
 -- objects are not visible to any authenticated user; cleanup is a separate operation.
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
