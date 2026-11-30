-- KavisMart backend auth / RLS inventory checks
-- READ ONLY: safe to run in Supabase SQL Editor. No DDL or data mutation.
-- Run as a database owner to inspect policy/grant/function metadata.

-- 1) RLS state for public application tables.
select
  c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as rls_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
order by c.relname;

-- 2) Policies and owner predicates.
select
  tablename,
  policyname,
  roles,
  cmd,
  qual as using_expression,
  with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- 3) Browser-role table privileges for sensitive server-owned tables.
-- RLS with no policies already blocks ordinary rows; this additionally shows
-- whether anon/authenticated have table-level privileges to review.
select
  table_name,
  has_table_privilege('anon', format('public.%I', table_name), 'SELECT') as anon_select,
  has_table_privilege('anon', format('public.%I', table_name), 'INSERT') as anon_insert,
  has_table_privilege('anon', format('public.%I', table_name), 'UPDATE') as anon_update,
  has_table_privilege('authenticated', format('public.%I', table_name), 'SELECT') as authenticated_select,
  has_table_privilege('authenticated', format('public.%I', table_name), 'INSERT') as authenticated_insert,
  has_table_privilege('authenticated', format('public.%I', table_name), 'UPDATE') as authenticated_update
from (values ('kas_payment_events'), ('km_product_files'), ('km_stripe_events')) as t(table_name);

-- 4) Privileged RPC execution posture.
select
  p.proname,
  pg_get_function_identity_arguments(p.oid) as arguments,
  p.prosecdef as security_definer,
  p.proconfig as function_settings,
  has_function_privilege('anon', p.oid, 'EXECUTE') as anon_execute,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_execute
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('consume_credits', 'process_km_stripe_event')
order by p.proname;

-- 5) Duplicate policy inventory for profiles/projects (review only).
select tablename, cmd, roles, qual, with_check, count(*) as matching_policy_count
from pg_policies
where schemaname = 'public'
  and tablename in ('profiles', 'projects')
group by tablename, cmd, roles, qual, with_check
having count(*) > 1
order by tablename, cmd;
