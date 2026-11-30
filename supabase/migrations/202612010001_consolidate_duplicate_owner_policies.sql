-- Consolidate duplicate owner-scoped policies after confirming identical predicates.
-- Keep the canonical km_projects_*_own_v1 policies and profile_*_own policies.
-- This migration is additive with respect to data; it only removes redundant policies.
begin;

drop policy if exists "Users can view own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;

drop policy if exists "projects_delete_own" on public.projects;
drop policy if exists "projects_insert_own" on public.projects;
drop policy if exists "projects_select_own" on public.projects;
drop policy if exists "projects_update_own" on public.projects;

commit;
