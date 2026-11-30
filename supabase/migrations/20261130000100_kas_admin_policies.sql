-- KavisMart Automation Studio admin-only policies.
-- Apply only after assigning app_metadata.role = 'admin' to a trusted administrator.
-- Never use user_metadata for authorization; users can edit it themselves.

drop policy if exists kas_commands_admin_manage on public.kas_commands;
create policy kas_commands_admin_manage on public.kas_commands for all to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists kas_plans_admin_manage on public.kas_plans;
create policy kas_plans_admin_manage on public.kas_plans for all to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists kas_subscriptions_admin_read on public.kas_subscriptions;
create policy kas_subscriptions_admin_read on public.kas_subscriptions for select to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists kas_payment_events_admin_read on public.kas_payment_events;
create policy kas_payment_events_admin_read on public.kas_payment_events for select to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
