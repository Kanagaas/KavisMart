-- KavisMart AI PDF Studio Pro: isolated, additive billing and credit ledger.
-- This migration is intentionally NOT applied by this workflow.
-- Existing Automation Studio kas_* tables/functions and ₹999 plan are untouched.

begin;

create table if not exists public.pdf_studio_plans (
  plan_key text primary key,
  display_name text not null,
  currency text not null default 'INR' check (currency = 'INR'),
  amount_minor integer not null check (amount_minor >= 0),
  billing_interval text not null default 'month' check (billing_interval = 'month'),
  monthly_credits integer not null check (monthly_credits > 0),
  standard_pdf_cost integer not null check (standard_pdf_cost > 0),
  stripe_price_id text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.pdf_studio_plans
  (plan_key, display_name, currency, amount_minor, billing_interval, monthly_credits, standard_pdf_cost, active)
values
  ('pro_monthly', 'AI PDF Studio Pro', 'INR', 49900, 'month', 500, 10, true)
on conflict (plan_key) do nothing;

create table if not exists public.pdf_studio_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_key text not null references public.pdf_studio_plans(plan_key),
  provider text not null default 'stripe' check (provider = 'stripe'),
  stripe_customer_id text,
  stripe_subscription_id text not null unique,
  status text not null,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pdf_studio_subscriptions_user_status_idx
  on public.pdf_studio_subscriptions(user_id, status, current_period_end desc);

create table if not exists public.pdf_studio_credit_periods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subscription_id uuid not null references public.pdf_studio_subscriptions(id) on delete restrict,
  stripe_invoice_id text not null unique,
  period_start timestamptz not null,
  period_end timestamptz not null,
  credits_granted integer not null check (credits_granted = 500),
  credits_remaining integer not null check (credits_remaining >= 0 and credits_remaining <= credits_granted),
  status text not null default 'active' check (status in ('active','expired','revoked')),
  created_at timestamptz not null default now(),
  check (period_end > period_start)
);
create index if not exists pdf_studio_credit_periods_user_active_idx
  on public.pdf_studio_credit_periods(user_id, period_end desc)
  where status = 'active';

create table if not exists public.pdf_studio_usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  period_id uuid not null references public.pdf_studio_credit_periods(id) on delete restrict,
  request_id uuid not null unique,
  operation text not null default 'standard_pdf' check (operation = 'standard_pdf'),
  credits_reserved integer not null default 10 check (credits_reserved = 10),
  status text not null default 'reserved' check (status in ('reserved','succeeded','failed')),
  output_object_key text,
  failure_code text,
  created_at timestamptz not null default now(),
  settled_at timestamptz,
);
create index if not exists pdf_studio_usage_logs_user_created_idx
  on public.pdf_studio_usage_logs(user_id, created_at desc);

create table if not exists public.pdf_studio_credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  period_id uuid not null references public.pdf_studio_credit_periods(id) on delete restrict,
  usage_id uuid references public.pdf_studio_usage_logs(id) on delete restrict,
  transaction_type text not null check (transaction_type in ('grant','debit','refund','adjustment')),
  amount integer not null check (amount <> 0),
  idempotency_key text not null unique,
  description text not null,
  created_at timestamptz not null default now()
);
create index if not exists pdf_studio_credit_transactions_user_created_idx
  on public.pdf_studio_credit_transactions(user_id, created_at desc);

create table if not exists public.pdf_studio_payment_events (
  stripe_event_id text primary key,
  event_type text not null,
  processed_at timestamptz,
  processing_error text,
  created_at timestamptz not null default now()
);

alter table public.pdf_studio_plans enable row level security;
alter table public.pdf_studio_subscriptions enable row level security;
alter table public.pdf_studio_credit_periods enable row level security;
alter table public.pdf_studio_usage_logs enable row level security;
alter table public.pdf_studio_credit_transactions enable row level security;
alter table public.pdf_studio_payment_events enable row level security;

drop policy if exists pdf_studio_plans_public_read on public.pdf_studio_plans;
create policy pdf_studio_plans_public_read on public.pdf_studio_plans
  for select to anon, authenticated using (active = true);

drop policy if exists pdf_studio_subscriptions_read_own on public.pdf_studio_subscriptions;
create policy pdf_studio_subscriptions_read_own on public.pdf_studio_subscriptions
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists pdf_studio_periods_read_own on public.pdf_studio_credit_periods;
create policy pdf_studio_periods_read_own on public.pdf_studio_credit_periods
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists pdf_studio_usage_read_own on public.pdf_studio_usage_logs;
create policy pdf_studio_usage_read_own on public.pdf_studio_usage_logs
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists pdf_studio_ledger_read_own on public.pdf_studio_credit_transactions;
create policy pdf_studio_ledger_read_own on public.pdf_studio_credit_transactions
  for select to authenticated using ((select auth.uid()) = user_id);

-- Payment events are backend-only: deliberately no anon/authenticated policies.
revoke all on public.pdf_studio_plans, public.pdf_studio_subscriptions,
  public.pdf_studio_credit_periods, public.pdf_studio_usage_logs,
  public.pdf_studio_credit_transactions, public.pdf_studio_payment_events
  from anon, authenticated;
grant select on public.pdf_studio_plans to anon, authenticated;
grant select on public.pdf_studio_subscriptions, public.pdf_studio_credit_periods,
  public.pdf_studio_usage_logs, public.pdf_studio_credit_transactions to authenticated;
grant all on public.pdf_studio_plans, public.pdf_studio_subscriptions,
  public.pdf_studio_credit_periods, public.pdf_studio_usage_logs,
  public.pdf_studio_credit_transactions, public.pdf_studio_payment_events to service_role;

-- Called only by the authenticated owner. Locks one currently valid paid period and
-- reserves exactly 10 credits. request_id makes retries idempotent.
create or replace function public.pdf_studio_reserve_standard_pdf(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_period public.pdf_studio_credit_periods%rowtype;
  v_usage public.pdf_studio_usage_logs%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_request_id is null then
    raise exception 'Request id is required' using errcode = '22023';
  end if;

  select * into v_usage
  from public.pdf_studio_usage_logs
  where user_id = v_user_id and request_id = p_request_id;
  if found then
    return jsonb_build_object(
      'usage_id', v_usage.id, 'status', v_usage.status,
      'credits_reserved', v_usage.credits_reserved, 'idempotent_replay', true
    );
  end if;

  select p.* into v_period
  from public.pdf_studio_credit_periods p
  join public.pdf_studio_subscriptions s on s.id = p.subscription_id
  where p.user_id = v_user_id
    and p.status = 'active'
    and p.period_start <= now()
    and p.period_end > now()
    and p.credits_remaining >= 10
    and s.status in ('active','trialing')
    and s.current_period_end > now()
  order by p.period_end desc
  limit 1
  for update of p;

  if not found then
    raise exception 'No active PDF Studio Pro period or insufficient credits' using errcode = 'P0001';
  end if;

  insert into public.pdf_studio_usage_logs
    (user_id, period_id, request_id, operation, credits_reserved, status)
  values
    (v_user_id, v_period.id, p_request_id, 'standard_pdf', 10, 'reserved')
  on conflict (request_id) do nothing
  returning * into v_usage;

  if v_usage.id is null then
    select * into v_usage from public.pdf_studio_usage_logs
    where user_id = v_user_id and request_id = p_request_id;
    if not found then
      raise exception 'Request id is already used by another account' using errcode = '23505';
    end if;
    return jsonb_build_object(
      'usage_id', v_usage.id, 'status', v_usage.status,
      'credits_reserved', v_usage.credits_reserved, 'idempotent_replay', true
    );
  end if;

  update public.pdf_studio_credit_periods
    set credits_remaining = credits_remaining - 10
    where id = v_period.id;

  insert into public.pdf_studio_credit_transactions
    (user_id, period_id, usage_id, transaction_type, amount, idempotency_key, description)
  values
    (v_user_id, v_period.id, v_usage.id, 'debit', -10,
     'pdf-use:' || p_request_id::text, 'Standard PDF generation reservation');

  return jsonb_build_object(
    'usage_id', v_usage.id, 'status', 'reserved',
    'credits_reserved', 10, 'credits_remaining', v_period.credits_remaining - 10,
    'idempotent_replay', false
  );
end;
$$;

-- Called by the trusted generation backend only. Failed jobs are refunded once;
-- successful jobs become final. A client cannot call this RPC.
create or replace function public.pdf_studio_settle_standard_pdf(
  p_request_id uuid,
  p_success boolean,
  p_output_object_key text default null,
  p_failure_code text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usage public.pdf_studio_usage_logs%rowtype;
  v_remaining integer;
begin
  if p_request_id is null or p_success is null then
    raise exception 'Invalid settlement arguments' using errcode = '22023';
  end if;

  select * into v_usage
  from public.pdf_studio_usage_logs
  where request_id = p_request_id
  for update;

  if not found then
    raise exception 'Usage reservation not found' using errcode = 'P0002';
  end if;

  if v_usage.status <> 'reserved' then
    select credits_remaining into v_remaining
    from public.pdf_studio_credit_periods where id = v_usage.period_id;
    return jsonb_build_object('status', v_usage.status, 'credits_remaining', v_remaining,
      'idempotent_replay', true);
  end if;

  if p_success then
    update public.pdf_studio_usage_logs
      set status = 'succeeded', output_object_key = p_output_object_key,
          settled_at = now()
      where id = v_usage.id;
  else
    update public.pdf_studio_credit_periods
      set credits_remaining = least(credits_granted, credits_remaining + v_usage.credits_reserved)
      where id = v_usage.period_id
      returning credits_remaining into v_remaining;

    insert into public.pdf_studio_credit_transactions
      (user_id, period_id, usage_id, transaction_type, amount, idempotency_key, description)
    values
      (v_usage.user_id, v_usage.period_id, v_usage.id, 'refund',
       v_usage.credits_reserved, 'pdf-refund:' || p_request_id::text,
       'Refund for failed standard PDF generation')
    on conflict (idempotency_key) do nothing;

    update public.pdf_studio_usage_logs
      set status = 'failed', failure_code = left(coalesce(p_failure_code, 'generation_failed'), 120),
          settled_at = now()
      where id = v_usage.id;
  end if;

  select credits_remaining into v_remaining
  from public.pdf_studio_credit_periods where id = v_usage.period_id;
  return jsonb_build_object('status', case when p_success then 'succeeded' else 'failed' end,
    'credits_remaining', v_remaining, 'idempotent_replay', false);
end;
$$;

-- Verified Stripe invoice handler calls this RPC after it has upserted the
-- subscription from a signature-verified webhook. One invoice can grant once only.
create or replace function public.pdf_studio_grant_period_credits(
  p_user_id uuid,
  p_stripe_subscription_id text,
  p_stripe_invoice_id text,
  p_period_start timestamptz,
  p_period_end timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_subscription public.pdf_studio_subscriptions%rowtype;
  v_period_id uuid;
  v_credits integer;
begin
  if p_user_id is null or nullif(p_stripe_subscription_id, '') is null
     or nullif(p_stripe_invoice_id, '') is null
     or p_period_start is null or p_period_end is null
     or p_period_end <= p_period_start then
    raise exception 'Invalid paid period details' using errcode = '22023';
  end if;

  select s.* into v_subscription
  from public.pdf_studio_subscriptions s
  where s.user_id = p_user_id
    and s.stripe_subscription_id = p_stripe_subscription_id
    and s.status in ('active','trialing')
  for update;

  if not found then
    raise exception 'Active PDF Studio subscription not found' using errcode = 'P0002';
  end if;

  select monthly_credits into v_credits
  from public.pdf_studio_plans
  where plan_key = v_subscription.plan_key and active = true;
  if not found or v_credits <> 500 then
    raise exception 'PDF Studio plan is inactive or has invalid credit configuration' using errcode = 'P0001';
  end if;

  insert into public.pdf_studio_credit_periods
    (user_id, subscription_id, stripe_invoice_id, period_start, period_end,
     credits_granted, credits_remaining, status)
  values
    (p_user_id, v_subscription.id, p_stripe_invoice_id, p_period_start, p_period_end,
     v_credits, v_credits, 'active')
  on conflict (stripe_invoice_id) do nothing
  returning id into v_period_id;

  if v_period_id is null then
    select id into v_period_id from public.pdf_studio_credit_periods
    where stripe_invoice_id = p_stripe_invoice_id and user_id = p_user_id;
    if v_period_id is null then
      raise exception 'Invoice id is already associated with another user' using errcode = '23505';
    end if;
    return v_period_id;
  end if;

  insert into public.pdf_studio_credit_transactions
    (user_id, period_id, transaction_type, amount, idempotency_key, description)
  values
    (p_user_id, v_period_id, 'grant', v_credits,
     'pdf-grant:' || p_stripe_invoice_id, '500 monthly PDF Studio Pro credits');

  update public.pdf_studio_subscriptions
    set current_period_start = p_period_start,
        current_period_end = p_period_end,
        updated_at = now()
    where id = v_subscription.id;

  return v_period_id;
end;
$$;

revoke all on function public.pdf_studio_reserve_standard_pdf(uuid) from public, anon;
grant execute on function public.pdf_studio_reserve_standard_pdf(uuid) to authenticated;
revoke all on function public.pdf_studio_settle_standard_pdf(uuid,boolean,text,text) from public, anon, authenticated;
grant execute on function public.pdf_studio_settle_standard_pdf(uuid,boolean,text,text) to service_role;
revoke all on function public.pdf_studio_grant_period_credits(uuid,text,text,timestamptz,timestamptz) from public, anon, authenticated;
grant execute on function public.pdf_studio_grant_period_credits(uuid,text,text,timestamptz,timestamptz) to service_role;

commit;

-- No rollover: only a period whose period_start <= now() < period_end can be
-- reserved against. Unused credits in an earlier period are never transferred.
-- Preview validation must include concurrent reservations, replayed request IDs,
-- duplicate Stripe invoice events, and failed-job refunds before any production use.
