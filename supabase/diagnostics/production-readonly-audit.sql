-- KavisMart read-only Supabase audit. SELECT-only; safe to run in SQL Editor.
-- Does not alter tables, policies, grants, data, functions or auth settings.
-- Run against the intended project and save the results securely.

-- 1) Table existence, RLS state and row estimates for public tables.
select n.nspname as schema_name, c.relname as table_name,
       c.relrowsecurity as rls_enabled, c.relforcerowsecurity as rls_forced,
       c.reltuples::bigint as estimated_rows
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relkind='r'
order by c.relname;

-- 2) Actual projects columns and types (compare with Studio code).
select table_schema, table_name, ordinal_position, column_name,
       data_type, is_nullable, column_default
from information_schema.columns
where table_schema='public' and table_name='projects'
order by ordinal_position;

-- 3) Constraints and unique keys on projects.
select con.conname, con.contype, pg_get_constraintdef(con.oid) as definition
from pg_constraint con
join pg_class t on t.oid=con.conrelid
join pg_namespace n on n.oid=t.relnamespace
where n.nspname='public' and t.relname='projects'
order by con.conname;

-- 4) RLS policies on projects (inspect roles, commands and expressions).
select schemaname, tablename, policyname, permissive, roles,
       cmd, qual, with_check
from pg_policies
where schemaname='public' and tablename='projects'
order by policyname;

-- 5) Table privileges. Review anon/authenticated access against intended policy.
select grantee, privilege_type, is_grantable
from information_schema.role_table_grants
where table_schema='public' and table_name='projects'
order by grantee, privilege_type;

-- 6) Indexes on projects, including uniqueness useful for duplicate prevention.
select indexname, indexdef
from pg_indexes
where schemaname='public' and tablename='projects'
order by indexname;

-- 7) Check for duplicate Studio workspaces by owner/app_key.
-- Counts only; does not expose project content.
select user_id, app_key, count(*) as workspace_count
from public.projects
where app_key='creator-studio-workspace'
group by user_id, app_key
having count(*) > 1
order by workspace_count desc;

-- Note: If the projects table or one of its columns is absent, that query
-- will report an error. Record it; do not create or alter schema based on guesses.
