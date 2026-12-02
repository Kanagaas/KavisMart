# KavisMart Backend Auth — Release Plan (2026-12-01)

## Inspected baseline
- Repository: Kanagaas/KavisMart; default branch: main.
- Supabase project: KavisMart; project ref: uyazlcqecuxfvkvvcxss; observed ACTIVE_HEALTHY.
- Browser account page already supports email/password signup, sign-in, email confirmation messaging, password recovery/update, session persistence, and sign-out.
- Auth UI exists at root and app paths; preserve the current dark-green/gold design.
- 24 public tables were inventoried; all 24 had RLS enabled at inspection.
- Existing server-only tables kas_payment_events, km_product_files and km_stripe_events deny anon/authenticated table privileges.
- Existing payment/download Edge Functions are active. Checkout/download require JWT verification; webhook functions disable platform JWT verification and must validate provider signatures.

## Branch implementation
Branch: backend/auth-v1-20261201

Added:
1. supabase/migrations/202612010001_auth_least_privilege_grants.sql
   - Removes anon privileges on profiles, projects, user_credits, subscriptions and credit_transactions.
   - Restricts authenticated users to profile read/update, owner-RLS project CRUD, and read-only credit/subscription/ledger access.
   - Does not change RLS policies, data, triggers, payment functions or service-role permissions.
2. supabase/tests/auth_privilege_regression.sql
   - Asserts expected table privileges and protects existing server-only table boundaries.
3. This release plan.

## Ordered rollout
1. Apply the migration to a disposable Supabase development branch.
2. Run auth_privilege_regression.sql and inspect grants/RLS policy inventory.
3. Test anonymous, User A, User B and trusted admin paths with controlled accounts.
4. Verify account signup, email confirmation, login, refresh, logout, reset and password update on root, market and studio origins.
5. Confirm Supabase Auth Site URL and redirect allowlist for all intended origins.
6. Enable leaked-password protection in Supabase Auth after reviewing password policy and signup impact.
7. Open a PR, review diff and CI, then separately approve production migration and Cloudflare deployment.

## Risks / non-changes
- This branch does not modify frontend files or account behavior.
- No production migration, Auth Dashboard setting, Edge Function, secret, DNS record, or Cloudflare deployment is changed.
- Browser-role grants are separate from RLS: RLS continues to restrict rows, while these grants reduce unnecessary write capabilities.
- Admin claim provisioning must remain server-side and use app_metadata, never user_metadata.
- Do not revoke authenticated EXECUTE on public.consume_credits or change its SECURITY DEFINER mode without a replacement design; its current body derives ownership from auth.uid() and performs bounded atomic deduction.
- Leaked-password protection requires dashboard configuration and has not been enabled.
- Real multi-user browser/API tests require controlled test accounts and are not claimed as passed.

## Verification and rollback
- Run the SQL regression script only after applying the migration to a disposable development database.
- Run existing repository smoke workflow and review its output; it is not a substitute for live Auth/RLS E2E tests.
- Roll back application code by reverting this branch/PR commit.
- If the migration is applied, restore prior table grants with a reviewed compensating migration only after inspecting the exact pre-change grants. Do not disable RLS or drop data.
- Production deployment remains a separate approval step.
