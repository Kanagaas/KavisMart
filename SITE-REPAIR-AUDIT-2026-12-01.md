# KavisMart Full-Stack Repair Audit

**Date:** 2026-12-01  
**Repository:** `Kanagaas/KavisMart`  
**Inspected base:** `main` at `a44e6cf5c83a79d145fa56dc121971f9106d9093`  
**Repair branch:** `repair/site-full-stack-20261201`  
**Backup branch:** `backup/site-repair-20261201`

## Scope and safety
Static repository inspection plus read-only inspection of the connected Supabase project `uyazlcqecuxfvkvvcxss` (KavisMart, ap-northeast-1). No production files, database records, DNS, secrets, or Cloudflare deployments were changed. The root homepage and the independent Marketplace and Studio directories are to be preserved.

## Confirmed strengths
- Root homepage, Marketplace and Studio are separate HTML entry points.
- Browser Supabase configuration uses a publishable key; no service-role key was observed in the inspected browser config.
- The live database reports RLS enabled on all 24 inspected public tables.
- The live migration history includes the server-table browser-access revocation.
- `consume_credits` is SECURITY DEFINER but executable only by authenticated users; its repository implementation validates auth.uid(), bounds the amount, and uses an empty search_path.
- Stripe webhook verifies timestamped signatures and handles duplicate event IDs; private product downloads verify HMAC token, paid order and expiry.
- Existing smoke-check workflow passed on main (run 46422210972, commit a44e6cf5).

## Findings requiring repair or follow-up

### P1 — Automation admin dashboard reads a server-only table directly
`apps/automation/admin.html` queries `kas_payment_events` through the browser client. The live database has no anon/authenticated table grants for this table; a restrictive RLS policy exists but grants were intentionally revoked. The browser query therefore cannot succeed. Preserve server-only access: move the aggregate/read operation to a trusted server-side endpoint that validates the caller's app_metadata admin claim, or remove the unsupported UI query until that endpoint exists. Do not grant browser access to payment event rows.

### P1 — RLS policy duplication
The live database has duplicate permissive SELECT and UPDATE policies on `profiles`, and duplicate SELECT/INSERT/UPDATE/DELETE owner policies on `projects`. Their predicates are equivalent, so this is not evidence of cross-user access, but it complicates review and increases policy evaluation work. Consolidate only after checking every consumer and preserving the exact owner predicates.

### P2 — Authentication hardening
Supabase Security Advisor reports leaked-password protection disabled. Enable it in Auth settings after confirming the intended password policy and testing signup/reset flows.

### P2 — Content Security Policy
The repository `_headers` has nosniff, Referrer-Policy, X-Frame-Options and Permissions-Policy, but no CSP or HSTS. Do not enforce a guessed policy: inventory origins and inline scripts, then test CSP-Report-Only on preview. Verify live HTTPS behavior before HSTS, especially across subdomains. The current Permissions-Policy disables camera and microphone; review before adding scanner/recording tools.

### P2 — Dependency reproducibility
Account pages load Supabase JS from a major-version range (`@2`). Pin a tested exact version in a later controlled change.

### P2 — Checkout abuse controls
The Cloudflare checkout handler validates a fixed product/price mapping and keeps the Stripe secret server-side, but no rate limit or abuse control was observed in the inspected handler. Add edge rate limiting/idempotency protection and test it before production.

## Deployment architecture
- Root `/` → main website.
- `apps/market` → `market.kavismart.com`.
- `apps/studio` → `studio.kavismart.com`.

Repository documentation requires independent Pages projects and matching output directories. Cloudflare project settings, DNS, custom-domain bindings, environment variables, R2 objects and live preview URLs were not accessible through the connected tools; do not infer they are correct.

## Tests and evidence
- GitHub Actions smoke workflow on main: SUCCESS, run 46422210972.
- Read-only Supabase inspection: migration inventory, public table/RLS inventory, selected policy/grant/function metadata, and Security Advisor issues retrieved.
- No live browser E2E, anonymous/user/admin JWT test, Stripe/Razorpay payment, webhook replay, R2 download, email delivery, backup restore or Cloudflare preview test was run.
- No production change was made.

## Ordered repair plan
1. Keep this branch and backup branch isolated from main.
2. Add a trusted server-side admin summary endpoint; retain server-only payment-event table privileges.
3. Consolidate equivalent RLS policies after regression tests with anonymous, two distinct users and trusted admin.
4. Enable leaked-password protection and verify email confirmation/recovery redirects.
5. Add CSP-Report-Only on preview after origin inventory; pin browser dependencies.
6. Add checkout rate limits and integration tests.
7. Validate three Pages projects and their environment bindings on preview.
8. Open PRs; merge/deploy only after review and explicit production approval.

## Rollback
Revert the repair branch commit/PR. For database changes, use reviewed compensating migrations or a verified pre-change backup. Do not restore broad browser grants or disable RLS as a rollback shortcut.
