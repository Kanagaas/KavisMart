-- Read-only privilege regression checks for KavisMart Auth hardening.
-- Run after the migration in a disposable Supabase development branch.
-- Expected result: every assertion passes; this script does not modify data.

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles','projects','user_credits','subscriptions','credit_transactions'
  ] LOOP
    IF has_table_privilege('anon', format('public.%I', t), 'SELECT')
       OR has_table_privilege('anon', format('public.%I', t), 'INSERT')
       OR has_table_privilege('anon', format('public.%I', t), 'UPDATE')
       OR has_table_privilege('anon', format('public.%I', t), 'DELETE') THEN
      RAISE EXCEPTION 'anon retains a table privilege on public.%', t;
    END IF;
  END LOOP;

  IF NOT has_table_privilege('authenticated', 'public.profiles', 'SELECT')
     OR NOT has_table_privilege('authenticated', 'public.profiles', 'UPDATE')
     OR has_table_privilege('authenticated', 'public.projects', 'SELECT')
     OR NOT has_table_privilege('authenticated', 'public.projects', 'INSERT')
     OR NOT has_table_privilege('authenticated', 'public.projects', 'UPDATE')
     OR NOT has_table_privilege('authenticated', 'public.projects', 'DELETE')
     OR NOT has_table_privilege('authenticated', 'public.user_credits', 'SELECT')
     OR NOT has_table_privilege('authenticated', 'public.subscriptions', 'SELECT')
     OR NOT has_table_privilege('authenticated', 'public.credit_transactions', 'SELECT') THEN
    RAISE EXCEPTION 'Expected authenticated read/profile/project privileges are missing';
  END IF;

  FOREACH t IN ARRAY ARRAY['profiles','user_credits','subscriptions','credit_transactions'] LOOP
    IF has_table_privilege('authenticated', format('public.%I', t), 'INSERT')
       OR has_table_privilege('authenticated', format('public.%I', t), 'DELETE') THEN
      RAISE EXCEPTION 'authenticated retains unexpected write privilege on public.%', t;
    END IF;
  END LOOP;

  IF has_table_privilege('authenticated', 'public.user_credits', 'UPDATE')
     OR has_table_privilege('authenticated', 'public.subscriptions', 'UPDATE')
     OR has_table_privilege('authenticated', 'public.credit_transactions', 'UPDATE') THEN
    RAISE EXCEPTION 'authenticated retains an unexpected UPDATE privilege on billing/credit tables';
  END IF;

  IF NOT has_table_privilege('anon', 'public.kas_payment_events', 'SELECT') = false
     OR NOT has_table_privilege('authenticated', 'public.kas_payment_events', 'SELECT') = false
     OR NOT has_table_privilege('anon', 'public.km_product_files', 'SELECT') = false
     OR NOT has_table_privilege('authenticated', 'public.km_product_files', 'SELECT') = false
     OR NOT has_table_privilege('anon', 'public.km_stripe_events', 'SELECT') = false
     OR NOT has_table_privilege('authenticated', 'public.km_stripe_events', 'SELECT') = false THEN
    RAISE EXCEPTION 'Server-only table SELECT privilege regression detected';
  END IF;
END $$;

SELECT 'PASS: least-privilege table grant assertions' AS result;
