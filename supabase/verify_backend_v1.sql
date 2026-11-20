-- KavisMart Backend V1 verification
select table_name, rowsecurity
from pg_tables
where schemaname='public'
and table_name in ('profiles','projects','user_credits','subscriptions','credit_transactions')
order by table_name;

select tablename, policyname, cmd
from pg_policies
where schemaname='public'
and tablename in ('profiles','projects','user_credits','subscriptions','credit_transactions')
order by tablename, policyname;

select routine_name
from information_schema.routines
where routine_schema='public'
and routine_name='consume_credits';
