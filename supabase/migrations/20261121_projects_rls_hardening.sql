-- KavisMart: project ownership and RLS hardening
-- REVIEW before execution: projects table must have id (UUID), user_id (UUID),
-- title, app_key, content (JSON/JSONB), updated_at.
begin;
alter table public.projects enable row level security;
alter table public.projects force row level security;
drop policy if exists "projects_select_own" on public.projects;
drop policy if exists "projects_insert_own" on public.projects;
drop policy if exists "projects_update_own" on public.projects;
drop policy if exists "projects_delete_own" on public.projects;
create policy "projects_select_own" on public.projects for select to authenticated using (user_id = (select auth.uid()));
create policy "projects_insert_own" on public.projects for insert to authenticated with check (user_id = (select auth.uid()));
create policy "projects_update_own" on public.projects for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "projects_delete_own" on public.projects for delete to authenticated using (user_id = (select auth.uid()));
create index if not exists projects_user_id_updated_at_idx on public.projects(user_id, updated_at desc);
grant select, insert, update, delete on public.projects to authenticated;
revoke all on public.projects from anon;
commit;
-- Test with two accounts before production use. Never use service-role key in browser.
