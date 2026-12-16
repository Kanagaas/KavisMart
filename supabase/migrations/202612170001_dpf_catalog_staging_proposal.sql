-- PROPOSAL ONLY: review and adapt against the dedicated staging project's existing schema.
-- This migration has NOT been applied to any Supabase project.
create table if not exists public.dpf_products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  slug text not null unique,
  title text not null,
  description text,
  status text not null default 'draft'
    check (status in ('draft','review','approved','published','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.dpf_product_versions (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.dpf_products(id) on delete restrict,
  version text not null,
  manifest jsonb not null default '{}'::jsonb,
  storage_prefix text not null,
  checksum_sha256 text,
  qa_status text not null default 'pending'
    check (qa_status in ('pending','passed','failed','manual_review')),
  created_at timestamptz not null default now(),
  unique(product_id, version)
);

create table if not exists public.dpf_entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  product_id uuid not null references public.dpf_products(id) on delete restrict,
  provider text not null check (provider in ('stripe','razorpay','manual')),
  provider_order_id text,
  status text not null default 'active'
    check (status in ('active','revoked','refunded')),
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index if not exists dpf_versions_product_idx on public.dpf_product_versions(product_id);
create index if not exists dpf_entitlements_user_idx on public.dpf_entitlements(user_id);
create index if not exists dpf_entitlements_product_idx on public.dpf_entitlements(product_id);

alter table public.dpf_products enable row level security;
alter table public.dpf_product_versions enable row level security;
alter table public.dpf_entitlements enable row level security;

-- Public catalogue reads only published product records.
create policy "Public can read published DPF products"
on public.dpf_products for select
to anon, authenticated
using (status = 'published');

-- Customers can read only their own entitlement rows.
create policy "Users can read own DPF entitlements"
on public.dpf_entitlements for select
to authenticated
using (auth.uid() = user_id);

-- No client insert/update/delete policies are intentionally provided.
-- All writes, payment processing, publishing and signed-download issuance
-- must be performed by trusted server-side functions with authorization.
-- Product version storage keys must never be exposed by public catalogue APIs.
