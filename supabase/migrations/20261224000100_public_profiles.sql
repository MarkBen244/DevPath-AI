-- Opt-in public profiles.
-- A learner who publishes chooses a handle and a display name; nothing else is stored here.
-- The public view is built live from their saved progress by public_profile(), which returns only
-- skills marked Demonstrated with an https evidence link and completed projects with a link.
-- Notes, reflections, email and every other field stay private.

create table if not exists public.public_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$'),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.public_profiles enable row level security;

-- Owners manage their own row. There is no public select policy: visitors read through public_profile().
drop policy if exists "Owners read their public profile" on public.public_profiles;
create policy "Owners read their public profile" on public.public_profiles
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Owners create their public profile" on public.public_profiles;
create policy "Owners create their public profile" on public.public_profiles
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Owners update their public profile" on public.public_profiles;
create policy "Owners update their public profile" on public.public_profiles
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "Owners delete their public profile" on public.public_profiles;
create policy "Owners delete their public profile" on public.public_profiles
  for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.public_profiles from anon;
grant select, insert, update, delete on public.public_profiles to authenticated;

create or replace function public.public_profiles_touch()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists public_profiles_touch on public.public_profiles;
create trigger public_profiles_touch before update on public.public_profiles
  for each row execute function public.public_profiles_touch();

-- The public view of one profile, or null when the handle is not published.
create or replace function public.public_profile(p_handle text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'handle', pp.handle,
    'name', pp.display_name,
    'targetCareer', left(coalesce(ls.profile ->> 'targetCareer', ''), 40),
    'since', to_char(pp.created_at, 'YYYY-MM-DD'),
    'updated', to_char(greatest(pp.updated_at, coalesce(ls.updated_at, pp.updated_at)), 'YYYY-MM-DD'),
    'skills', coalesce((
      select jsonb_agg(jsonb_build_object('name', s.key, 'evidence', s.value ->> 'evidence') order by s.key)
      from jsonb_each(case when jsonb_typeof(ls.progress -> 'skills') = 'object' then ls.progress -> 'skills' else '{}'::jsonb end) s
      where jsonb_typeof(s.value) = 'object'
        and s.value ->> 'status' = 'demonstrated'
        and s.value ->> 'evidence' ~ '^https://[^\s<>"]{4,}$'
        and char_length(s.value ->> 'evidence') <= 500
        and char_length(s.key) <= 80
    ), '[]'::jsonb),
    'projects', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.key,
        'repository', case when p.value ->> 'repository' ~ '^https://[^\s<>"]{4,}$' and char_length(p.value ->> 'repository') <= 500 then p.value ->> 'repository' else '' end,
        'deployment', case when p.value ->> 'deployment' ~ '^https://[^\s<>"]{4,}$' and char_length(p.value ->> 'deployment') <= 500 then p.value ->> 'deployment' else '' end
      ) order by p.key)
      from jsonb_each(case when jsonb_typeof(ls.progress -> 'projects') = 'object' then ls.progress -> 'projects' else '{}'::jsonb end) p
      where jsonb_typeof(p.value) = 'object'
        and p.value ->> 'status' = 'completed'
        and char_length(p.key) <= 80
        and (p.value ->> 'repository' ~ '^https://[^\s<>"]{4,}$' or p.value ->> 'deployment' ~ '^https://[^\s<>"]{4,}$')
    ), '[]'::jsonb)
  )
  from public.public_profiles pp
  left join public.learner_state ls on ls.user_id = pp.user_id
  where pp.handle = lower(btrim(p_handle));
$$;
revoke all on function public.public_profile(text) from public;
grant execute on function public.public_profile(text) to anon, authenticated;

-- A shields.io endpoint badge: https://img.shields.io/endpoint?url=<rest url>/rpc/profile_badge?h=<handle>&apikey=<publishable key>
create or replace function public.profile_badge(h text)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'schemaVersion', 1,
    'label', 'DevPath',
    'message', case
      when p is null then 'profile not found'
      when jsonb_array_length(p -> 'skills') = 1 then '1 skill proven'
      else jsonb_array_length(p -> 'skills') || ' skills proven'
    end,
    'color', case when p is null then 'lightgrey' else '2f5d3a' end,
    'labelColor', '1f3a2b',
    'cacheSeconds', 3600
  )
  from (select public.public_profile(h) as p) x;
$$;
revoke all on function public.profile_badge(text) from public;
grant execute on function public.profile_badge(text) to anon, authenticated;
