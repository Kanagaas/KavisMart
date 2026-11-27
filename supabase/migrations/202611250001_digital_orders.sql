-- KavisMart digital order ledger. Apply only after backing up and reviewing the target Supabase project.
create table if not exists public.digital_orders (
 id uuid primary key default gen_random_uuid(),
 stripe_session_id text not null unique,
 product_id text not null check(product_id in ('v2','v3','bundle')),
 customer_email text not null,
 amount_total integer not null check(amount_total>=0),
 currency text not null,
 payment_intent text,
 paid_at timestamptz not null,
 expires_at timestamptz not null,
 delivery_email_sent boolean not null default false,
 delivery_claimed_at timestamptz,
 created_at timestamptz not null default now()
);
alter table public.digital_orders add column if not exists delivery_claimed_at timestamptz;
alter table public.digital_orders enable row level security;
revoke all on public.digital_orders from anon,authenticated;
grant all on public.digital_orders to service_role;
create index if not exists digital_orders_email_created_idx on public.digital_orders(customer_email,created_at desc);