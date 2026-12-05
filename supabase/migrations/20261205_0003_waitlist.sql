-- Join-the-beta: the site's /api/join route issues one code per email and mails it.
-- The route proves itself with a shared secret stored here (never in client code).

create table if not exists public.beta_issuer (
  id     int primary key default 1 check (id = 1),
  secret text not null
);
alter table public.beta_issuer enable row level security; -- no policies: invisible to clients

create table if not exists public.waitlist (
  email      text primary key,
  code       text references public.beta_codes(code),
  source     text default 'site',
  created_at timestamptz not null default now()
);
alter table public.waitlist enable row level security; -- no policies

-- Returns the email's code (the same one on repeat joins), or null when the daily cap is hit.
create or replace function public.issue_beta_code(p_email text, p_secret text)
returns text language plpgsql security definer set search_path = public as $$
declare
  e text := lower(trim(p_email));
  existing text;
  k text;
begin
  if not exists (select 1 from public.beta_issuer where secret = p_secret) then
    raise exception 'forbidden';
  end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'bad email'; end if;
  select code into existing from public.waitlist where email = e;
  if existing is not null then return existing; end if;
  if (select count(*) from public.waitlist where created_at > now() - interval '1 day') >= 300 then
    insert into public.waitlist (email) values (e) on conflict do nothing;
    return null;
  end if;
  k := 'SPIN-' || upper(substr(md5(gen_random_uuid()::text), 1, 4)) || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 4));
  insert into public.beta_codes (code, max_uses, note) values (k, 1, 'waitlist: ' || e);
  insert into public.waitlist (email, code) values (e, k)
    on conflict (email) do update set code = excluded.code;
  return k;
end;
$$;
revoke all on function public.issue_beta_code(text, text) from public;
grant execute on function public.issue_beta_code(text, text) to anon, authenticated;
