-- KavisMart cloud-save schema compatibility repair (additive only).
-- REVIEW and back up before applying. This does not grant broader access.
begin;
alter table public.projects add column if not exists title text;
alter table public.projects add column if not exists app_key text;
do $ begin\n  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='projects' and column_name='name') then\n    execute 'update public.projects set title = coalesce(nullif(btrim(title), ''''), nullif(btrim(name), ''''), ''Untitled project'') where title is null or btrim(title) = ''''';';\n  else\n    update public.projects set title = 'Untitled project' where title is null or btrim(title) = '';\n  end if;\nend $;
update public.projects set app_key = 'studio' where app_key is null or btrim(app_key) = '';
alter table public.projects alter column title set default 'Untitled project';
alter table public.projects alter column app_key set default 'studio';
alter table public.projects alter column title set not null;
alter table public.projects alter column app_key set not null;
create index if not exists projects_user_app_updated_idx on public.projects(user_id, app_key, updated_at desc);
alter table public.projects enable row level security;
alter table public.projects force row level security;
drop policy if exists "Users can view own projects" on public.projects;\ndrop policy if exists "Users can insert own projects" on public.projects;\ndrop policy if exists "Users can update own projects" on public.projects;\ndrop policy if exists "Users can delete own projects" on public.projects;\ndrop policy if exists "projects_select_own" on public.projects;\ndrop policy if exists "projects_insert_own" on public.projects;\ndrop policy if exists "projects_update_own" on public.projects;\ndrop policy if exists "projects_delete_own" on public.projects;\ndrop policy if exists "km_projects_select_own" on public.projects;
drop policy if exists "km_projects_insert_own" on public.projects;
drop policy if exists "km_projects_update_own" on public.projects;
drop policy if exists "km_projects_delete_own" on public.projects;
create policy "km_projects_select_own" on public.projects for select to authenticated using (user_id = (select auth.uid()));
create policy "km_projects_insert_own" on public.projects for insert to authenticated with check (user_id = (select auth.uid()));
create policy "km_projects_update_own" on public.projects for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "km_projects_delete_own" on public.projects for delete to authenticated using (user_id = (select auth.uid()));
grant select, insert, update, delete on public.projects to authenticated;
revoke all on public.projects from anon;
commit;
