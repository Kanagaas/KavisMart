-- Isolated order ledger for the KavisMart 7-day launch campaign.
-- Apply only to a dedicated campaign staging database after owner approval.
create table if not exists public.campaign_digital_orders (
  id uuid primary key default gen_random_uuid(),
  stripe_session_id text not null unique,
  campaign_id text not null check (campaign_id = '7-day-1000'),
  product_id text not null check (product_id in ('starter', 'bundle', 'launch_setup')),
  customer_email text not null,
  amount_total bigint check (amount_total is null or amount_total >= 0),
  currency text not null default 'usd' check (char_length(currency) = 3),
  payment_intent text,
  paid_at timestamptz not null,
  expires_at timestamptz,
  delivery_email_sent boolean not null default false,
  delivery_claimed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint campaign_download_expiry_check
    check ((product_id = 'launch_setup' and expires_at is null) or (product_id <> 'launch_setup' and expires_at is not null))
);

create index if not exists campaign_digital_orders_expiry_idx
  on public.campaign_digital_orders (expires_at)
  where expires_at is not null;

alter table public.campaign_digital_orders enable row level security;
revoke all on table public.campaign_digital_orders from anon, authenticated;
grant select, insert, update on table public.campaign_digital_orders to service_role;
