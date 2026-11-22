# KavisMart Production Remediation Checklist

- [ ] Run `supabase/diagnostics/production_readonly_diagnostics.sql` in SQL Editor and capture results.
- [ ] Confirm the actual `projects` schema and payload shape.
- [ ] Back up database and verify restore in a non-production environment.
- [ ] Prepare a migration that reconciles the existing `projects.title/app_key` schema with backend V1; review it before execution.
- [ ] Verify RLS enabled/forced and inspect all policies.
- [ ] Run two-account isolation tests and signed-out access tests.
- [ ] Test signup, confirmation, sign-in, logout, password recovery and redirects on root, Studio and Marketplace.
- [ ] Test cloud save insert/update/read, duplicate handling, conflict behavior and offline recovery.
- [ ] Review HTML rendering of user-supplied content.
- [ ] Verify Cloudflare Pages preview builds and hostnames for root, Studio and Marketplace.
- [ ] Add browser/mobile tests and error-state coverage.
- [ ] Verify billing and entitlements before enabling checkout.
- [ ] Enable main branch protection: PR required, smoke check required, no direct production commits.
