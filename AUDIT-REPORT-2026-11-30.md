# KavisMart Site Frontend & Full-Stack Audit
**Date:** 2026-11-30  
**Repository:** Kanagaas/KavisMart  
**Base branch:** main  
**Base commit:** 43fb88d46b6aec3020e03c4a7f4f96466e8e6c81  
**Audit branch:** audit/site-frontend-2026-11-30  
**Backup branch:** backup/pre-replacement-2026-11-30  
**Scope:** Read-only inspection; no production, DNS, database, payment, or deployment changes.

## Executive summary
The selected repository contains the KavisMart digital-products and creator-tools site, including root landing page, marketplace, Studio, account, product storefront, Cloudflare Pages Functions, and Supabase migrations. The selected root landing page is a creator-tools site with existing navy/cyan visual styling and mobile navigation. It should be preserved rather than redesigned.

The main branch currently points to commit `43fb88d46b6aec3020e03c4a7f4f96466e8e6c81`. Main is not protected in the inspected GitHub branch metadata. Separate backup and audit branches were created from this exact commit.

## Verified repository observations
- 67 repository tree entries; 17 HTML files.
- Static relative-link scan across the 17 HTML files found zero missing local targets (external links not validated).
- Main root `index.html` contains responsive menu behavior and Free/Pro filter behavior; no service-worker registration found in this root page.
- Existing PWA manifest starts at `/studio.html`.
- `sw.js` cache asset list includes root, marketplace, studio, manifest, account and Supabase browser config, but omits `/products.html`, `/order-success.html`, `/store-v4.css`, and `/store-v4.js`. Confirm whether the service worker is registered in the deployed app before deciding cache behavior.
- `.github/workflows/kavismart-smoke-check.yml` runs a Node static smoke script on pushes to `main` and `production-audit-upgrade`, pull requests targeting `main`, and manual dispatch. It does not automatically run for pushes to this audit branch.
- Existing smoke script checks expected files and JavaScript syntax for four files; its own disclaimer says it does not test live Supabase, Stripe, Resend, R2, RLS, or browser behavior.
- `SUBDOMAIN-DEPLOYMENT.md` describes separate Cloudflare Pages outputs `apps/studio` and `apps/market`; it explicitly says root pages remain primary and warns against attaching a hostname to multiple Pages projects.
- `index.html` catalog labels several Pro tools as planned and explicitly describes the catalog as illustrative until deployments are connected. Preserve this truthful product-status language.

## Live domain mapping
The prior live-domain check returned a site whose content did not match this repository. The domain-to-Cloudflare-Pages-project and production-branch mapping is not available from the GitHub repository connection. Therefore this audit cannot confirm that the selected repository currently serves `kavismart.com`. Do not change DNS, custom domains, Pages project settings, or production branch until the owner verifies the intended Cloudflare project and confirms the current site backup.

## Supabase inspection (read-only)
Project status reported ACTIVE_HEALTHY. 18 public tables were listed and all 18 had RLS enabled.
Findings from Supabase advisors:
- `km_product_files` and `km_stripe_events` have RLS enabled and no policies. Table grants showed service_role access only for these two tables, consistent with a possible server-only design; verify API exposure and grants before changing.
- `consume_credits(integer,text,text)` is SECURITY DEFINER and executable by authenticated. The function's code (from migration) checks auth.uid(), validates positive bounded amount, atomically debits the caller's own balance, and writes a ledger entry. Do not blindly revoke authenticated EXECUTE; perform focused function security review and negative tests.
- Leaked-password protection is disabled.
- Duplicate/overlapping policies exist on `projects` and `profiles`; policy consolidation should be tested in a staging project first.
- Advisor reports 13 unindexed foreign keys and 16 RLS initplan performance warnings. Prioritize based on query plans and workload; avoid blanket indexing.

Grant inspection surfaced broad table privileges for anon/authenticated on several tables (including profiles, user_credits, credit_transactions). RLS still applies to ordinary table operations, but broad grants increase attack surface and must be narrowed after confirming intended client operations and testing all application workflows. Verify anon policies and privilege effective access using test JWTs; catalog inspection alone is not a complete access simulation.

## Payment and delivery review
- Checkout function uses server environment bindings for Stripe secret and price IDs; it does not accept arbitrary client-supplied price IDs.
- Webhook verifies Stripe signature timestamp and HMAC, checks paid status, and uses service-role Supabase access for order persistence.
- Download handler verifies an HMAC token and checks paid order/expiry before reading a private R2 object.
- End-to-end payment, duplicate webhook, email retry, invalid signature, token expiry, and R2 object tests were not run. Do not advertise checkout/delivery as verified based only on code inspection.

## Risks and priorities
### P0 — Before domain replacement
1. Confirm exact Cloudflare Pages project connected to `Kanagaas/KavisMart`, its production branch, build command/output directory, and attached custom domains.
2. Export/backup current production site and record DNS/Pages configuration.
3. Confirm intended root output is repository root (not `apps/studio` or `apps/market`).
4. Verify current production build/preview and key routes before any domain switch.

### P1 — Before public commerce release
1. Test anonymous, authenticated owner, different authenticated user, and admin access using dedicated test accounts.
2. Review table grants and RLS policies, particularly profiles, credits and ledger tables.
3. Review SECURITY DEFINER RPC ownership, search_path, authorization, and caller privileges.
4. Enable leaked-password protection after auth-flow validation.
5. Test Stripe test-mode checkout, signature failures, duplicate delivery, Resend failure/retry, and private R2 downloads.
6. Run browser QA at mobile and desktop widths; verify menu, filters, account, Studio, Marketplace and purchase paths.

### P2 — Quality and maintainability
1. Extend CI to run on the audit/repair branches and add HTML validation, link checks, and browser tests.
2. Review service-worker registration and cache invalidation; ensure purchase/account responses are not cached.
3. Evaluate foreign-key indexes and RLS initplan warnings using workload evidence.
4. Add deployment smoke tests and document a release version.

## Test record
- GitHub repository and branch inspection: completed.
- File tree and 17-HTML local-link scan: completed; zero missing local targets found.
- Supabase project, migrations, RLS, advisors and grants: read-only inspection completed.
- Browser tests, CI run, Cloudflare preview, live Auth tests, anonymous/user/admin JWT tests, Stripe/Resend/R2 tests, backup restore: NOT RUN.
- No application files, Supabase data/schema, secrets, DNS, Pages settings, or production deployments were modified.

## Deployment and rollback plan (not executed)
1. Configure a Cloudflare Pages preview from `audit/site-frontend-2026-11-30` using repository root as output only after verifying build configuration. Do not attach `kavismart.com` to preview.
2. Verify all key routes and integration tests on the preview.
3. Obtain explicit owner approval for any production Pages/domain/DNS change.
4. Before switching, save current Pages settings, DNS records, production artifact and current branch/commit.
5. Rollback by restoring the previous Pages deployment/branch and DNS/domain attachment using the saved configuration. Do not delete the existing Pages project or old deployment during release.

## Branch references
- Backup: `backup/pre-replacement-2026-11-30`
- Audit: `audit/site-frontend-2026-11-30`
- Base: `main` at `43fb88d46b6aec3020e03c4a7f4f96466e8e6c81`


## Follow-up implementation work (2026-11-30)
- Added CI push trigger for `audit/site-frontend-2026-11-30`; pull requests to `main` continue to trigger the smoke workflow.
- Extended static smoke checks for required root/subdomain files, local HTML links, browser config secret patterns, JavaScript syntax, allowlisted server-side Stripe price bindings, webhook signature/paid-status checks, and signed/expiring private downloads.
- Opened draft PR #30 against `main`: https://github.com/Kanagaas/KavisMart/pull/30
- GitHub Actions run/status could not be confirmed through the available repository connector (no run/status records returned). Treat checks as pending, not passed.
- Cloudflare Pages preview was not created: no Cloudflare Pages connector or verified Pages project/build settings were available. Do not infer that a GitHub branch automatically creates a Pages preview.
- Supabase production security findings were rechecked with advisors and table metadata. No production SQL, Auth settings, data, keys, or Edge Functions were changed. Do not apply blanket GRANT/REVOKE or RLS policy changes without mapping every frontend request and testing with separate anon/user JWTs. The `consume_credits` SECURITY DEFINER RPC appears intentionally authenticated and owner-scoped in the repository migration; review it specifically rather than disabling it blindly.
- Stripe/Resend/R2 code received static inspection only. No live test-mode checkout, webhook replay, email retry, or private-object download was executed.
- Browser QA and production deployment remain pending. The draft PR is intentionally not merged.
