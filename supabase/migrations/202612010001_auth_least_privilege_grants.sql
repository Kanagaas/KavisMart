-- KavisMart Auth hardening: least-privilege browser table grants.
-- RLS remains enabled. This migration narrows SQL privileges without changing
-- row policies, user data, triggers, or server-side service-role access.
-- Apply only after reviewing the release checklist and testing on a Supabase branch.

REVOKE ALL PRIVILEGES ON TABLE
  public.profiles,
  public.projects,
  public.user_credits,
  public.subscriptions,
  public.credit_transactions
FROM anon;

REVOKE ALL PRIVILEGES ON TABLE
  public.profiles,
  public.projects,
  public.user_credits,
  public.subscriptions,
  public.credit_transactions
FROM authenticated;

-- Profiles: users may read/update their own profile. Profile creation remains
-- the trusted auth.users trigger's responsibility.
GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;

-- Projects: preserve the existing owner-scoped CRUD experience.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.projects TO authenticated;

-- Billing and credit state is read-only from the browser. Grants, deductions,
-- subscription mutations and ledger writes remain server-side operations.
GRANT SELECT ON TABLE
  public.user_credits,
  public.subscriptions,
  public.credit_transactions
TO authenticated;
