-- KavisMart V3 compatibility/security migration for cloud project helper.
-- Additive only: no rows are deleted. Review before applying in production.
begin;
alter table public.projects add column if not exists title text;
alter table public.projects add column if not exists app_key text;
alter table public.projects add column if not exists content jsonb not null default '{}'::jsonb;
alter table public.projects add column if not exists updated_at timestamptz not null default now();
-- Compatibility backfill safely supports name-only and title-based schemas.
do $$ begin
 if exists(select 1 from information_schema.columns where table_schema='public' and table_name='projects' and column_name='name') then
  execute 'update public.projects set title = coalesce(nullif(title, ''''), nullif(name, ''''), ''Untitled project'') where title is null or title = ''''';
 else
  update public.projects set title = coalesce(nullif(title,''),'Untitled project') where title is null or title='';
 end if;
end $$;
update public.projects set app_key = coalesce(nullif(app_key,''),'studio') where app_key is null or app_key='';
alter table public.projects alter column title set default 'Untitled project';
alter table public.projects alter column app_key set default 'studio';
alter table public.projects alter column title set not null;
alter table public.projects alter column app_key set not null;
alter table public.projects enable row level security;
alter table public.projects force row level security;
drop policy if exists "projects_select_own" on public.projects;
drop policy if exists "projects_insert_own" on public.projects;
drop policy if exists "projects_update_own" on public.projects;
drop policy if exists "projects_delete_own" on public.projects;
drop policy if exists "Users can view own projects" on public.projects;
drop policy if exists "Users can insert own projects" on public.projects;
drop policy if exists "Users can update own projects" on public.projects;
drop policy if exists "Users can delete own projects" on public.projects;
create policy "projects_select_own" on public.projects for select to authenticated using (user_id = (select auth.uid()));
create policy "projects_insert_own" on public.projects for insert to authenticated with check (user_id = (select auth.uid()));
create policy "projects_update_own" on public.projects for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "projects_delete_own" on public.projects for delete to authenticated using (user_id = (select auth.uid()));
create index if not exists projects_user_id_updated_at_idx on public.projects(user_id, updated_at desc);
grant select, insert, update, delete on public.projects to authenticated;
revoke all on public.projects from anon;
commit;
-- Test with separate accounts and confirm RLS before public release.
