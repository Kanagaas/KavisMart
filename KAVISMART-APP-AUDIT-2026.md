# KavisMart Website & App Audit (Repository Review)
Date: 2026-11-21
Scope: repository source review only. No live URL, Cloudflare deployment, database, browser or payment testing was performed.

## Executive summary
The repository contains a root marketing/coming-soon page, Studio, Marketplace, shared Supabase browser configuration, and duplicated account pages. Studio currently supports local storage and optional Supabase cloud sync. Marketplace tools are primarily client-side utility functions. Subscription prices shown in Studio are illustrative and billing is explicitly not active.

## Status matrix
| Area | Source inspection | Live verification |
|---|---|---|
| Root site | Present; metadata, canonical URL, keyboard focus styling | Not tested |
| Studio | Present; local persistence and optional cloud sync | Not tested |
| Marketplace | Present; search/filter, title/description/pricing/keyword/checklist tools | Not tested |
| Auth | Account page includes Supabase client login/signup UI | Not tested |
| Cloud sync | Studio select/insert/update code present | Not tested |
| RLS | Critical prerequisite; migration proposal exists separately | Not verified against DB |
| Payments | Pricing is explicitly illustrative; billing not active | Not active/verified |
| AI backend | Integration guidance appears in Studio, no real API connection verified | Not tested |
| PWA/service worker | root `sw.js` exists; cache behavior reviewed statically | Not tested |
| CI | Smoke-check workflow/script present | Workflow status not checked here |

## Findings & priority
### P0 — Verify database access boundaries
- Confirm `public.projects` schema, owner UUID field and content type before migration.
- Confirm RLS is enabled and policies restrict SELECT/INSERT/UPDATE/DELETE to `auth.uid() = user_id`.
- Perform a two-account isolation test and signed-out test.
- Never expose Supabase service-role/secret keys in browser code.

### P1 — Cloud-sync reliability
- Studio uses a debounce (900ms) and writes a workspace record. Errors show status/toast.
- Cloud load merges product/campaign arrays by ID and takes remote settings when present. This merge may combine stale local state and remote state unexpectedly; user needs a conflict/restore choice and revision/last-saved tracking.
- A save can be lost if the user closes the page before debounce completes. Consider pagehide flush where safe, explicit Save, and export/backup affordances.
- Cloud status should distinguish saved timestamp, syncing, offline, failure and signed-out states.
- Test duplicate workspace creation, concurrent tabs, account switching, stale project IDs and load/save failures.

### P1 — Auth and cross-domain behavior
- Both app account pages appear duplicated. Ensure deployment copies and shared configuration remain synchronized.
- Local browser storage is origin-scoped; login/session sharing between root, Studio and Marketplace is not guaranteed. Use explicit auth redirect allowlist and test confirmation/recovery links on each hostname.
- Confirm email confirmation, password recovery, logout and session-expiry flows.
- Validate redirects and prevent open redirect behavior; allowlist known destinations.

### P1 — Subdomain paths and deployment
- Marketplace source contains relative links to account/studio/marketplace paths. Validate against the independent Cloudflare Pages output directories and hostname routing.
- Root `sw.js` caches a list of root paths including app routes; subdomain deployments need their own correct service-worker scope/assets. Verify service worker in each deployment.
- Test preview deployments before changing custom domains; preserve root page.

### P1 — Browser safety / DOM
- Studio contains dynamic `innerHTML` uses; some values are escaped using `esc()`. Review every dynamic sink, including event handlers and imported/remote content. Prefer `textContent`, DOM construction and CSP over string interpolation.
- Marketplace tool output generally uses `textContent`, which is safer for generated text.
- Review dependency/CDN pinning, CSP, permissions, and error disclosure.

### P2 — Product readiness / monetization
- Pricing is currently labeled illustrative; billing is not active.
- Before subscription launch, implement server-side checkout, signature-verified webhooks, entitlements, refunds/cancellations, metered credit accounting and audit logs.
- AI integrations must be server-side, with rate limiting, validation, credit reservation/settlement and abuse monitoring.
- Define privacy, terms, refund policy, support and data export/delete processes.

## Recommended release order
1. Database schema preflight, backup, RLS and two-user isolation.
2. Auth confirmation/recovery and redirects.
3. Cloud-save UX, conflict handling and restore/export.
4. Route/link and PWA tests on all three hostnames.
5. Browser security review and automated tests.
6. AI backend and credit meter.
7. Payment/webhook/entitlement implementation.
8. Live deployment validation and launch checklist.

## Limitations
This report is based on repository files and static inspection. It does not assert that domains, Supabase auth, RLS, sync, payments, CI, or Cloudflare deployments are working in production.
