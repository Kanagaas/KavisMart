# KavisMart Full-Stack Audit — 2026-12-10

## Scope and safety
- Repository: `Kanagaas/KavisMart`; base branch: `main`.
- Audit branch: `repair/site-full-stack-20261210`.
- User requirement: public website; preserve production data and deployments; no merge or deployment without explicit approval.
- This commit records verified findings only. It does not change application behavior, database schema/data, Cloudflare configuration, DNS, secrets, or deployments.

## Executive summary
A live browser inspection of `https://kavismart.com` and `www.kavismart.com` found both hosts redirect to a Cloudflare Access authentication gate titled `kavismart-ebooks-digital-products-generator - Cloudflare Workers`. No public homepage content is delivered to unauthenticated visitors. The repository's root `index.html` is a public creator-tools homepage with canonical metadata and links to Studio, products, and pricing; therefore the live gate is inconsistent with the repository's intended public homepage. Cloudflare Access/DNS/Pages/Workers settings remain unverified pending account authorization.

## GitHub findings
- `main` is the default branch; repository homepage metadata points to `https://kavismart.com`.
- Root site, Studio, Marketplace, Automation, Pages Functions, Supabase migrations, and smoke-check workflow are present.
- Existing open PRs and repair branches overlap in scope. They were not modified.
- Existing branch `repair/site-full-stack-20261201` is behind current `main` and has no commits ahead; it is not reused.
- Latest inspected smoke-check run on 2026-12-08 for the brand-site preview PR completed successfully. Earlier attempts on that PR include failures; this is not a full browser or production integration test.
- `_headers` contains nosniff, Referrer-Policy, X-Frame-Options, and Permissions-Policy. No CSP or HSTS is configured in this file. Live response headers were not inspected.

## Supabase findings
Project: `KavisMart` (`uyazlcqecuxfvkvvcxss`), region `ap-northeast-1`, status `ACTIVE_HEALTHY`, PostgreSQL 17.12.
- 24 public tables were enumerated; RLS is enabled on all 24.
- Two server-only tables (`km_product_files`, `km_stripe_events`) have no RLS policies. This is consistent with deny-by-default when browser grants are absent; do not add browser access.
- Security/performance advisor findings include: leaked-password protection disabled; a SECURITY DEFINER `consume_credits` RPC callable by authenticated users (review its intended authenticated use and function body before changing); 20 RLS init-plan performance findings; 10 multiple-permissive-policy findings; one duplicate index; and informational unindexed/unused indexes.
- Live policy catalog confirms duplicate equivalent owner policies on `profiles` and `projects`. Other multiple-permissive-policy findings combine admin and published/public access policies and must not be removed without preserving both access paths.
- Migration history currently lists eight applied migrations through `20261130084652`. GitHub `main` contains two additional 2026-12-01 migration files (`202612010001_auth_least_privilege_grants.sql` and `202612010001_consolidate_duplicate_owner_policies.sql`) not reflected in the live migration inventory. Reconcile this discrepancy before applying or generating any migration. No migration was applied.
- The separate Supabase project `Deployment` is active but its relationship to the production site was not established; it was not modified.

## Application/security observations
- The Automation Admin browser page calls `/api/automation-admin`; the Pages Function exists at `functions/api/automation-admin.js`. It validates a bearer token against Supabase Auth and checks trusted `app_metadata.role === admin`, then reads server-side payment events with the server key. Keep that table server-only; do not fix the dashboard by granting browser SELECT.
- The AI Edge Function source `index.ts` includes an explicit TODO for atomic credit reservation, plan-limit enforcement, usage logging, and failed-reservation refunds. Treat this as a release blocker for paid AI usage until implemented and tested; no Edge Function was changed.
- Repository documentation describes separate root, Studio, and Marketplace deployments. Actual Cloudflare Pages project settings, build roots/output directories, custom-domain bindings, DNS records, Access applications/policies, Worker routes/bindings, R2 configuration, and environment variables are not yet verified.

## Required follow-up after Cloudflare authorization
1. Inspect Cloudflare DNS records for `kavismart.com`, `www`, and documented subdomains; record values and proxy status without editing.
2. Inspect Access applications and policies to identify the rule intercepting the apex/www hosts. Prepare the narrowest public-site correction while keeping admin/private dashboards protected.
3. Inspect Pages projects, Git integration, production branch, root/build/output directories, custom domains, latest deployments, and preview URLs.
4. Inspect Workers, routes, bindings, environment variable names (never reveal secret values), and logs.
5. Compare deployed site and hostnames with repository structure; test preview only.
6. Prepare code/configuration fixes on this branch, run static checks and available CI, and open a draft PR. Do not merge, deploy, change DNS/Access, apply migrations, or modify production data without explicit approval.

## Validation performed
- GitHub repository metadata, default branch, tree, branch list, open PR list, selected source files, and recent Actions runs inspected read-only.
- Supabase project health, table/RLS inventory, migration inventory, policy catalog, Edge Function inventory, and project issues inspected read-only.
- Public browser inspection confirmed Cloudflare Access gate.
- No production change, deployment, merge, DNS edit, Access-policy edit, secret readout, database write, or migration was performed.
