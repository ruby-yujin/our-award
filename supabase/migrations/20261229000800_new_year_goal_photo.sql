begin;
-- Separate the new photo-only feature from legacy awards so saving a photo
-- never publishes a previously private text draft.
create table public.new_year_goal_photos (
 id uuid primary key default gen_random_uuid(),
 event_id uuid not null,
 couple_id uuid not null,
 author_id uuid not null,
 image_path text not null unique,
 updated_at timestamptz not null default now(),
 foreign key(event_id,couple_id) references public.events(id,couple_id) on delete cascade,
 foreign key(couple_id,author_id) references public.couple_members(couple_id,user_id),
 unique(event_id,author_id)
);
alter table public.new_year_goal_photos enable row level security;
revoke all on public.new_year_goal_photos from public,anon,authenticated;
grant select on public.new_year_goal_photos to authenticated;
create policy new_year_goal_photos_read on public.new_year_goal_photos for select to authenticated
 using(app_private.is_member(couple_id) and (author_id=(select auth.uid()) or app_private.event_revealed(event_id,couple_id)));

-- Retain the existing author/submission rules for all previous media.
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
 ) or exists(
   select 1 from public.new_year_goal_photos p where object_name=p.image_path and app_private.is_member(p.couple_id)
   and (p.author_id=(select auth.uid()) or app_private.event_revealed(p.event_id,p.couple_id))
 );
$$;

-- Registration continues after the ceremony, independently of locked answers and letters.
create function public.save_new_year_goal_photo(p_event_id uuid,p_image_path text)
returns uuid language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); ev public.events%rowtype; prefix text; result_id uuid;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
 select * into ev from public.events e where e.id=p_event_id and app_private.is_member(e.couple_id) for update;
 if not found then raise exception 'NOT_MEMBER' using errcode='42501'; end if;
 prefix:='new-year-goal/'||ev.id::text||'/'||uid::text||'/';
 if p_image_path is null or left(p_image_path,length(prefix))<>prefix
   or substring(p_image_path from length(prefix)+1) !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$'
   or not exists(select 1 from storage.objects o where o.bucket_id='our-awards-media' and o.name=p_image_path)
 then raise exception 'INVALID_IMAGE' using errcode='22023'; end if;
 insert into public.new_year_goal_photos(event_id,couple_id,author_id,image_path)
 values(ev.id,ev.couple_id,uid,p_image_path)
 on conflict(event_id,author_id) do update set image_path=excluded.image_path,updated_at=clock_timestamp()
 returning id into result_id;
 return result_id;
end; $$;
revoke all on function public.save_new_year_goal_photo(uuid,text) from public,anon,authenticated;
grant execute on function public.save_new_year_goal_photo(uuid,text) to authenticated;
commit;
