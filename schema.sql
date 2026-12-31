-- Dart Tracker database setup
-- Run this entire script in Supabase SQL Editor.
-- It creates private user-owned sessions and individual dart records.

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Practice session',
  session_date timestamptz not null default now(),
  planned_darts integer not null default 30 check (planned_darts between 1 and 300),
  intended_segment integer check (intended_segment between 1 and 20 or intended_segment in (25,50)),
  status text not null default 'in_progress'
    check (status in ('in_progress','completed')),
  notes text,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.throws (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  throw_number integer not null check (throw_number > 0),
  x_norm numeric(8,7),
  y_norm numeric(8,7),
  segment integer check (segment between 1 and 20),
  ring text not null check (ring in (
    'single_inner','single_outer','double','treble',
    'outer_bull','bullseye','miss'
  )),
  score integer not null check (score between 0 and 60),
  intended_segment integer check (intended_segment between 1 and 20 or intended_segment in (25,50)),
  input_method text not null check (input_method in ('board','manual')),
  created_at timestamptz not null default now(),
  unique(session_id, throw_number),
  check (
    (x_norm is null and y_norm is null)
    or (x_norm between 0 and 1 and y_norm between 0 and 1)
  ),
  check (
    (ring = 'miss' and segment is null and score = 0)
    or (ring = 'outer_bull' and segment is null and score = 25)
    or (ring = 'bullseye' and segment is null and score = 50)
    or (ring in ('single_inner','single_outer') and segment is not null and score = segment)
    or (ring = 'double' and segment is not null and score = segment * 2)
    or (ring = 'treble' and segment is not null and score = segment * 3)
  )
);

create index if not exists sessions_user_date_idx
  on public.sessions(user_id, session_date desc);
create index if not exists throws_session_number_idx
  on public.throws(session_id, throw_number);

alter table public.sessions enable row level security;
alter table public.throws enable row level security;

drop policy if exists "Users can view own sessions" on public.sessions;
drop policy if exists "Users can insert own sessions" on public.sessions;
drop policy if exists "Users can update own sessions" on public.sessions;
drop policy if exists "Users can delete own sessions" on public.sessions;
create policy "Users can view own sessions"
  on public.sessions for select to authenticated
  using (auth.uid() = user_id);
create policy "Users can insert own sessions"
  on public.sessions for insert to authenticated
  with check (auth.uid() = user_id);
create policy "Users can update own sessions"
  on public.sessions for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own sessions"
  on public.sessions for delete to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can view throws in own sessions" on public.throws;
drop policy if exists "Users can insert throws in own sessions" on public.throws;
drop policy if exists "Users can update throws in own sessions" on public.throws;
drop policy if exists "Users can delete throws in own sessions" on public.throws;
create policy "Users can view throws in own sessions"
  on public.throws for select to authenticated
  using (exists (
    select 1 from public.sessions s
    where s.id = throws.session_id and s.user_id = auth.uid()
  ));
create policy "Users can insert throws in own sessions"
  on public.throws for insert to authenticated
  with check (exists (
    select 1 from public.sessions s
    where s.id = throws.session_id and s.user_id = auth.uid()
  ));
create policy "Users can update throws in own sessions"
  on public.throws for update to authenticated
  using (exists (
    select 1 from public.sessions s
    where s.id = throws.session_id and s.user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.sessions s
    where s.id = throws.session_id and s.user_id = auth.uid()
  ));
create policy "Users can delete throws in own sessions"
  on public.throws for delete to authenticated
  using (exists (
    select 1 from public.sessions s
    where s.id = throws.session_id and s.user_id = auth.uid()
  ));

-- Grant access to the authenticated role through the Data API.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.sessions to authenticated;
grant select, insert, update, delete on public.throws to authenticated;
