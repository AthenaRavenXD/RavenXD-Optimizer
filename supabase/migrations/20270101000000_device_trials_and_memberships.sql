create table if not exists public.ravenxd_device_trials (
  device_id text primary key check (device_id ~ '^[a-f0-9]{64}$'),
  claimed_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '3 days')
);

create table if not exists public.ravenxd_memberships (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null check (plan in ('free', 'pro')),
  expires_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.ravenxd_device_trials enable row level security;
alter table public.ravenxd_memberships enable row level security;

revoke all on public.ravenxd_device_trials from anon, authenticated;
revoke all on public.ravenxd_memberships from anon, authenticated;

create or replace function public.get_ravenxd_membership(p_device_id text)
returns table (plan text, trial_expires_at timestamptz, trial_claimed boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select
    case when membership.plan = 'pro'
      and (membership.expires_at is null or membership.expires_at > now())
      then 'pro' else 'free' end,
    trial.expires_at,
    trial.device_id is not null
  from (select 1) as singleton
  left join public.ravenxd_device_trials as trial
    on trial.device_id = p_device_id and p_device_id ~ '^[a-f0-9]{64}$'
  left join public.ravenxd_memberships as membership
    on membership.user_id = auth.uid();
$$;

create or replace function public.claim_ravenxd_free_trial(p_device_id text)
returns table (claimed boolean, trial_expires_at timestamptz, plan text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  inserted_device text;
  current_plan text;
begin
  if p_device_id is null or p_device_id !~ '^[a-f0-9]{64}$' then
    raise exception 'A valid device hardware ID is required.';
  end if;

  insert into public.ravenxd_device_trials (device_id)
  values (p_device_id)
  on conflict (device_id) do nothing
  returning device_id into inserted_device;

  select case when membership.plan = 'pro'
    and (membership.expires_at is null or membership.expires_at > now())
    then 'pro' else 'free' end
  into current_plan
  from (select 1) as singleton
  left join public.ravenxd_memberships as membership
    on membership.user_id = auth.uid();

  return query
  select inserted_device is not null,
         case when inserted_device is not null then trial.expires_at else null end,
         coalesce(current_plan, 'free')
  from public.ravenxd_device_trials as trial
  where trial.device_id = p_device_id;
end;
$$;

revoke all on function public.get_ravenxd_membership(text) from public;
revoke all on function public.claim_ravenxd_free_trial(text) from public;
grant execute on function public.get_ravenxd_membership(text) to anon, authenticated;
grant execute on function public.claim_ravenxd_free_trial(text) to anon, authenticated;
