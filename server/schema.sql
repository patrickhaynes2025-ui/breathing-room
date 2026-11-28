-- Breathing Room, for a NEW Supabase project (never the existing one).
-- Mirrors the shape the v0.1 app keeps in localStorage (app/js/store.js).
create table profiles (
  user_id uuid primary key references auth.users on delete cascade,
  profession text, location text, money_goal text, session_length int default 10,
  created_at timestamptz default now()
);
create table sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  breath_sec int, pace numeric(3,1),
  hr_before int, hr_after int, hrv_before int, hrv_after int,
  know_read boolean default false, profession text,
  action text, action_own boolean, intention text,
  outcome text check (outcome in ('done','partly','not')), outcome_at timestamptz,
  started_at timestamptz default now(), finished_at timestamptz,
  unique (user_id, day)
);
create table events (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users on delete cascade,
  t timestamptz default now(), name text not null, data jsonb
);
-- nightly verification of sampled briefs
create table brief_checks (
  id bigint generated always as identity primary key,
  checked_at timestamptz default now(), edition date, url text, claim text,
  ok boolean, note text
);
alter table profiles enable row level security;
alter table sessions enable row level security;
alter table events enable row level security;
create policy "own profile" on profiles for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own sessions" on sessions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own events" on events for insert with check (auth.uid() = user_id);
