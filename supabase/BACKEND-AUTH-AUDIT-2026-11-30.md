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


## Follow-up verification — 2026-11-30

### Production database status after the approved permission migration

- Supabase project remains `ACTIVE_HEALTHY`.
- Live migration history includes `20261130084652_revoke_browser_access_to_server_tables`. This is the version recorded by Supabase when the reviewed repository migration `20261130020000_revoke_browser_access_to_server_tables.sql` was applied.
- Verified after application: anon and authenticated SELECT, INSERT, and UPDATE privileges are all false on `kas_payment_events`, `km_product_files`, and `km_stripe_events`.
- Aggregate inventory: 24 public tables inspected; all 24 have RLS enabled; none have RLS disabled; 3 intentionally have no policies.

### Additional live findings

- Security Advisor still reports the 3 RLS-enabled/no-policy informational findings, authenticated execution of SECURITY DEFINER `consume_credits`, and leaked-password protection disabled.
- The live `consume_credits` function has an empty search_path, derives the caller from `auth.uid()`, rejects null/non-positive/over-limit amounts, deducts only from that caller's credit row, and writes a usage ledger row. Authenticated EXECUTE is part of the documented atomic credit-consumption design. Do not revoke it or change it to INVOKER without a replacement design and tests.
- `process_km_stripe_event` remains SECURITY DEFINER with EXECUTE denied to anon and authenticated.
- Duplicate permissive policies are confirmed for all four CRUD operations on `projects`; performance advisor also reports duplicate policies on `profiles` and `kmv3_products`. These need migration-history reconciliation before cleanup.
- Performance Advisor reports 16 RLS init-plan notices, 14 unused-index notices, one duplicate-index warning, and several missing foreign-key covering indexes. These are performance/maintenance items, not proof of an authorization bypass.

### Application and payment code review

- Browser Supabase configuration contains the project URL and a browser key only; the key value is intentionally omitted from this report.
- Root `account.html`, `apps/studio/account.html`, and `apps/market/account.html` are represented by identical content in the inspected tree. The account UI supports email/password signup, login, reset, update, session restore, and sign-out. Browser interaction tests were not run.
- Supabase JS browser import remains floating at `@2`; pinning an exact tested version is a separate dependency change.
- Supabase Edge Functions are active: `km-create-checkout` and `km-download` require JWT verification; `km-stripe-webhook` disables platform JWT verification but validates Stripe signature and a five-minute timestamp window in code.
- Checkout and download Edge Functions compare the request Origin against one configured `SITE_URL`. The configured secret value was not read. Confirm that the intended Marketplace and Studio origins are supported before using these functions across subdomains.
- Legacy Cloudflare Pages functions remain in the repository. `functions/api/checkout.js` is called by `store-v4.js` and creates guest Stripe Checkout sessions without requiring a Supabase login. This may be intentional for guest purchases, but it is a separate payment/fulfillment path from the Supabase `km-*` functions and should be documented and tested as such. No live Cloudflare route status was available in this audit.
- Root `index.ts` contains an AI handler with explicit TODOs for atomic credit reservation, plan-limit enforcement, token-usage recording, and failed-request refunds. Its deployment status was not verified; do not treat AI credit metering as production-complete based on this file.
- Repository contains a smoke workflow that checks project structure, static content, secret-pattern scans, and JavaScript syntax. It does not test real Auth, RLS isolation, Stripe webhook replay, checkout, or downloads. No such end-to-end test was run in this audit.

### Cloudflare and live-domain verification limitation

- No connected Cloudflare management integration was available to inspect Pages deployments, Worker routes, environment-variable names/values, build logs, DNS, or rollback deployment IDs.
- A public web crawl of the root domain returned legacy storefront content with a crawl timestamp approximately 1.8 years old. This is stale evidence and is not treated as a current live-site verification. Confirm the current Pages custom-domain mapping and deployment directly in Cloudflare before release.

### Follow-up implementation plan

1. Confirm the intended canonical host and all allowed origins for Marketplace, Studio, and root account callbacks.
2. Confirm whether legacy guest checkout and the newer Supabase checkout/entitlement flow are both intended to remain active; trace the actual production routes before modifying either.
3. Keep `consume_credits` authenticated-callable only while its caller-derived ownership checks and bounded atomic deduction remain in place; add tests using two controlled test users.
4. Enable leaked-password protection in Supabase Auth after reviewing password policy and signup impact. This is a Dashboard setting and was not changed.
5. Consolidate duplicate RLS policies only after confirming their migration ownership and verifying effective predicates are identical.
6. Implement an AI credit reservation/usage/refund workflow before exposing the AI handler as a metered paid feature.
7. Obtain Cloudflare deployment access and inspect Pages/Worker build logs, route bindings, secrets configuration, and custom domains.

### Changes made in this follow-up

- Documentation only: this follow-up addendum is being recorded on a separate GitHub audit branch.
- No application source, SQL migration, database object, Auth setting, Edge Function, Cloudflare deployment, DNS record, or production secret was changed by this follow-up.
