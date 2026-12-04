-- Spindwin: initial schema
-- Every table is owned per user and protected by row level security.
-- Rows are soft-deleted (deleted_at) so deletions sync across devices.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- helpers
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text,
  avatar_url text,
  timezone text not null default 'UTC',
  nudges_enabled boolean not null default true,
  nudge_morning time not null default '08:30',
  nudge_evening time not null default '20:30',
  week_starts_on smallint not null default 1 check (week_starts_on between 0 and 6),
  accepted_terms_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_username_key on public.profiles (username);

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- create a profile row for every new auth user
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  wanted text := lower(nullif(new.raw_user_meta_data ->> 'username', ''));
begin
  if wanted is not null and (wanted !~ '^[a-z0-9_]{3,20}$'
      or exists (select 1 from public.profiles p where p.username = wanted)) then
    wanted := null; -- the user picks one during onboarding instead
  end if;

  insert into public.profiles (id, username, display_name, avatar_url, accepted_terms_at)
  values (
    new.id,
    wanted,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url',
    case when (new.raw_user_meta_data ->> 'accepted_terms') = 'true' then now() end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- is a username free? (used by the sign-up form before an account exists)
create or replace function public.username_available(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select lower(candidate) ~ '^[a-z0-9_]{3,20}$'
     and not exists (select 1 from public.profiles where username = lower(candidate));
$$;

-- let a signed-in user delete their own account and all of its data
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

-- ---------------------------------------------------------------------------
-- tasks (a task can have subtasks through parent_id)
-- ---------------------------------------------------------------------------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  parent_id uuid references public.tasks (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  notes text,
  status text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  priority smallint not null default 2 check (priority between 1 and 3),
  tag text,
  due_at timestamptz,
  estimate_minutes integer check (estimate_minutes is null or estimate_minutes between 1 and 1440),
  position double precision not null default 0,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- ---------------------------------------------------------------------------
-- events: calendar items, study blocks and work shifts
-- ---------------------------------------------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  notes text,
  location text,
  kind text not null default 'event' check (kind in ('event', 'study', 'shift', 'task', 'personal')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  all_day boolean not null default false,
  recurrence text check (recurrence in ('daily', 'weekdays', 'weekly', 'monthly')),
  recurrence_until date,
  remind_minutes integer default 10 check (remind_minutes is null or remind_minutes between 0 and 10080),
  task_id uuid references public.tasks (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (ends_at >= starts_at)
);

-- ---------------------------------------------------------------------------
-- time entries: every tracked stretch of time (task timer, study, shift, focus)
-- ---------------------------------------------------------------------------
create table if not exists public.time_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null default 'task' check (kind in ('task', 'study', 'shift', 'focus')),
  task_id uuid references public.tasks (id) on delete set null,
  event_id uuid references public.events (id) on delete set null,
  label text,
  note text,
  started_at timestamptz not null,
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (ended_at is null or ended_at >= started_at)
);

-- ---------------------------------------------------------------------------
-- subscriptions (Netflix, Spotify, ...) with renewal reminders
-- ---------------------------------------------------------------------------
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  service_key text,
  name text not null check (char_length(name) between 1 and 80),
  plan text,
  price numeric(10, 2) not null default 0 check (price >= 0),
  currency text not null default 'USD' check (char_length(currency) = 3),
  cycle text not null default 'monthly' check (cycle in ('weekly', 'monthly', 'quarterly', 'yearly')),
  next_renewal date not null,
  trial_ends date,
  auto_renew boolean not null default true,
  remind_days smallint not null default 3 check (remind_days between 0 and 30),
  status text not null default 'active' check (status in ('active', 'trial', 'paused', 'cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- ---------------------------------------------------------------------------
-- indexes, triggers, row level security, grants, realtime
-- ---------------------------------------------------------------------------
create index if not exists tasks_user_updated on public.tasks (user_id, updated_at);
create index if not exists tasks_parent on public.tasks (parent_id);
create index if not exists events_user_updated on public.events (user_id, updated_at);
create index if not exists events_user_start on public.events (user_id, starts_at);
create index if not exists time_entries_user_updated on public.time_entries (user_id, updated_at);
create index if not exists time_entries_task on public.time_entries (task_id);
create index if not exists subscriptions_user_updated on public.subscriptions (user_id, updated_at);

create trigger tasks_touch before update on public.tasks
  for each row execute function public.touch_updated_at();
create trigger events_touch before update on public.events
  for each row execute function public.touch_updated_at();
create trigger time_entries_touch before update on public.time_entries
  for each row execute function public.touch_updated_at();
create trigger subscriptions_touch before update on public.subscriptions
  for each row execute function public.touch_updated_at();

alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.events enable row level security;
alter table public.time_entries enable row level security;
alter table public.subscriptions enable row level security;

create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "tasks: own rows" on public.tasks
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "events: own rows" on public.events
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "time_entries: own rows" on public.time_entries
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "subscriptions: own rows" on public.subscriptions
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.tasks, public.events, public.time_entries, public.subscriptions to authenticated;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
grant execute on function public.username_available(text) to anon, authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.profiles, public.tasks, public.events, public.time_entries, public.subscriptions;
  end if;
end;
$$;
