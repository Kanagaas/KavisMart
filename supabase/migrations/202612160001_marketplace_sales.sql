-- KavisMart Multi-Marketplace Integration V1
-- Stores minimal financial event metadata only; no buyer PII or payment credentials.
create table if not exists public.marketplace_sales (
  id uuid primary key default gen_random_uuid(),
  marketplace text not null check (marketplace in ('etsy','payhip','gumroad','amazon_kdp','creative_market','appsumo')),
  external_event_id text not null,
  external_order_id text,
  product_sku text,
  external_product_id text,
  event_type text not null check (event_type in ('paid','refunded','subscription.created','subscription.deleted','royalty','sale','adjustment')),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  gross_minor bigint not null default 0,
  fee_minor bigint not null default 0,
  net_minor bigint not null default 0,
  occurred_at timestamptz,
  source_reference text,
  payload_hash text not null,
  created_at timestamptz not null default now(),
  constraint marketplace_sales_external_event_unique unique (marketplace, external_event_id)
);

create index if not exists marketplace_sales_occurred_at_idx
  on public.marketplace_sales (occurred_at desc);
create index if not exists marketplace_sales_sku_idx
  on public.marketplace_sales (product_sku);

alter table public.marketplace_sales enable row level security;
revoke all on table public.marketplace_sales from anon, authenticated;
grant all on table public.marketplace_sales to service_role;

comment on table public.marketplace_sales is
  'Minimal marketplace financial events. Service-role only; do not store buyer emails, names, IP addresses or payment details.';
