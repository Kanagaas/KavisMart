# KavisMart site improvement phases 5–8

Branch: `feature/site-phases-5-8-v2`  
Base: `main` at merge commit `0af80686d2b6e05d61b753a212c02915f5a4ea12`  
Scope: source changes and preview validation only.

## Phase 5 — performance and delivery
- Add conservative cache headers for static CSS, JavaScript and SVG assets.
- Keep HTML revalidatable and the service worker itself non-cacheable.
- Add page-size budgets for key public HTML pages and a release regression script.
- The existing pages are largely text/CSS and do not load large hero images; no image transformations were needed.
- These are source-level budgets, not a Lighthouse/Core Web Vitals score. Field measurements require a deployed preview.

## Phase 6 — security and privacy
- Add HSTS, MIME sniffing protection, strict referrer policy, frame denial, cross-domain policy, a limited permissions policy and safer popup isolation.
- Set API and private download paths to `no-store`.
- Replace the previous broad service-worker cache with a versioned static-only cache. Authenticated requests, cookies, API paths and downloads bypass the service worker; account and Studio HTML are not precached.
- Add optional anonymous conversion analytics disclosure to the privacy notice.
- No CSP is enforced in this change because the existing pages use inline scripts and multiple integrations; a tested report-only CSP should be a separate staged rollout.

## Phase 7 — conversion and analytics
- Add an accessible choice panel with explicit Allow / Decline options.
- Track only two allowlisted conversion events: plan enquiry link click and enquiry email preparation.
- Client events are sent only after opt-in. Payloads contain only an event name.
- Server validates exact production origins and the KavisMart Pages preview subdomain, accepts only approved event names, and stores aggregate daily counts with 90-day expiry in Cloudflare KV.
- The API does not accept email, name, message, user ID, query string, IP address or user-agent fields.
- Analytics remains disabled until a Cloudflare Pages KV binding named `ANALYTICS_KV` is configured. No Cloudflare binding or production setting was changed here.

## Phase 8 — testing and release readiness
- Add deterministic mocked tests for analytics origin validation, event allowlist, privacy payload and retention.
- Add release checks for HTML size budgets, service-worker cache boundaries, security headers, consent UI, privacy disclosure and contact flow.
- Extend GitHub Actions to run the additional tests.
- Browser-based viewport, accessibility, Core Web Vitals and real Pages preview checks remain release gates after preview deployment.

## Safety
- Changes are isolated on `feature/site-phases-5-8-v2` from the current `main`.
- No production deployment, DNS, secrets, KV binding, Supabase migration, customer data, Stripe or Razorpay settings were modified.
- Review and merge this pull request before any deployment; deploy to a distinct Pages preview and validate there before production.
