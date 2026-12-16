-- Draft only: review against the existing KavisMart schema before applying.
create table if not exists public.km_dpf_products (
  sku text primary key,
  name text not null,
  currency text not null default 'USD',
  price_cents integer not null check (price_cents >= 0),
  active boolean not null default true,
  file_key text,
  created_at timestamptz not null default now()
);

create table if not exists public.km_dpf_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sku text not null references public.km_dpf_products(sku),
  provider text not null check (provider in ('stripe','razorpay')),
  provider_order_id text,
  provider_payment_id text,
  amount_cents integer not null check (amount_cents >= 0),
  currency text not null,
  status text not null check (status in ('pending','paid','failed','refunded')),
  created_at timestamptz not null default now(),
  unique(provider, provider_payment_id)
);

create table if not exists public.km_dpf_entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sku text not null references public.km_dpf_products(sku),
  order_id uuid not null references public.km_dpf_orders(id),
  granted_at timestamptz not null default now(),
  unique(user_id, sku, order_id)
);

create table if not exists public.km_dpf_webhook_events (
  provider text not null,
  event_id text not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  primary key(provider, event_id)
);

alter table public.km_dpf_products enable row level security;
alter table public.km_dpf_orders enable row level security;
alter table public.km_dpf_entitlements enable row level security;
alter table public.km_dpf_webhook_events enable row level security;

create policy "public can read active DPF products"
on public.km_dpf_products for select
using (active = true);

create policy "users read own DPF orders"
on public.km_dpf_orders for select to authenticated
using (auth.uid() = user_id);

create policy "users read own DPF entitlements"
on public.km_dpf_entitlements for select to authenticated
using (auth.uid() = user_id);

-- No client insert/update policies: trusted server role only.
-- Never expose SUPABASE_SERVICE_ROLE_KEY to browser code.
