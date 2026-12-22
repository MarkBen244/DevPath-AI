-- First-party, anonymous usage analytics.
--
-- The browser records events (page views, sign-ups, saved skills, …) with a random visitor id kept in
-- localStorage and a random session id. No email, user id, IP address or free text is stored.
-- Anyone may insert events; nobody can read them through the Data API. The owner reads a summary
-- through analytics_report(), which only answers user ids listed in analytics_admins.

create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  visitor_id uuid not null,
  session_id uuid not null,
  name text not null check (name in (
    'session_start', 'page_view', 'sign_up_opened', 'sign_up', 'sign_in', 'local_start',
    'skill_saved', 'evidence_rejected', 'project_saved', 'career_set', 'job_analysis',
    'advisor_asked', 'idea_saved', 'account_deleted'
  )),
  page text check (char_length(page) <= 40),
  detail text check (char_length(detail) <= 80),
  referrer text check (char_length(referrer) <= 100),
  utm_source text check (char_length(utm_source) <= 60),
  device text check (device in ('mobile', 'tablet', 'desktop')),
  signed_in boolean not null default false
);

create index if not exists analytics_events_created_at on public.analytics_events (created_at);
create index if not exists analytics_events_name_created_at on public.analytics_events (name, created_at);

alter table public.analytics_events enable row level security;

-- Insert only, and only the descriptive columns: the server sets id and created_at.
revoke all on public.analytics_events from anon, authenticated, public;
grant insert (visitor_id, session_id, name, page, detail, referrer, utm_source, device, signed_in)
  on public.analytics_events to anon, authenticated;

-- A visitor cannot claim to be signed in without a session, or deny it with one.
drop policy if exists "Anyone can record an event" on public.analytics_events;
create policy "Anyone can record an event"
  on public.analytics_events for insert to anon, authenticated
  with check (signed_in = ((select auth.uid()) is not null));

-- Who may read the report. Add a row by hand (see SUPABASE_SETUP.md); there is no API access.
create table if not exists public.analytics_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.analytics_admins enable row level security;
revoke all on public.analytics_admins from anon, authenticated, public;

-- A summary of the last p_days days (1–365) for the stats page.
create or replace function public.analytics_report(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_since timestamptz;
  v_result jsonb;
begin
  if not exists (select 1 from public.analytics_admins where user_id = (select auth.uid())) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  v_since := date_trunc('day', now()) - make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)) - 1);

  with ev as (
    select * from public.analytics_events where created_at >= v_since
  ),
  days as (
    select generate_series(v_since, date_trunc('day', now()), interval '1 day')::date as day
  ),
  signups as (
    select created_at::date as day, count(*) as n from auth.users where created_at >= v_since group by 1
  ),
  visitor_days as (
    select visitor_id, count(distinct created_at::date) as n from ev group by visitor_id
  )
  select jsonb_build_object(
    'since', v_since,
    'totals', jsonb_build_object(
      'visitors', (select count(distinct visitor_id) from ev),
      'sessions', (select count(distinct session_id) from ev),
      'page_views', (select count(*) from ev where name = 'page_view'),
      'returning', (select count(*) from visitor_days where n >= 2),
      'sign_ups', (select coalesce(sum(n), 0) from signups),
      'accounts', (select count(*) from auth.users)
    ),
    'daily', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'day', d.day,
        'visitors', (select count(distinct visitor_id) from ev where created_at::date = d.day),
        'page_views', (select count(*) from ev where name = 'page_view' and created_at::date = d.day),
        'sign_ups', coalesce((select n from signups where signups.day = d.day), 0)
      ) order by d.day), '[]'::jsonb)
      from days d
    ),
    'sources', (
      select coalesce(jsonb_agg(jsonb_build_object('source', source, 'sessions', n) order by n desc), '[]'::jsonb)
      from (
        select coalesce(nullif(utm_source, ''), nullif(referrer, ''), 'Direct or app') as source, count(*) as n
        from ev where name = 'session_start' group by 1 order by 2 desc limit 12
      ) s
    ),
    'pages', (
      select coalesce(jsonb_agg(jsonb_build_object('page', page, 'views', n, 'visitors', v) order by n desc), '[]'::jsonb)
      from (
        select page, count(*) as n, count(distinct visitor_id) as v
        from ev where name = 'page_view' and page is not null group by 1 order by 2 desc limit 15
      ) p
    ),
    'topics', (
      select coalesce(jsonb_agg(jsonb_build_object('topic', detail, 'views', n) order by n desc), '[]'::jsonb)
      from (
        select detail, count(*) as n
        from ev where name = 'page_view' and page = 'tech' and detail is not null group by 1 order by 2 desc limit 10
      ) t
    ),
    'actions', (
      select coalesce(jsonb_agg(jsonb_build_object('name', name, 'count', n, 'visitors', v) order by n desc), '[]'::jsonb)
      from (
        select name, count(*) as n, count(distinct visitor_id) as v
        from ev where name not in ('page_view', 'session_start') group by 1
      ) a
    ),
    'devices', (
      select coalesce(jsonb_agg(jsonb_build_object('device', device, 'visitors', n) order by n desc), '[]'::jsonb)
      from (
        select coalesce(device, 'unknown') as device, count(distinct visitor_id) as n
        from ev where name = 'session_start' group by 1
      ) d
    ),
    'funnel', jsonb_build_array(
      jsonb_build_object('step', 'Visited', 'visitors', (select count(distinct visitor_id) from ev)),
      jsonb_build_object('step', 'Opened the roadmap', 'visitors',
        (select count(distinct visitor_id) from ev where name = 'page_view' and page = 'roadmap')),
      jsonb_build_object('step', 'Saved a skill', 'visitors',
        (select count(distinct visitor_id) from ev where name = 'skill_saved')),
      jsonb_build_object('step', 'Added evidence', 'visitors',
        (select count(distinct visitor_id) from ev where (name = 'skill_saved' and detail like '%+evidence')
           or (name = 'project_saved' and detail like '%+evidence'))),
      jsonb_build_object('step', 'Created an account', 'visitors',
        (select count(distinct visitor_id) from ev where name = 'sign_up'))
    )
  ) into v_result;

  return v_result;
end;
$$;
revoke all on function public.analytics_report(integer) from public, anon, authenticated;
grant execute on function public.analytics_report(integer) to authenticated;
