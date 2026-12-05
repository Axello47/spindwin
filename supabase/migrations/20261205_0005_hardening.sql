-- Hardening after the pre-launch security pass (2026-12-05).

-- 1. Join-the-beta email limits that survive serverless restarts.
create table if not exists public.join_sends (
  id    bigint generated always as identity primary key,
  email text not null,
  ip    text,
  at    timestamptz not null default now()
);
create index if not exists join_sends_email_at on public.join_sends (email, at);
create index if not exists join_sends_ip_at on public.join_sends (ip, at);
alter table public.join_sends enable row level security; -- no policies: server-only

-- 'ok' (and records the send) | 'email_wait' | 'email_daily' | 'ip_limit'
create or replace function public.claim_join_send(p_email text, p_ip text, p_secret text)
returns text language plpgsql security definer set search_path = public as $$
declare e text := lower(trim(p_email));
begin
  if not exists (select 1 from public.beta_issuer where secret = p_secret) then
    raise exception 'forbidden';
  end if;
  if p_ip is not null and (select count(*) from public.join_sends where ip = p_ip and at > now() - interval '1 hour') >= 10 then
    return 'ip_limit';
  end if;
  if exists (select 1 from public.join_sends where email = e and at > now() - interval '10 minutes') then
    return 'email_wait';
  end if;
  if (select count(*) from public.join_sends where email = e and at > now() - interval '1 day') >= 3 then
    return 'email_daily';
  end if;
  insert into public.join_sends (email, ip) values (e, p_ip);
  delete from public.join_sends where at < now() - interval '7 days';
  return 'ok';
end;
$$;
revoke all on function public.claim_join_send(text, text, text) from public, authenticated;
grant execute on function public.claim_join_send(text, text, text) to anon;

-- 2. Beta code guessing: at most 10 wrong codes per account per hour.
create table if not exists public.beta_attempts (
  user_id uuid not null,
  at      timestamptz not null default now()
);
create index if not exists beta_attempts_user_at on public.beta_attempts (user_id, at);
alter table public.beta_attempts enable row level security; -- no policies

create or replace function public.redeem_beta_code(p_code text)
returns text language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  c public.beta_codes%rowtype;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if exists (select 1 from public.beta_access where user_id = uid) then return 'already'; end if;
  if (select count(*) from public.beta_attempts where user_id = uid and at > now() - interval '1 hour') >= 10 then
    return 'locked';
  end if;
  select * into c from public.beta_codes where code = upper(trim(p_code)) for update;
  if not found then
    insert into public.beta_attempts (user_id) values (uid);
    return 'invalid';
  end if;
  if c.expires_at is not null and c.expires_at < now() then return 'expired'; end if;
  if c.uses >= c.max_uses then return 'used_up'; end if;
  update public.beta_codes set uses = uses + 1 where code = c.code;
  insert into public.beta_access (user_id, code) values (uid, c.code);
  return 'ok';
end;
$$;
revoke all on function public.redeem_beta_code(text) from public, anon;
grant execute on function public.redeem_beta_code(text) to authenticated;

-- 3. Advisor warnings.
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.issue_beta_code(text, text) from authenticated;
alter function public.touch_updated_at() set search_path = '';
