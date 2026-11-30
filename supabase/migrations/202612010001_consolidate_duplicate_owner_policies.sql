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

-- Keep public read access only where explicit published/active SELECT policies exist.
revoke all privileges on table public.kas_commands from anon;
grant select on table public.kas_commands to anon;
revoke all privileges on table public.kas_plans from anon;
grant select on table public.kas_plans to anon;
revoke all privileges on table public.kas_subscriptions from anon;

-- Authenticated administrators retain command/plan management through the
-- existing app_metadata-based RLS policies. Subscription writes remain webhook-only.
revoke truncate, references, trigger on table public.kas_commands from authenticated;
revoke truncate, references, trigger on table public.kas_plans from authenticated;
revoke insert, update, delete, truncate, references, trigger on table public.kas_subscriptions from authenticated;
grant select, insert, update, delete on table public.kas_commands to authenticated;
grant select, insert, update, delete on table public.kas_plans to authenticated;
grant select on table public.kas_subscriptions to authenticated;

commit;
