-- Broaden the sign-in allowlist to exact @machinespirit.com addresses, and
-- expose a proof-gated check so the send-link route can refuse unknown emails
-- before calling Auth. The proof hash is seeded out of band, never committed.

create table if not exists private.portal_settings (
  key text primary key,
  value text not null
);
revoke all on private.portal_settings from public, anon, authenticated;

create or replace function private.is_portal_email(p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select true
    from (select lower(trim(p_email)) as email) q
    where q.email <> ''
      and position('@' in q.email) > 1
      and length(q.email) - length(replace(q.email, '@', '')) = 1
      and (
        split_part(q.email, '@', 2) = 'machinespirit.com'
        or exists (
          select 1
          from public.lp_emails e
          join public.lps l on l.id = e.lp_id
          where e.email = q.email and l.status <> 'inactive'
        )
        or exists (
          select 1 from public.admins a where a.email = q.email
        )
      )
  ), false);
$$;

revoke all on function private.is_portal_email(text) from public, anon, authenticated;

create or replace function private.enforce_lp_allowlist()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_portal_email(new.email) then
    raise exception 'signup not allowed' using errcode = '42501';
  end if;
  return new;
end;
$$;

-- Returns true/false when the server proof is valid, null when the proof is
-- missing or wrong so the caller can fall back to the trigger.
create or replace function public.is_portal_email(p_email text, p_proof text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  expected text;
begin
  select s.value into expected
  from private.portal_settings s
  where s.key = 'allowlist_proof_hash';
  if expected is null
     or p_proof is null
     or length(p_proof) < 32
     or encode(extensions.digest(convert_to(p_proof, 'utf8'), 'sha256'), 'hex') is distinct from expected then
    return null;
  end if;
  return private.is_portal_email(p_email);
end;
$$;

revoke all on function public.is_portal_email(text, text) from public, anon, authenticated;
grant execute on function public.is_portal_email(text, text) to anon;
