# KavisMart site improvements — Phases 1–4

Branch: `feature/app-auth-database-api-v1`  
Pull request: #53  
Scope: preview/source changes only. No production deployment or database migration.

## Phase 1 — SEO and metadata
- Homepage title, description, canonical, Open Graph, Twitter summary metadata and Organization JSON-LD.
- Consistent SVG favicon and linked web manifest.
- Public product, marketplace, legal and free-tool page metadata.
- Account and Studio routes marked `noindex,follow`.
- Sitemap extended for Marketplace and Contact. Sitemap URLs intentionally use the canonical production hostname; do not submit preview URLs to search engines.

## Phase 2 — responsive comparison table
- Edition comparison is contained in a horizontally scrollable region.
- Region is labelled and keyboard-focusable.
- Narrow-screen hint is displayed; the table's minimum width is contained by the region.

## Phase 3 — plan enquiries
- Five plan links lead to `/contact.html?topic=...`.
- Topic is prefilled; email and message are required.
- Submission opens the visitor's email client with a pre-addressed message.
- This is not a server-side submission and does not create an order, subscription or payment.

## Phase 4 — accessibility
- Skip links and main-content focus targets across homepage, products, marketplace, account, privacy, terms, refund policy, contact and free tools.
- Visible keyboard focus styling.
- Mobile navigation exposes expanded/collapsed state and accessible label.

## Validation boundaries
- GitHub Actions smoke checks run JavaScript syntax checks on the free tools and the existing project checks.
- Browser automation against `kavismart-preview.pages.dev` still observed an older deployed build during the audit. Do not treat that deployment as containing this branch's changes until the branch preview is published and re-tested.
- Exact viewport measurements were not available from the browser automation; responsive containment is implemented in CSS but requires visual confirmation on real mobile widths.
- No production files, live payments, customer records, DNS, or Supabase schema were changed.

A prompt-builder inline JavaScript syntax issue found by CI was corrected on the branch; the next workflow run is the acceptance check for that fix.
