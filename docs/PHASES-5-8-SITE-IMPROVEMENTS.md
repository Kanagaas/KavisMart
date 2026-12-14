# KavisMart site improvements — Phases 5–8

Branch: `feature/site-phases-5-8`  
Pull request: #54  
Base: `main`

## Phase 5 — Performance
- Added bounded static asset caching for CSS and JavaScript (one hour with stale-while-revalidate) and image/SVG assets (one day with stale-while-revalidate).
- Kept HTML and service-worker responses no-store/no-cache so content and release changes are not hidden behind long-lived caches.
- Kept the current static-site architecture and did not add a framework, external font dependency or runtime bundle.

## Phase 6 — Security and privacy
- Added Content Security Policy and defense-in-depth response headers for static assets.
- Added anti-framing/object, MIME sniffing, referrer, cross-origin and permissions controls.
- Hardened `POST /api/checkout` with HTTPS site URL allowlisting, same-site Origin validation (including the production www/root pair and approved preview subdomains), JSON-only content type, a 2 KB body cap, fixed product/price allowlist, Stripe request timeout, no-store response headers and strict Stripe Checkout host validation.
- No secrets, database schema, customer records or payment settings were changed.
- Cloudflare Pages `_headers` applies to static responses, not Pages Function responses. The checkout function therefore emits its own security headers; other function routes retain their route-level response headers.

## Phase 7 — Conversion and analytics
- Added conversion event hooks for checkout starts, plan enquiry clicks, free-tool opens, Creator Studio navigation and enquiry preparation.
- GA4 integration is disabled by default: the measurement ID meta value is blank on the included pages. It loads only if an operator explicitly configures a valid `G-...` ID and the visitor chooses Allow.
- Reject is persisted locally. Ad storage, ad user data and ad personalisation remain denied.
- UTM source, medium and campaign values are included only in the email draft a visitor explicitly chooses to prepare. This code does not transmit the attribution data to KavisMart.
- Updated the privacy notice to describe the optional analytics behaviour.

## Phase 8 — automated checks and release readiness
- Added `scripts/test-checkout-security.mjs` with mocked upstream responses for missing configuration, untrusted origin, invalid content type/JSON, oversized payloads, invalid product/price, successful Stripe checkout URL, invalid redirect host and upstream failures.
- Added `scripts/test-site-phases-5-8.mjs` for cache headers, CSP, consent gates, event instrumentation, privacy copy and inline script syntax.
- Extended GitHub Actions to run both test suites on this branch and pull requests.

## Validation
- Latest GitHub Actions run: passed for commit `cc00baaa7820958ad11e629bd7a337b3e7a07cb0`.
- Existing smoke checks and current-user API tests passed.
- Checkout endpoint mocked security tests passed.
- Phases 5–8 static acceptance and JavaScript syntax checks passed.

## Not yet verified / release gates
- The Cloudflare Pages branch preview has not been confirmed or browser-tested.
- No Lighthouse/PageSpeed/Core Web Vitals field data or real-device viewport measurements have been collected.
- No GA4 measurement ID has been configured; no analytics property has been activated.
- No live Stripe transaction, Supabase migration, production deployment or DNS change has been performed.
- The CSP should be observed on the branch preview before production rollout, particularly any browser-reported blocked resources from older app subpaths or external embeds.
