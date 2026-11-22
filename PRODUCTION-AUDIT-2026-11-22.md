# KavisMart Production Audit — 2026-11-22

## Scope and evidence
Read-only inspection of GitHub `main` at commit `bbba050b2fcad03044d92e10d499651eb543c10c`. No live Cloudflare, browser, privileged Supabase, payment, or customer account access was used. This report does not certify production.

## Priority findings

### P0 — Resolve before relying on cloud project storage
1. **Migration/schema inconsistency.** The existing `202611180001_kavismart_accounts.sql` creates `projects.title` and `projects.app_key`; the consolidated `202611210001_backend_v1.sql` declares `projects.name` and uses `CREATE TABLE IF NOT EXISTS`, which does not reconcile existing columns. The `projects` schema is therefore potentially inconsistent with app code and the documented helper assumptions. Run the read-only schema diagnostic, then prepare a reviewed migration tailored to the live schema. Do not run either migration blindly.
2. **RLS and cloud storage require live verification.** Policies are present in migration files, but actual live policy state, grants, FORCE RLS, schema compatibility and two-account isolation were not verified.
3. **Backup/restore evidence absent.** The repo checklist asks for backup and restore tests, but no evidence was available. Back up and test restoration before any production schema change.

### P1 — High priority
4. **Smoke-check workflow appears stale.** `scripts/kavismart-smoke-check.js` requires `AUTOMATION/COMMAND_CENTER.md`, but that directory/file is absent from the inspected main tree. This likely causes the smoke job to fail.
5. **Mirror/deployment drift risk.** Root, `apps/studio`, and `apps/market` contain duplicated pages/configuration. Deployment documentation explicitly warns that duplicated pages must be kept in sync. Add checks for configuration equality and expected deployment paths.
6. **Cloud save and recovery not verified.** The audit docs describe a helper integration and test requirements, but no live test results were found.
7. **Authentication recovery and cross-host sessions.** Signup/sign-in code exists. Redirect allowlists, email confirmation, recovery and behavior across hostnames require device/browser verification.

### P2 — Important follow-up
8. Pin/verify CDN dependencies and consider integrity/build tooling.
9. Review all user-controlled content render paths in Studio for HTML injection risk.
10. Add browser-level/mobile tests, clearer save-conflict/error states, privacy/terms/support and billing/entitlement verification.
11. Branch protection is not enabled on main according to the GitHub branch response. Enable PR-required checks and review before production merge.

## Positive findings observed
- Existing root homepage is separate from the Studio and Marketplace deployment folders.
- Browser Supabase configuration uses a publishable key rather than a service-role key.
- Security headers are present in `_headers`.
- Supabase migration files contain owner-scoped policies and a credit-consumption RPC.
- A GitHub Actions smoke-check workflow exists.
- Deployment and manual verification instructions are documented.

## Safe upgrade implemented on audit branch
- Refresh smoke-check expectations to match the actual repository tree.
- Add configuration mirror consistency checks.
- Add a read-only Supabase schema/policy diagnostic.
- Add this report and an ordered remediation checklist.

## Test limitations
These are repository/static checks only. No live database queries, Supabase auth tests, browser automation, Cloudflare deployment, payment verification, backup/restore, or end-to-end tests were performed.

## Recommended order
1. Run schema diagnostic in Supabase (read-only).
2. Back up and verify restore.
3. Resolve project schema migration mismatch with a reviewed migration.
4. Verify RLS with two accounts and signed-out access.
5. Test save/load/merge/offline/recovery.
6. Verify auth redirects and mobile user journeys.
7. Verify Cloudflare Pages previews and custom domains.
8. Enable main branch protection and required CI checks.
