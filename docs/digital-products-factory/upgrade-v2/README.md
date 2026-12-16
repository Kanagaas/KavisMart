# KavisMart Digital Products Factory — Upgrade V2

**Status:** staging preparation only  
**Branch:** `kavismart-dpf-upgrade-v2`  
**Design:** Blue–Cyan Premium  
**Target markets:** US, UK, Canada, Australia, India

## Audited baseline
The existing repository includes a planner-factory preview, Creator Studio product library, marketplace pages and storefront planning. The planner preview describes built-in templates and explicitly says it does not connect to a live AI model, accept uploads, charge payments or publish to Etsy. Existing originals are preserved.

## V2 deliverable
Product: **AI Digital Product Business Playbook**  
Customer formats: PDF, DOCX, EPUB and ZIP.  
Companion assets: marketplace listing draft, product metadata and QA report.

## Integration boundary
This branch documents the integration contract. It does not activate payment providers, apply database migrations, upload files to production storage, change live routing, deploy, or merge.

## Proposed flow
1. Admin creates a product draft and uploads reviewed release assets.
2. Product version records immutable file metadata and storage keys.
3. Admin reviews content, rights, listing claims and QA status.
4. Publishing action exposes only approved product metadata.
5. Checkout is created server-side with a provider-specific order reference.
6. A verified payment webhook marks the order paid idempotently.
7. Server checks the entitlement and issues a short-lived signed download URL.
8. Download events and refunds/revocations are recorded.

## Required secrets (server-side only)
Stripe secret key and webhook signing secret; Razorpay key secret and webhook secret; Supabase service role key; Cloudflare R2 credentials. Never put secrets in browser code, repository files or product metadata.

## Release gates
- Database migration reviewed and applied only to a dedicated staging project.
- RLS and authorization tests pass.
- Webhook signature and replay/idempotency tests pass.
- Signed URL expiry and unauthorized download tests pass.
- Refund/revocation behavior tested.
- Product files opened and checked in target readers.
- Explicit owner approval before production deployment or merge.
