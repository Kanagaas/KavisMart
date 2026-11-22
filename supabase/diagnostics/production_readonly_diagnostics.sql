-- KavisMart production diagnostics (READ ONLY)
-- Run in Supabase SQL Editor. This script intentionally performs no writes.

-- 1) Relevant table columns and types
select table_name, column_name, data_type, udt_name, is_nullable, column_default
from information_schema.columns
where table_schema='public'
  and table_name in ('profiles','projects','user_credits','subscriptions','credit_transactions')
order by table_name, ordinal_position;

-- 2) RLS status
select schemaname, tablename, rowsecurity, coalesce(forced, false) as force_rls
from pg_tables t
left join pg_class c on c.relname=t.tablename
left join pg_namespace n on n.nspname=t.schemaname and n.oid=c.relnamespace
where schemaname='public'
  and tablename in ('profiles','projects','user_credits','subscriptions','credit_transactions')
order by tablename;

-- 3) Policies (definition details)
select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname='public'
  and tablename in ('profiles','projects','user_credits','subscriptions','credit_transactions')
order by tablename, policyname;

-- 4) Grants to anon/authenticated
select table_schema, table_name, grantee, privilege_type
from information_schema.table_privileges
where table_schema='public'
  and table_name in ('profiles','projects','user_credits','subscriptions','credit_transactions')
  and grantee in ('anon','authenticated')
order by table_name, grantee, privilege_type;

-- 5) Functions related to credit consumption and signup trigger
select routine_schema, routine_name, routine_type, data_type
from information_schema.routines
where routine_schema='public'
  and routine_name in ('consume_credits','handle_new_user')
order by routine_name;

-- 6) Trigger inventory
select event_object_schema, event_object_table, trigger_name, action_timing, event_manipulation
from information_schema.triggers
where event_object_schema='auth' or event_object_schema='public'
order by event_object_schema, event_object_table, trigger_name;
