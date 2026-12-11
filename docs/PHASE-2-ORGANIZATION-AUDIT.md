# Phase 2 Organization Audit

Date: 2026-12-06
Branch: chore/repository-organization-2026-12
Scope: static repository tree, blob identity, deployment paths, workflow configuration and selected source/configuration inspection.

## Findings
- The recursive tree is complete (not truncated); 84 tracked files were present at audit time.
- Five exact-content duplicate groups were detected by Git blob SHA:
  - `_headers`, `apps/market/_headers`, `apps/studio/_headers`
  - `account.html`, `apps/market/account.html`, `apps/studio/account.html`
  - `apps/market/index.html`, `apps/studio/marketplace.html`
  - `apps/market/studio.html`, `studio.html`
  - `apps/market/supabase-config.js`, `apps/studio/supabase-config.js`
- These are not treated as removable duplicates: root, Studio and Market may be separate Cloudflare Pages output roots, and mirrored entry points may be linked by deployed URLs or existing build settings.
- The root smoke-check workflow's push allowlist does not include this organization branch. A pull request targeting main is configured to trigger it.
- Supabase migration and Functions paths were left unchanged. Service-worker, HTML entry-point and Cloudflare `_headers` paths were left unchanged.
- Browser configuration inspection is limited to static review; no live secret, Supabase policy, payment, R2 or production check was performed.

## Dependency and asset review
- This repository is predominantly static HTML/CSS/JS with Cloudflare Pages Functions and Supabase SQL/Edge Functions; no root package manifest or lockfile is present in the inspected tree.
- Existing smoke-check script verifies many required paths and selected JS syntax, but does not constitute a full browser or external-asset integration test.
- Do not consolidate the exact-content duplicates until Pages project output directories, route references, service-worker scopes and absolute/relative asset URLs are confirmed.

## Actions in this phase
- Add repository navigation documentation only.
- Preserve all application and deployment-critical file paths.
- No obsolete files deleted and no source assets moved.

## Validation limits
A GitHub Actions run was not returned for the branch push. PR validation will be used where the repository workflow supports pull_request events. Manual browser, Cloudflare Pages and Supabase checks remain outside this static audit.
