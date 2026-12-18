-- Initial schema (originally supabase-schema.sql). Idempotent: safe to run on a project where it was already applied by hand.
create table if not exists public.learner_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  profile jsonb not null default '{}'::jsonb,
  progress jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.learner_state enable row level security;

drop policy if exists "Learners can read their own state" on public.learner_state;
create policy "Learners can read their own state"
  on public.learner_state for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Learners can create their own state" on public.learner_state;
create policy "Learners can create their own state"
  on public.learner_state for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Learners can update their own state" on public.learner_state;
create policy "Learners can update their own state"
  on public.learner_state for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.learner_state from anon, public;
grant select, insert, update on public.learner_state to authenticated;

-- Server-only monthly limit for the optional AI advisor.
create table if not exists public.advisor_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  month_start date not null,
  request_count integer not null default 0,
  primary key (user_id, month_start)
);
alter table public.advisor_usage enable row level security;
revoke all on public.advisor_usage from anon, authenticated, public;

create or replace function public.consume_roadmap_advisor_request(p_user_id uuid, p_monthly_limit integer default 25)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare allowed boolean;
begin
  insert into public.advisor_usage(user_id, month_start, request_count)
  values (p_user_id, date_trunc('month', now() at time zone 'UTC')::date, 1)
  on conflict (user_id, month_start)
  do update set request_count = public.advisor_usage.request_count + 1
  returning request_count <= p_monthly_limit into allowed;
  return coalesce(allowed, false);
end;
$$;
revoke all on function public.consume_roadmap_advisor_request(uuid, integer) from public, anon, authenticated;
grant execute on function public.consume_roadmap_advisor_request(uuid, integer) to service_role;
