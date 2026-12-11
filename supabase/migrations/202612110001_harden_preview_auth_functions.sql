-- Harden trigger/event-trigger functions in the isolated Deployment preview project.
-- Trigger execution is preserved; direct RPC execution by API roles is removed.
begin;

-- The function fully qualifies public.profiles, so it needs no public search_path.
alter function public.handle_new_user() set search_path = pg_catalog;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Event-trigger functions are database DDL hooks, not client RPC endpoints.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

commit;
