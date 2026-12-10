-- Read-only regression checks for the AI credit refund RPC.
do $$
declare
  v_oid oid;
  v_definer boolean;
  v_config text[];
begin
  select p.oid, p.prosecdef, p.proconfig
    into v_oid, v_definer, v_config
    from pg_proc p
    join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public'
      and p.proname='refund_credits'
      and pg_get_function_identity_arguments(p.oid)='p_user_id uuid, p_amount integer, p_description text, p_reference_id text';

  if v_oid is null then raise exception 'refund_credits function is missing'; end if;
  if not v_definer then raise exception 'refund_credits must execute with controlled definer rights'; end if;
  if not coalesce(v_config @> array['search_path=""'], false) then
    raise exception 'refund_credits must pin an empty search_path';
  end if;
  if has_function_privilege('anon', v_oid, 'EXECUTE')
     or has_function_privilege('authenticated', v_oid, 'EXECUTE') then
    raise exception 'Browser roles must not execute refund_credits';
  end if;
  if not has_function_privilege('service_role', v_oid, 'EXECUTE') then
    raise exception 'service_role must execute refund_credits';
  end if;
  if not exists (
    select 1 from pg_indexes
    where schemaname='public' and indexname='credit_transactions_one_refund_per_usage'
  ) then raise exception 'idempotent refund index is missing'; end if;
end $$;
select 'PASS: AI credit refund server-only ACL and idempotency checks' as result;
