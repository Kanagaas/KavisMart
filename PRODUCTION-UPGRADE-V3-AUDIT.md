# KavisMart Production Upgrade V3 — Audit & Verification

## Branch safety
- Changes are staged on `production-audit-v3`; production/main is untouched.
- Do not apply SQL migrations until a database backup and schema review are completed.

## Repository findings (static inspection)
- The projects schema has appeared in two variants: `name` in Backend V1 and `title/app_key` in the shared account schema. The Studio cloud helper expects `title`, `app_key`, `content`, `updated_at`, `user_id`. The additive compatibility migration addresses this with conditional backfill.
- The cloud save helper filters reads by authenticated user and verifies the returned owner on save; database RLS is still the critical boundary.
- The root and subdomain app layouts have duplicated HTML files; verify which files Cloudflare Pages actually deploys before modifying routes.
- Existing headers were limited. Baseline additional headers are staged; test HSTS behavior and app embedding before release.
- Service worker network-first HTML behavior is intended to avoid stale deployments. Verify fallback behavior and caches on Android.

## Before applying the SQL migration
1. Supabase dashboard > Database > Backups: create/confirm a restorable backup.
2. Inspect current projects table columns and row counts.
3. Run migration in a test project first.
4. Verify two separate user accounts cannot read, update or delete each other's rows.
5. Confirm Studio saves, reloads, edits and deletes project records.
6. Only then consider applying in production.

## Browser / deployment checks
- Desktop and mobile responsive homepage.
- Menu toggle keyboard and screen reader state.
- Catalog search and filter.
- Links and routes: Marketplace, Studio, account, tools.
- Sign up, email confirmation, sign in, sign out.
- Cloud project create/save/reload/edit/delete, offline retry and stale conflict behavior.
- Service worker: fresh deployment, offline navigation and no stale homepage.
- Verify headers in browser devtools/HTTP response.
- Confirm Cloudflare Pages preview build and deployment logs.
- Accessibility: keyboard navigation, focus, contrast, labels and reduced motion.
- SEO: canonical, metadata, sitemap and robots.

## Security cautions
- Never put Supabase service-role, secret API or payment webhook secrets in browser files.
- Publishable/anon keys are intended for browser use only with correctly configured RLS.
- Review user-generated HTML; avoid unsafe direct HTML insertion.
- Payment entitlement/credit mutation must be server-side and webhook-verified.
- This repository audit does not certify live configuration, DNS, authentication, RLS, payment or deployment behavior.

## Release
Review PR diff, run checks, and use Cloudflare Pages preview. Merge only after owner review and verified rollback path.
