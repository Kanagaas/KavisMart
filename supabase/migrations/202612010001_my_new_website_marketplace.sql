-- My New Website marketplace foundation.
-- Review and back up the target Supabase project before applying.
-- This migration is additive; it does not modify existing KavisMart tables.

create table if not exists public.mnw_products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (length(slug) between 2 and 120),
  title text not null check (length(title) between 2 and 180),
  short_description text not null default '' check (length(short_description) <= 280),
  description text not null default '' check (length(description) <= 10000),
  category text not null default 'Other' check (length(category) <= 80),
  product_type text not null default 'Digital download' check (length(product_type) <= 80),
  price_minor integer check (price_minor is null or price_minor >= 0),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  cover_image_url text,
  tags text[] not null default '{}',
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists mnw_products_published_created_idx on public.mnw_products (is_published, created_at desc);
create index if not exists mnw_products_category_idx on public.mnw_products (category);

create table if not exists public.mnw_saved_products (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.mnw_products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
create index if not exists mnw_saved_products_user_created_idx on public.mnw_saved_products (user_id, created_at desc);

create table if not exists public.mnw_contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null check (length(name) between 1 and 80),
  email text not null check (length(email) between 3 and 254),
  subject text not null check (length(subject) between 2 and 120),
  message text not null check (length(message) between 10 and 3000),
  status text not null default 'received' check (status in ('received','in_progress','resolved')),
  created_at timestamptz not null default now()
);
create index if not exists mnw_contact_messages_user_created_idx on public.mnw_contact_messages (user_id, created_at desc);

alter table public.mnw_products enable row level security;
alter table public.mnw_saved_products enable row level security;
alter table public.mnw_contact_messages enable row level security;

drop policy if exists "Published products are visible to everyone" on public.mnw_products;
create policy "Published products are visible to everyone" on public.mnw_products for select to anon, authenticated using (is_published = true);

drop policy if exists "Users read their saved products" on public.mnw_saved_products;
create policy "Users read their saved products" on public.mnw_saved_products for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users save their own products" on public.mnw_saved_products;
create policy "Users save their own products" on public.mnw_saved_products for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users remove their own saved products" on public.mnw_saved_products;
create policy "Users remove their own saved products" on public.mnw_saved_products for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Visitors submit contact messages" on public.mnw_contact_messages;
create policy "Visitors submit contact messages" on public.mnw_contact_messages for insert to anon, authenticated with check (user_id is null or user_id = (select auth.uid()));
drop policy if exists "Users read their own contact messages" on public.mnw_contact_messages;
create policy "Users read their own contact messages" on public.mnw_contact_messages for select to authenticated using ((select auth.uid()) = user_id);

revoke all on public.mnw_products from anon, authenticated;
grant select on public.mnw_products to anon, authenticated;
revoke all on public.mnw_saved_products from anon, authenticated;
grant select, insert, delete on public.mnw_saved_products to authenticated;
revoke all on public.mnw_contact_messages from anon, authenticated;
grant insert on public.mnw_contact_messages to anon, authenticated;
grant select on public.mnw_contact_messages to authenticated;

-- Browser clients cannot publish products or change enquiry status.
