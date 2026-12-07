-- Breathing Room: anonymous usage counts, so you can see whether testers come back.
-- Run this once in the Supabase SQL editor of the project Breathing Room shares with Atlas.
-- The app can only add rows. It cannot read, change or delete them.
-- A row holds a random browser ID, the day, an event name and a few numbers. No goal, step or email.

create table if not exists public.br_events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  device text not null check (char_length(device) between 8 and 64),
  day date not null,
  name text not null check (char_length(name) between 1 and 40),
  props jsonb not null default '{}'::jsonb check (pg_column_size(props) < 2000),
  v text check (v is null or char_length(v) <= 16)
);
create index if not exists br_events_device_day on public.br_events (device, day);
alter table public.br_events enable row level security;
revoke all on public.br_events from anon, authenticated;
grant insert on public.br_events to anon, authenticated;
drop policy if exists "br_events_insert" on public.br_events;
create policy "br_events_insert" on public.br_events for insert to anon, authenticated with check (true);

-- One row per person (browser): when they first came, how many days they used it, what they did.
create or replace view public.br_people with (security_invoker = true) as
with f as (select device, min(day) as d from public.br_events group by device)
select
  e.device,
  f.d as first_day,
  max(e.day) as last_day,
  count(distinct e.day) as days_active,
  bool_or(e.name = 'setup_done') as set_goal,
  count(*) filter (where e.name = 'breathe_done') as breaths,
  count(*) filter (where e.name = 'action_set') as steps_set,
  count(*) filter (where e.name = 'action_outcome' and e.props->>'outcome' = 'done') as steps_done,
  bool_or(e.day >= f.d + 1) as came_back,
  bool_or(e.day >= f.d + 6) as active_day_7_or_later,
  max(e.props->>'answer') filter (where e.name = 'pay_intent') as pay_answer,
  max(e.props->>'src') filter (where e.name in ('first_open','visit')) as src,
  round(avg((e.props->>'fps')::numeric) filter (where e.name = 'fps')) as avg_fps
from public.br_events e
join f on f.device = e.device
group by e.device, f.d;

-- The scoreboard: one row of totals.
create or replace view public.br_summary with (security_invoker = true) as
select
  count(*) as people,
  count(*) filter (where set_goal) as set_a_goal,
  count(*) filter (where steps_set > 0) as took_a_step,
  count(*) filter (where came_back) as came_back_another_day,
  count(*) filter (where active_day_7_or_later) as active_day_7_or_later,
  count(*) filter (where pay_answer = 'yes') as would_pay_yes,
  count(*) filter (where pay_answer = 'maybe') as would_pay_maybe,
  count(*) filter (where pay_answer = 'no') as would_pay_no,
  count(*) filter (where avg_fps < 30) as slow_phones
from public.br_people;

revoke all on public.br_people, public.br_summary from anon, authenticated;

-- To read the results, run either of these in the SQL editor:
--   select * from public.br_summary;
--   select * from public.br_people order by first_day, device;
