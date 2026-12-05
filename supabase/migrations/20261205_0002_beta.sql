-- Beta access: an account needs a redeemed code before it can use the app.
-- Codes are created by the owner (SQL editor / service role); clients can only redeem.

create table if not exists public.beta_codes (
  code        text primary key,
  max_uses    int  not null default 1 check (max_uses > 0),
  uses        int  not null default 0,
  note        text,
  expires_at  timestamptz,
  created_at  timestamptz not null default now()
);

create table if not exists public.beta_access (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  code        text not null references public.beta_codes(code),
  redeemed_at timestamptz not null default now()
);

alter table public.beta_codes  enable row level security;
alter table public.beta_access enable row level security;
-- No policies on beta_codes: invisible to clients.
drop policy if exists "read own beta access" on public.beta_access;
create policy "read own beta access" on public.beta_access
  for select using (auth.uid() = user_id);

create or replace function public.has_beta_access()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.beta_access where user_id = auth.uid());
$$;

-- Returns 'ok', 'already', 'invalid', 'expired' or 'used_up'.
create or replace function public.redeem_beta_code(p_code text)
returns text language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  c public.beta_codes%rowtype;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if exists (select 1 from public.beta_access where user_id = uid) then return 'already'; end if;
  select * into c from public.beta_codes where code = upper(trim(p_code)) for update;
  if not found then return 'invalid'; end if;
  if c.expires_at is not null and c.expires_at < now() then return 'expired'; end if;
  if c.uses >= c.max_uses then return 'used_up'; end if;
  update public.beta_codes set uses = uses + 1 where code = c.code;
  insert into public.beta_access (user_id, code) values (uid, c.code);
  return 'ok';
end;
$$;

revoke all on function public.redeem_beta_code(text) from public, anon;
grant execute on function public.redeem_beta_code(text) to authenticated;
revoke all on function public.has_beta_access() from public, anon;
grant execute on function public.has_beta_access() to authenticated;

-- Owner helper: select public.make_beta_codes(5, 1, 'first testers');
create or replace function public.make_beta_codes(n int, uses int default 1, label text default null)
returns setof text language plpgsql security definer set search_path = public as $$
declare k text; i int;
begin
  for i in 1..n loop
    k := 'SPIN-' || upper(substr(md5(gen_random_uuid()::text), 1, 4)) || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 4));
    insert into public.beta_codes (code, max_uses, note) values (k, uses, label);
    return next k;
  end loop;
end;
$$;
revoke all on function public.make_beta_codes(int, int, text) from public, anon, authenticated;
