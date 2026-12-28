-- OUR AWARDS v1.0: Supabase/PostgreSQL schema + read-side RLS design draft
-- NOT deployed or executed against a live Supabase instance.
-- Review/test in local Supabase before using. Write RPCs/validated media handlers
-- are intentionally not implemented yet; clients do not receive direct write grants.
-- Run on a fresh isolated project, as migration owner with intended table permissions.
begin;
create schema if not exists app_private;
revoke all on schema app_private from public;
grant usage on schema app_private to authenticated;

create type public.submission_state as enum ('draft','submitted');
create type public.goal_kind as enum ('shared','personal');

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(btrim(nickname)) between 1 and 40),
  created_at timestamptz not null default now()
);
create table public.couples (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  created_by uuid not null references public.profiles(user_id) on delete restrict,
  created_at timestamptz not null default now()
);
create table public.couple_members (
  couple_id uuid not null references public.couples(id) on delete cascade,
  user_id uuid not null references public.profiles(user_id) on delete restrict,
  slot smallint not null check (slot in (1,2)),
  joined_at timestamptz not null default now(),
  primary key (couple_id,user_id),
  unique (couple_id,slot),
  unique (user_id)
);
-- MVP uses a single active membership per user; archive/unpair lifecycle is a later RPC.
create table public.couple_invites (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  issued_by uuid not null,
  token_digest bytea not null unique,
  code_digest bytea not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  revoked_at timestamptz,
  foreign key (couple_id,issued_by) references public.couple_members(couple_id,user_id),
  check (expires_at > created_at and expires_at <= created_at + interval '24 hours')
);
create unique index active_code_digest on public.couple_invites(code_digest)
  where consumed_at is null and revoked_at is null;
-- Expired records must be revoked before reissuing a reused code.
create index invites_couple_idx on public.couple_invites(couple_id);
create table public.events (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  season_year smallint not null check (season_year between 2026 and 2200),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  reveal_at timestamptz not null,
  timezone text not null default 'Asia/Seoul',
  created_at timestamptz not null default now(),
  check (reveal_at > created_at),
  unique(couple_id,season_year),
  unique(id,couple_id)
);
-- Validate timezone via pg_timezone_names in event-creation RPC.
-- Guard invariant: once created, reveal timestamp and season/couple identity are immutable.
create function app_private.guard_event_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.reveal_at is distinct from old.reveal_at or
     new.couple_id is distinct from old.couple_id or
     new.season_year is distinct from old.season_year or
     new.timezone is distinct from old.timezone then
    raise exception 'event scheduling and identity are immutable';
  end if;
  return new;
end; $$;
create trigger event_guard before update on public.events
  for each row execute function app_private.guard_event_update();

create table public.award_categories (
  key text primary key,
  label text not null,
  sort_order smallint not null unique check(sort_order between 1 and 4)
);
insert into public.award_categories(key,label,sort_order) values
 ('funny','올해의 웃긴 순간',1),('admiration','올해의 반한 순간',2),
 ('gratitude','올해의 고마운 순간',3),('happiness','올해의 행복한 순간',4);

create table public.award_submissions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null,
  couple_id uuid not null,
  author_id uuid not null,
  category_key text not null references public.award_categories(key),
  state public.submission_state not null default 'draft',
  submitted_at timestamptz,
  updated_at timestamptz not null default now(),
  foreign key(event_id,couple_id) references public.events(id,couple_id) on delete cascade,
  foreign key(couple_id,author_id) references public.couple_members(couple_id,user_id) on delete restrict,
  unique(event_id,author_id,category_key),
  check ((state='submitted' and submitted_at is not null) or
         (state='draft' and submitted_at is null))
);
create index award_submissions_event_author_idx on public.award_submissions(event_id,author_id);
create table public.award_entries (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.award_submissions(id) on delete cascade,
  rank smallint not null check(rank between 1 and 3),
  title text not null default '' check(char_length(title) <= 80),
  reason text not null default '' check(char_length(reason) <= 300),
  image_ready boolean not null default false,
  updated_at timestamptz not null default now(),
  unique(submission_id,rank)
);
-- Object path derived by server: award/<submission_id>/<id>.webp
-- Draft may have empty title/reason. Submit RPC MUST check all 3 ranks, nonblank
-- title+reason, no pending image processing; transaction locks the event/submission.
-- After reveal, application write RPCs deny award edits including images.
-- Editing a submitted entry before reveal sets its submission to draft atomically.
create table public.album_items (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null,
  couple_id uuid not null,
  author_id uuid not null,
  title text not null check(char_length(btrim(title)) between 1 and 80),
  memory_date date,
  image_ready boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key(event_id,couple_id) references public.events(id,couple_id) on delete cascade,
  foreign key(couple_id,author_id) references public.couple_members(couple_id,user_id) on delete restrict
);
-- Object path: album/<couple_id>/<id>.webp
create index album_event_date_idx on public.album_items(event_id,memory_date desc,created_at desc);
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null,
  couple_id uuid not null,
  author_id uuid not null,
  kind public.goal_kind not null,
  title text not null check(char_length(btrim(title)) between 1 and 100),
  target_date date,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key(event_id,couple_id) references public.events(id,couple_id) on delete cascade,
  foreign key(couple_id,author_id) references public.couple_members(couple_id,user_id) on delete restrict
);
create index goals_event_kind_idx on public.goals(event_id,kind);
-- Goal year is event.season_year + 1 (not client-supplied).

-- Security-definer helpers are in a non-exposed schema, use explicit schema names,
-- and always derive caller ID from auth.uid(). Never accept caller identity as parameter.
-- These must be owned by a trusted migration owner who can read their tables to avoid RLS recursion.
create function app_private.is_member(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
 select exists (
   select 1 from public.couple_members m
   where m.couple_id=cid and m.user_id=(select auth.uid())
 );
$$;
create function app_private.can_read_profile(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
 select (uid=(select auth.uid())) or exists(
   select 1 from public.couple_members a
   join public.couple_members b on a.couple_id=b.couple_id
   where a.user_id=(select auth.uid()) and b.user_id=uid
 );
$$;
create function app_private.can_read_submission(sid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(
   select 1 from public.award_submissions s
   join public.events e on e.id=s.event_id and e.couple_id=s.couple_id
   where s.id=sid and app_private.is_member(s.couple_id)
   and (s.author_id=(select auth.uid()) or
      (s.state='submitted' and e.reveal_at<=now()))
 );
$$;
create function app_private.event_revealed(eid uuid,cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.events e
   where e.id=eid and e.couple_id=cid and app_private.is_member(cid) and e.reveal_at<=now());
$$;
create function app_private.can_read_object(object_name text) returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(
   select 1 from public.award_entries a
   join public.award_submissions s on s.id=a.submission_id
   where object_name='award/'||s.id::text||'/'||a.id::text||'.webp'
   and a.image_ready and app_private.can_read_submission(s.id)
 ) or exists(
   select 1 from public.album_items a
   where object_name='album/'||a.couple_id::text||'/'||a.id::text||'.webp'
   and a.image_ready and app_private.is_member(a.couple_id)
 );
$$;
revoke all on all functions in schema app_private from public, anon;
grant execute on function app_private.is_member(uuid),app_private.can_read_profile(uuid),
 app_private.can_read_submission(uuid),app_private.event_revealed(uuid,uuid),
 app_private.can_read_object(text) to authenticated;

alter table public.profiles enable row level security;
alter table public.couples enable row level security;
alter table public.couple_members enable row level security;
alter table public.couple_invites enable row level security;
alter table public.events enable row level security;
alter table public.award_categories enable row level security;
alter table public.award_submissions enable row level security;
alter table public.award_entries enable row level security;
alter table public.album_items enable row level security;
alter table public.goals enable row level security;

-- No public or anonymous reads. Explicitly revoke defaults.
revoke all on public.profiles,public.couples,public.couple_members,public.couple_invites,
 public.events,public.award_categories,public.award_submissions,public.award_entries,
 public.album_items,public.goals from public,anon,authenticated;
grant select on public.profiles,public.couples,public.couple_members,public.events,
 public.award_categories,public.award_submissions,public.award_entries,
 public.album_items,public.goals to authenticated;
-- couple_invites deliberately receives no direct grant/policy.
create policy profiles_read on public.profiles for select to authenticated
  using (app_private.can_read_profile(user_id));
create policy couples_read on public.couples for select to authenticated
  using (app_private.is_member(id));
create policy members_read on public.couple_members for select to authenticated
  using (app_private.is_member(couple_id));
create policy events_read on public.events for select to authenticated
  using (app_private.is_member(couple_id));
create policy categories_read on public.award_categories for select to authenticated
  using (true);
create policy submission_read on public.award_submissions for select to authenticated
  using (app_private.can_read_submission(id));
create policy entries_read on public.award_entries for select to authenticated
  using (app_private.can_read_submission(submission_id));
create policy album_read on public.album_items for select to authenticated
  using (app_private.is_member(couple_id) and (image_ready or author_id=(select auth.uid())));
create policy goals_read on public.goals for select to authenticated
  using (app_private.is_member(couple_id) and
    (kind='shared' or author_id=(select auth.uid()) or app_private.event_revealed(event_id,couple_id)));

-- Safe progress RPC: returns counts only, does not return partner submission identifiers or text.
-- Use SQL owner with bypass of source read RLS, but exact membership check before aggregate.
create function public.event_progress(p_event_id uuid)
returns table(server_now timestamptz, reveal_at timestamptz, own_done integer, partner_done integer)
language sql stable security definer set search_path = '' as $$
 select now(), e.reveal_at,
  (count(s.id) filter(where s.author_id=(select auth.uid())))::integer,
  (count(s.id) filter(where s.author_id<>(select auth.uid())))::integer
 from public.events e
 left join public.award_submissions s on s.event_id=e.id and s.state='submitted'
 where e.id=p_event_id and app_private.is_member(e.couple_id)
 group by e.id,e.reveal_at;
$$;
revoke all on function public.event_progress(uuid) from public,anon;
grant execute on function public.event_progress(uuid) to authenticated;

-- Storage bucket: private, sanitized WebP only, size cap after re-encoding.
-- User's original file allowance is 10MB, server validates and compresses.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('our-awards-media','our-awards-media',false,3145728,array['image/webp'])
 on conflict(id) do nothing;
-- Add no direct INSERT/UPDATE/DELETE policies: upload and cleanup are server-only.
-- In an existing project audit preexisting permissive policies on storage.objects,
-- because PostgreSQL combines permissive policies with OR.
create policy our_awards_objects_read on storage.objects for select to authenticated
 using (bucket_id='our-awards-media' and app_private.can_read_object(name));

-- REQUIRED BEFORE APP USE:
-- 1. Implement/write RPCs: bootstrap_profile, create_couple, issue_invite, accept_invite,
--    create_event, save_entry, submit_category, reserve/finalize/delete_media, album/goal CRUD.
--    Revoke default public EXECUTE; explicit auth.uid() membership validation per operation.
-- 2. Lock couple+invite inside join transaction; verify expiry/hash, consume once, slot2 only, rate limit.
-- 3. Enforce write deadline using server clock and DB transaction; do not allow user-controlled clocks,
--    direct changes to state or submitted_at, changing row identity, media-ready flags or reveal_at.
-- 4. Validate exactly 3 ranks with nonempty fields when submitting; keep photo paths confined to rows.
-- 5. Server upload validates actual binary + size, strips EXIF, WebP encodes, and finalizes row only
--    after successful write. Revalidate author/deadline before finalizing. Delete unlinked objects.
-- 6. Account unlink/delete + shared-data handling, user consent and operational policies.
-- 7. Test RLS on direct Data API and Storage endpoints as three authenticated identities;
--    verify 1 second before reveal, at/after, and cross-tenant / stale URL / expired invite.
-- 8. Add quota enforcement, RPC unit/integration tests, error handling, and audit before deployment.
-- No write grants are present by design; the schema is fail-closed but not a functional backend yet.
commit;
