# KavisMart Frontend Security Audit

**Audit date:** 2026-11-30  
**Scope:** Static review of the root homepage, Marketplace and Creator Studio browser configuration, account pages, Studio workspace rendering/persistence, and Cloudflare Pages `_headers` file on `main`.

## Executive summary

No confirmed private Supabase service-role key or server secret was found in the inspected browser configuration files. The Supabase key present in those files uses the `sb_publishable_` prefix, which is designed for browser use. This does **not** make database access safe by itself: Row Level Security (RLS), Storage policies, and server-side authorization remain the actual access controls.

The inspected Cloudflare Pages headers already set `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, and a restrictive Permissions Policy. No Content Security Policy (CSP) or Strict-Transport-Security (HSTS) directive was present in the repository `_headers` file. Edge-level headers and live response headers were not inspected.

No production files or runtime behavior are changed by this audit report.

## Findings

### 1. Browser Supabase configuration — no private key observed

Inspected:
- `supabase-config.js`
- `apps/studio/supabase-config.js`
- `apps/market/supabase-config.js`

These files contain the project URL and a `sb_publishable_` key. Publishable keys are expected to be visible to browsers. Do not replace them with a service-role or `sb_secret_` key. Rotate any private key immediately if one is ever committed or exposed.

### 2. CSP is not configured in the repository headers — hardening opportunity

The inspected `_headers` file does not define CSP. Account pages use inline module scripts and load Supabase JS from `https://esm.sh`; other app pages may use additional origins. A strict CSP added without a complete origin inventory could break sign-in, payments, fonts, images, or app functionality.

**Recommendation:** inventory every deployed HTML entry point and external origin, then introduce CSP in Report-Only mode on preview. Review browser violations and only then enforce a tested policy. Do not add `unsafe-eval`; avoid broad wildcards. Prefer nonces or hashes for inline code when the hosting architecture supports them.

### 3. HSTS is not present in the repository headers — deployment verification needed

No HSTS directive appears in `_headers`. Confirm HTTPS redirects and inspect live response headers for the root, Market, and Studio hostnames before adding HSTS. Do not enable `includeSubDomains` or preload until every current and planned subdomain is confirmed HTTPS-only.

### 4. Browser storage contains workspace data — user-data handling consideration

Creator Studio stores local workspace state and backups in browser storage and supports JSON backup export/import. This is not a server-secret leak, but browser storage is readable by same-origin JavaScript and may be exposed by an XSS flaw or a compromised browser extension.

**Recommendation:** do not store passwords, payment credentials, API secrets, or highly sensitive personal information in workspace records or exported backups. Keep user data protected by RLS in the cloud and validate imported backup shape and size before accepting it.

### 5. Dynamic DOM rendering — review required, no exploit confirmed

The inspected Studio code uses an `esc()` HTML-escaping helper in several dynamic template renderers, and account status messages are written with `textContent`. This is positive, but static search is not a complete taint analysis of every render path or every HTML file.

**Recommendation:** prefer `textContent` and DOM node construction for user-controlled values. Where HTML templates remain necessary, consistently escape every untrusted value and avoid interpolating untrusted values into event-handler attributes.

### 6. Third-party Supabase JS import is major-version ranged

The account page imports Supabase JS from `https://esm.sh/@supabase/supabase-js@2`, which does not pin an exact package release. This is not a confirmed vulnerability, but it makes the browser dependency less reproducible.

**Recommendation:** select and test a specific supported version, pin it in the import URL or bundle it through a lockfile-managed build, and update deliberately.

### 7. Existing security headers

The repository currently configures:
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: DENY`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

Review the Permissions Policy against product requirements before changing it: camera and microphone access are intentionally disabled by this header and could affect future scanning or recording tools if served from the same deployment.

## Not verified by this frontend audit

- Live Supabase RLS policies, grants, views, functions, Storage bucket policies, or database exposure
- Whether two authenticated users are isolated from each other's records
- Stripe/Razorpay webhook signature verification or payment authorization
- Cloudflare Worker/API authorization, download entitlements, rate limiting, or server secrets
- Live response headers, HTTPS redirect behavior, CSP violations, or browser console/network behavior
- Dependency vulnerability status and complete source-map/build artifact exposure
- Manual penetration testing or mobile browser testing

These require a separate backend/security review and live preview tests. Do not treat a passing static smoke check as proof of production security.

## Safe next steps

1. Keep this audit branch separate; do not merge or deploy automatically.
2. Inventory deployed scripts, styles, fonts, images, API origins, and inline code.
3. Test a CSP Report-Only policy on preview and resolve violations.
4. Verify HSTS and all response headers on each hostname.
5. Pin the Supabase JS dependency after testing the selected version.
6. Run Supabase security advisors and two-user RLS/Storage isolation tests separately.
7. Re-run static checks and manually test login, logout, password recovery, workspace save/load, and backup import/export.

## Validation performed

Static inspection of repository files and GitHub code-search results only. No database, payment account, production deployment, or live browser was modified or accessed.
