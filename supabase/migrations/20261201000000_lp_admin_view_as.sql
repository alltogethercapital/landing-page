-- Admin "view as": read-only, enforced in SQL. Schema only; admin rows are
-- inserted in the dashboard, never committed.

create table if not exists public.admins (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins a where a.email = lower(coalesce(auth.jwt() ->> 'email', '')))
$$;

-- view_as is honored only for admins; everyone else gets their own LP ids.
create or replace function private.viewable_lp_ids(view_as uuid)
returns setof uuid language sql stable security definer set search_path = '' as $$
  select l.id from public.lps l
  where view_as is not null and l.id = view_as and private.is_admin()
  union all
  select id from private.current_lp_ids() as id
  where view_as is null
$$;

drop function if exists public.my_lp_position();
create or replace function public.my_lp_position(view_as uuid default null)
returns table (lp_id uuid, name text, contributed numeric, ownership numeric)
language sql stable security definer set search_path = '' as $$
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
  where l.id in (select private.viewable_lp_ids(view_as))
  group by l.id, l.name, l.status
$$;

create or replace function public.lp_contributions(view_as uuid default null)
returns table (id uuid, contributed_on date, amount numeric, status text)
language sql stable security definer set search_path = '' as $$
  select c.id, c.contributed_on, c.amount, c.status
  from public.capital_contributions c
  where c.kind = 'capital' and c.lp_id in (select private.viewable_lp_ids(view_as))
  order by c.contributed_on desc, c.created_at desc
$$;

create or replace function public.admin_lp_list()
returns table (id uuid, name text) language sql stable security definer set search_path = '' as $$
  select l.id, l.name from public.lps l
  where private.is_admin() and l.status <> 'inactive'
  order by (l.status = 'test'), l.name
$$;

create or replace function public.am_i_admin()
returns boolean language sql stable security definer set search_path = '' as $$ select private.is_admin() $$;

create or replace function private.enforce_lp_allowlist()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.email is null or not (
    exists (
      select 1 from public.lp_emails e join public.lps l on l.id = e.lp_id
      where e.email = lower(new.email) and l.status <> 'inactive'
    )
    or exists (select 1 from public.admins a where a.email = lower(new.email))
  ) then
    raise exception 'signup not allowed' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.my_lp_position(uuid), public.lp_contributions(uuid),
  public.admin_lp_list(), public.am_i_admin() from public, anon;
grant execute on function public.my_lp_position(uuid), public.lp_contributions(uuid),
  public.admin_lp_list(), public.am_i_admin() to authenticated;
