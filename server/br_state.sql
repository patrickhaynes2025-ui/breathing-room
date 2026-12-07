-- Breathing Room: one row of saved state per signed-in person.
-- Runs in the Atlas Supabase project, which Breathing Room shares (free plan: two projects).
-- Applied on 6 December 2026. The sign-in redirect allow list also includes
-- https://breathing-room-five.vercel.app/** (Authentication, URL Configuration).
create table if not exists public.br_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint br_state_size check (pg_column_size(data) < 400000)
);
alter table public.br_state enable row level security;
revoke all on public.br_state from anon;
grant select, insert, update, delete on public.br_state to authenticated;
create policy "br_state_select_own" on public.br_state for select to authenticated using ((select auth.uid()) = user_id);
create policy "br_state_insert_own" on public.br_state for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "br_state_update_own" on public.br_state for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "br_state_delete_own" on public.br_state for delete to authenticated using ((select auth.uid()) = user_id);
