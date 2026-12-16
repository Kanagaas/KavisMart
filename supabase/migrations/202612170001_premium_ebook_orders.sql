-- Extend the existing paid digital-order ledger for the premium ebook catalogue.
-- Apply to the intended staging Supabase project only after reviewing the target and taking a backup.
alter table public.digital_orders drop constraint if exists digital_orders_product_id_check;
alter table public.digital_orders add constraint digital_orders_product_id_check check (
  product_id in ('v2','v3','bundle', 'ebook_01', 'ebook_02', 'ebook_03', 'ebook_04', 'ebook_05', 'ebook_06', 'ebook_07', 'ebook_08', 'ebook_09', 'ebook_10', 'ebook_bundle')
);
