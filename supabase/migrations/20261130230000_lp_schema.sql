-- Per-LP investor portal schema (applied to Supabase project machine-spirit-lp).
-- Schema only: LP names, emails and amounts are seeded in Supabase, never committed.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.lps (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  entity_type text check (entity_type in ('individual','llc','trust','other')),
  status text not null default 'active' check (status in ('active','inactive','test')),
  created_at timestamptz not null default now()
);

create table public.lp_emails (
  id uuid primary key default gen_random_uuid(),
  lp_id uuid not null references public.lps(id) on delete cascade,
  email text not null unique check (email = lower(email)),
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);
create index lp_emails_lp_id_idx on public.lp_emails(lp_id);

create table public.capital_contributions (
  id uuid primary key default gen_random_uuid(),
  lp_id uuid not null references public.lps(id) on delete cascade,
  contributed_on date not null,
  amount numeric(14,2) not null check (amount > 0),
  status text not null check (status in ('posted','pending')),
  kind text not null default 'capital' check (kind in ('capital','expense_deposit')),
  reference text,
  created_at timestamptz not null default now()
);
create index capital_contributions_lp_id_idx on public.capital_contributions(lp_id);

alter table public.lps enable row level security;
alter table public.lp_emails enable row level security;
alter table public.capital_contributions enable row level security;

-- LP ids for the signed-in user, matched by auth email.
create or replace function private.current_lp_ids()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select e.lp_id
  from public.lp_emails e
  join public.lps l on l.id = e.lp_id
  where e.email = lower(coalesce(auth.jwt() ->> 'email', ''))
    and l.status <> 'inactive'
$$;
revoke all on function private.current_lp_ids() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.current_lp_ids() to authenticated;

create policy "lps: read own" on public.lps for select to authenticated
  using (id in (select private.current_lp_ids()));
create policy "lp_emails: read own" on public.lp_emails for select to authenticated
  using (lp_id in (select private.current_lp_ids()));
create policy "contributions: read own" on public.capital_contributions for select to authenticated
  using (lp_id in (select private.current_lp_ids()));

revoke all on public.lps, public.lp_emails, public.capital_contributions from anon;
revoke insert, update, delete, truncate on public.lps, public.lp_emails, public.capital_contributions from authenticated;

-- Caller's capital and ownership share: own LP capital (posted + pending) / total
-- active LP capital. Expense deposits excluded. Test LPs see a hypothetical share
-- without diluting real LPs. Returns nothing for non-LPs.
create or replace function public.my_lp_position()
returns table (lp_id uuid, name text, contributed numeric, ownership numeric)
language sql stable security definer set search_path = ''
as $$
  with total as (
    select sum(c.amount) as amount
    from public.capital_contributions c
    join public.lps l on l.id = c.lp_id
    where c.kind = 'capital' and l.status = 'active'
  )
  select l.id, l.name,
    coalesce(sum(c.amount) filter (where c.kind = 'capital'), 0) as contributed,
    case when l.status in ('active','test') and (select amount from total) > 0
      then coalesce(sum(c.amount) filter (where c.kind = 'capital'), 0) / (select amount from total)
      else 0 end as ownership
  from public.lps l
  left join public.capital_contributions c on c.lp_id = l.id
  where l.id in (select private.current_lp_ids())
  group by l.id, l.name, l.status
$$;
revoke all on function public.my_lp_position() from public, anon;
grant execute on function public.my_lp_position() to authenticated;

-- Allowlist: only emails in lp_emails can ever create an auth user.
create or replace function private.enforce_lp_allowlist()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.email is null or not exists (
    select 1 from public.lp_emails e join public.lps l on l.id = e.lp_id
    where e.email = lower(new.email) and l.status <> 'inactive'
  ) then
    raise exception 'signup not allowed' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function private.enforce_lp_allowlist() from public, anon, authenticated;
create trigger enforce_lp_allowlist before insert on auth.users
  for each row execute function private.enforce_lp_allowlist();
