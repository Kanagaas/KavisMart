-- KavisMart Studio Phase 4: READ-ONLY Supabase schema/security preflight
-- Run in Supabase SQL Editor. This script does NOT modify data or policies.

-- 1) Actual columns and types for public.projects
select column_name, data_type, udt_name, is_nullable, column_default
from information_schema.columns
where table_schema='public' and table_name='projects'
order by ordinal_position;

-- 2) Constraints (primary key, foreign keys, unique constraints)
select conname, contype, pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid='public.projects'::regclass
order by contype, conname;

-- 3) Indexes
select indexname, indexdef
from pg_indexes
where schemaname='public' and tablename='projects'
order by indexname;

-- 4) RLS flags
select c.relname, c.relrowsecurity as rls_enabled, c.relforcerowsecurity as rls_forced
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname='projects';

-- 5) Existing policies
select policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname='public' and tablename='projects'
order by policyname;

-- 6) Table grants (inspect; don't infer security from grants alone)
select grantee, privilege_type
from information_schema.table_privileges
where table_schema='public' and table_name='projects'
order by grantee, privilege_type;

-- 7) Duplicate creator-studio workspace records per user (metadata only)
select user_id, app_key, count(*) as rows_per_user
from public.projects
where app_key='creator-studio-workspace'
group by user_id, app_key
having count(*) > 1
order by rows_per_user desc;
