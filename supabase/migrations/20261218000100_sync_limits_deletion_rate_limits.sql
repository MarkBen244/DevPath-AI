-- Conflict-safe sync, size limits, self-service deletion, and advisor rate limiting.

-- 1. Server-managed version and timestamp ------------------------------------------------------
-- The browser updates a row only "where version = <the version it last saw>". If another device
-- wrote first, the update matches no row and the client merges before retrying.
alter table public.learner_state add column if not exists version bigint not null default 1;

create or replace function public.learner_state_set_version()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    new.version := 1;
  else
    new.version := old.version + 1;
  end if;
  new.updated_at := now();  -- never trust a client clock
  return new;
end;
$$;
revoke all on function public.learner_state_set_version() from public, anon, authenticated;

drop trigger if exists learner_state_set_version on public.learner_state;
create trigger learner_state_set_version
  before insert or update on public.learner_state
  for each row execute function public.learner_state_set_version();

-- 2. Shape and size limits ---------------------------------------------------------------------
-- Stops a signed-in user from storing arbitrarily large documents through the Data API.
alter table public.learner_state drop constraint if exists learner_state_profile_limits;
alter table public.learner_state add constraint learner_state_profile_limits
  check (jsonb_typeof(profile) = 'object' and octet_length(profile::text) <= 16384);

alter table public.learner_state drop constraint if exists learner_state_progress_limits;
alter table public.learner_state add constraint learner_state_progress_limits
  check (jsonb_typeof(progress) = 'object' and octet_length(progress::text) <= 524288);

-- 3. Users may delete their own saved state ----------------------------------------------------
-- Full account deletion goes through the delete-account Edge Function (Auth admin API), which
-- cascades to this table and advisor_usage through their foreign keys.
drop policy if exists "Learners can delete their own state" on public.learner_state;
create policy "Learners can delete their own state"
  on public.learner_state for delete to authenticated
  using ((select auth.uid()) = user_id);
grant delete on public.learner_state to authenticated;

-- 4. Advisor: per-minute rate limit, no charge for failed requests ----------------------------
alter table public.advisor_usage add column if not exists window_start timestamptz not null default now();
alter table public.advisor_usage add column if not exists window_count integer not null default 0;

drop function if exists public.consume_roadmap_advisor_request(uuid, integer);

-- Returns 'ok', 'monthly_limit' or 'rate_limited'. Only 'ok' consumes a request.
create or replace function public.consume_roadmap_advisor_request(
  p_user_id uuid,
  p_monthly_limit integer default 25,
  p_per_minute_limit integer default 5
)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_month date := date_trunc('month', now() at time zone 'UTC')::date;
  v_usage public.advisor_usage%rowtype;
begin
  insert into public.advisor_usage (user_id, month_start, request_count, window_start, window_count)
  values (p_user_id, v_month, 0, now(), 0)
  on conflict (user_id, month_start) do nothing;

  select * into v_usage
  from public.advisor_usage
  where user_id = p_user_id and month_start = v_month
  for update;

  if v_usage.window_start < now() - interval '1 minute' then
    v_usage.window_start := now();
    v_usage.window_count := 0;
  end if;

  if v_usage.request_count >= p_monthly_limit then
    return 'monthly_limit';
  end if;

  if v_usage.window_count >= p_per_minute_limit then
    update public.advisor_usage
      set window_start = v_usage.window_start, window_count = v_usage.window_count
      where user_id = p_user_id and month_start = v_month;
    return 'rate_limited';
  end if;

  update public.advisor_usage
    set request_count = v_usage.request_count + 1,
        window_start = v_usage.window_start,
        window_count = v_usage.window_count + 1
    where user_id = p_user_id and month_start = v_month;
  return 'ok';
end;
$$;
revoke all on function public.consume_roadmap_advisor_request(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_roadmap_advisor_request(uuid, integer, integer) to service_role;

-- Give back a monthly request when the model call failed after the quota was consumed.
create or replace function public.refund_roadmap_advisor_request(p_user_id uuid)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  update public.advisor_usage
    set request_count = greatest(request_count - 1, 0)
    where user_id = p_user_id
      and month_start = date_trunc('month', now() at time zone 'UTC')::date;
$$;
revoke all on function public.refund_roadmap_advisor_request(uuid) from public, anon, authenticated;
grant execute on function public.refund_roadmap_advisor_request(uuid) to service_role;
