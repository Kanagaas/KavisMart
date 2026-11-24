-- KavisMart Live Catalog V1
-- Run in Supabase SQL Editor. Public visitors can read published catalog entries only.
create table if not exists public.catalog_products (
 id uuid primary key default gen_random_uuid(),
 title text not null,
 slug text unique,
 description text,
 tier text not null default 'free' check (tier in ('free','pro')),
 price_label text,
 href text,
 icon text,
 cta_label text,
 planned boolean not null default false,
 sort_order integer not null default 100,
 status text not null default 'draft' check (status in ('draft','published','archived')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

alter table public.catalog_products enable row level security;

 drop policy if exists catalog_public_read_published on public.catalog_products;
create policy catalog_public_read_published on public.catalog_products for select to anon, authenticated using (status='published');

revoke insert, update, delete, truncate, references, trigger on public.catalog_products from anon, authenticated;
grant select on public.catalog_products to anon, authenticated;

insert into public.catalog_products (title,slug,description,tier,price_label,href,icon,planned,status,sort_order) values
('AI Ebook Planner','ai-ebook-planner','Outline a book concept, audience and content plan.','free','Free','/tools/ebook-planner.html','▤',false,'published',10),
('Prompt Starter','prompt-starter','Plan useful prompts for creator and seller tasks.','free','Free','/tools/prompt-starter.html','✦',false,'published',20),
('Digital Product Checklist','digital-product-checklist','Structure the steps from idea to product preparation.','free','Free','/tools/product-checklist.html','◈',false,'published',30),
('AI Ebook Studio','ai-ebook-studio','Premium ebook planning, production and export workflows.','pro','Pro','https://studio.kavismart.com/','✧',true,'published',40),
('Digital Product Factory','digital-product-factory','Product development workflows and creator asset planning.','pro','Pro','https://studio.kavismart.com/','▧',true,'published',50),
('Etsy Seller AI Studio','etsy-seller-ai-studio','Listing, positioning and promotion workflow tools.','pro','Pro','https://studio.kavismart.com/','↗',true,'published',60)
on conflict (slug) do nothing;
