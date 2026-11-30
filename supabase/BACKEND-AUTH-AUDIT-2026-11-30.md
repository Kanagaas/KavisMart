# KavisMart Backend Auth Audit — 2026-11-30

## Scope and assumptions

- Repository: `Kanagaas/KavisMart`, base branch `main`.
- Supabase project: `KavisMart` (`uyazlcqecuxfvkvvcxss`), observed ACTIVE_HEALTHY.
- Frontend is static HTML/CSS/JavaScript and uses Supabase Auth in the browser.
- Browser code may contain only the project URL and publishable/legacy anon key. Service-role keys, Stripe secrets, webhook secrets, and other privileged credentials must remain in Supabase Edge Function secrets or other server-side secret storage.
- This audit is read-only. It does not apply migrations, change Auth settings, alter data, deploy functions, or change DNS.

## Existing authentication UI

The root `account.html` provides email/password sign-up, sign-in, email confirmation messaging, password reset, password update, session persistence, and sign-out. Equivalent account page copies exist under the Studio and Marketplace app paths. Preserve the existing dark-green/gold visual design.

The account page imports Supabase JS from `https://esm.sh/@supabase/supabase-js@2`; the major version is not pinned to an exact release. Consider a tested exact-version pin in a separate frontend dependency change rather than silently changing it during this backend audit.

## Verified database findings

- All inspected public application tables have RLS enabled.
- Owner policies exist for profiles, projects, credits, subscriptions, saved prompts, orders, order items, and entitlements. The policies inspected use `auth.uid()` or an owner relationship.
- Supabase Security Advisor reports RLS enabled with no policies for:
  - `public.kas_payment_events`
  - `public.km_product_files`
  - `public.km_stripe_events`
  These tables should remain inaccessible to browser roles unless a narrowly scoped use case is designed. The server-side webhook/download code uses privileged server credentials for its work. Do not add broad client policies merely to clear the advisor.
- `public.process_km_stripe_event(...)` is SECURITY DEFINER and cannot be executed by anon or authenticated. This is consistent with server-only webhook fulfillment.
- `public.consume_credits(integer,text,text)` is SECURITY DEFINER and executable by authenticated. Its live body derives the user from `auth.uid()`, rejects non-positive or excessive amounts, updates only that user's balance when sufficient credits exist, and inserts a matching usage transaction.
- Schema drift: the inspected repository backend migration describes `consume_credits` as SECURITY INVOKER, while the live database reports SECURITY DEFINER. Reconcile the migration history and live function deliberately. Do not switch it to INVOKER without redesigning the table grants and RLS policies; doing so may break legitimate credit consumption.
- Duplicate profile and project SELECT/UPDATE policies exist in the live database. They are not an immediate cross-user access path because the predicates are owner-scoped, but they create maintenance ambiguity.
- `kmv3_products` has an admin policy based on the JWT `app_metadata.kmv3_admin` claim. Set this claim only through trusted server-side administration; never use user-editable `user_metadata` as an authorization source.

## Verified Edge Function posture

- `km-create-checkout`: JWT verification enabled; checks the bearer token with Supabase Auth, looks up active products/prices server-side, and accepts only configured test Stripe keys.
- `km-download`: JWT verification enabled; verifies the user and checks an active entitlement before generating a short-lived signed storage URL.
- `km-stripe-webhook`: JWT verification disabled, which is appropriate for a provider webhook only because the handler validates the Stripe signature and timestamp itself. It also rejects live-mode events in this test integration and calls the server-only idempotent fulfillment RPC.
- All privileged keys are read from Edge Function environment secrets, not hardcoded in the inspected function source.

These are code-review findings, not proof of a successful live end-to-end payment or download test.

## Supabase Security Advisor snapshot

Observed 2026-11-30:
- INFO: 3 tables with RLS enabled and no policies (listed above).
- WARN: authenticated execution of SECURITY DEFINER `consume_credits`.
- WARN: leaked-password protection disabled.

Advisor remediation reference:
https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection

## Recommended implementation sequence

1. Reconcile migration history with live `consume_credits` definition and grants.
2. Keep payment event and product-file metadata server-only; verify anon/authenticated table grants remain absent or harmless under RLS.
3. Review duplicate profile/project policies and consolidate only after confirming migration ownership.
4. Enable Supabase leaked-password protection in the Dashboard after confirming password policy and user impact.
5. Test signup, email confirmation, sign-in, sign-out, password recovery, expired/invalid sessions, and redirects on root, Marketplace, and Studio hosts.
6. Run anonymous, User A, User B, and admin access tests; ensure cross-user reads/writes fail.
7. Re-run Security Advisor and review every remaining finding.

## Risks and rollback

- Do not run schema changes directly on production without a current backup and reviewed migration.
- Keep any schema correction as a separate migration and test it on a Supabase development branch first.
- Frontend rollback: revert the specific PR commit or redeploy the previous Cloudflare Pages deployment.
- Database rollback: use a reviewed compensating migration; do not drop user data or disable RLS as a rollback shortcut.
- Auth configuration rollback: record the prior setting before changing it; restore only if the change causes verified user impact.
- No merge, production migration, Edge Function deployment, or Cloudflare deployment is authorized by this audit.

## Test status

- Completed: repository account-page inspection; live schema/RLS inventory; policy inventory; function definition and execution privilege checks; Edge Function source review; Security Advisor snapshot.
- Not completed: browser signup/sign-in/reset flow; two-user isolation using real test accounts; admin claim test; live webhook replay; checkout and signed-download E2E; Auth Dashboard setting verification.
- The accompanying SQL file is read-only and intended for repeatable inventory checks. Its output must be interpreted alongside authenticated test-account tests.
