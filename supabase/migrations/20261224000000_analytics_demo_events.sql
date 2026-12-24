-- Landing-page readiness check: allow its two events.
-- demo_started: first skill ticked in the check; demo_saved: the visitor saved their ticks.
alter table public.analytics_events drop constraint if exists analytics_events_name_check;
alter table public.analytics_events add constraint analytics_events_name_check check (name in (
  'session_start', 'page_view', 'sign_up_opened', 'sign_up', 'sign_in', 'local_start',
  'skill_saved', 'evidence_rejected', 'project_saved', 'career_set', 'job_analysis',
  'advisor_asked', 'idea_saved', 'account_deleted',
  'demo_started', 'demo_saved'
));
