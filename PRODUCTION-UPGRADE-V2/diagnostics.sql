-- KavisMart production diagnostics — READ ONLY
-- No CREATE/ALTER/DROP/INSERT/UPDATE/DELETE statements.
-- Run in Supabase SQL Editor; inspect outputs individually.

-- 1. User tables and RLS flags
select n.nspname as schemaname, c.relname as tablename,
       c.relrowsecurity as rowsecurity, c.relforcerowsecurity as forcerowsecurity
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by c.relname;

-- 2. Table columns and types
select table_schema, table_name, column_name, data_type, udt_name,
       is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
order by table_name, ordinal_position;

-- 3. Policies — expression and target role review
select schemaname, tablename, policyname, permissive, roles,
       cmd, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- 4. Table grants
select table_schema, table_name, grantee, privilege_type
from information_schema.table_privileges
where table_schema = 'public'
order by table_name, grantee, privilege_type;

-- 5. Functions in public schema (review SECURITY DEFINER/search_path)
select n.nspname as schema_name, p.proname as function_name,
       pg_get_function_identity_arguments(p.oid) as arguments,
       p.prosecdef as security_definer,
       p.proconfig as function_settings,
       pg_get_functiondef(p.oid) as definition
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
order by p.proname;

-- 6. Indexes on public tables
select schemaname, tablename, indexname, indexdef
from pg_indexes
where schemaname = 'public'
order by tablename, indexname;

-- 7. Constraint inventory
select tc.table_name, tc.constraint_name, tc.constraint_type,
       kcu.column_name, ccu.table_name as referenced_table,
       ccu.column_name as referenced_column
from information_schema.table_constraints tc
left join information_schema.key_column_usage kcu
  on tc.constraint_name = kcu.constraint_name
  and tc.table_schema = kcu.table_schema
  and tc.table_name = kcu.table_name
left join information_schema.constraint_column_usage ccu
  on tc.constraint_name = ccu.constraint_name
  and tc.table_schema = ccu.table_schema
  and tc.table_name = ccu.table_name
where tc.table_schema = 'public'
order by tc.table_name, tc.constraint_name;

-- 8. Check the expected projects table shape (presence only)
select column_name, data_type, udt_name, is_nullable
from information_schema.columns
where table_schema='public' and table_name='projects'
order by ordinal_position;

-- 9. Check extensions (inventory only)
select extname, extversion from pg_extension order by extname;
