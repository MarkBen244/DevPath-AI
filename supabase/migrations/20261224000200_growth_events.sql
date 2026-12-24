-- Events for sharing, weekly goals and real-world page speed, and a page-speed report for the stats page.
--   profile_published: a learner published a public profile
--   card_downloaded:   a learner downloaded their progress card
--   goal_set:          a learner chose a weekly goal (detail: steps per week)
--   web_vital:         page = 'LCP|INP|CLS:<device>', detail = the value (ms, or CLS × 1000)
alter table public.analytics_events drop constraint if exists analytics_events_name_check;
alter table public.analytics_events add constraint analytics_events_name_check check (name in (
  'session_start', 'page_view', 'sign_up_opened', 'sign_up', 'sign_in', 'local_start',
  'skill_saved', 'evidence_rejected', 'project_saved', 'career_set', 'job_analysis',
  'advisor_asked', 'idea_saved', 'account_deleted',
  'demo_started', 'demo_saved',
  'profile_published', 'card_downloaded', 'goal_set', 'web_vital'
));

-- The 75th percentile of each Core Web Vital over the last p_days days, by device. Admins only.
create or replace function public.analytics_vitals(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_since timestamptz;
begin
  if not exists (select 1 from public.analytics_admins where user_id = (select auth.uid())) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  v_since := date_trunc('day', now()) - make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)) - 1);
  return (
    select coalesce(jsonb_agg(jsonb_build_object('metric', metric, 'device', device, 'p75', p75, 'samples', n) order by metric, device), '[]'::jsonb)
    from (
      select split_part(page, ':', 1) as metric,
             split_part(page, ':', 2) as device,
             round(percentile_cont(0.75) within group (order by detail::numeric))::integer as p75,
             count(*) as n
      from public.analytics_events
      where name = 'web_vital'
        and created_at >= v_since
        and page ~ '^(LCP|INP|CLS):(mobile|tablet|desktop)$'
        and detail ~ '^[0-9]{1,6}$'
      group by 1, 2
    ) v
  );
end;
$$;
revoke all on function public.analytics_vitals(integer) from public, anon, authenticated;
grant execute on function public.analytics_vitals(integer) to authenticated;
