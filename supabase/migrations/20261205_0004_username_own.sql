-- Your own username counts as available (re-entering it after signing in on a new device).
create or replace function public.username_available(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select lower(candidate) ~ '^[a-z0-9_]{3,20}$'
     and not exists (
       select 1 from public.profiles
       where username = lower(candidate) and id is distinct from (select auth.uid())
     );
$$;
grant execute on function public.username_available(text) to anon, authenticated;
