# Premium eBook Marketplace Integration — Staging QA

## Implemented in branch
- [x] Dedicated premium ebook catalogue page with ten products and complete bundle.
- [x] USD display pricing and secure checkout client flow.
- [x] Server-side Stripe Price ID allowlist; no client-supplied amount or Price ID accepted.
- [x] Existing verified Stripe webhook extended to recognise ebook product IDs.
- [x] Existing paid-order ledger and email delivery reused.
- [x] Existing private download route extended with explicit R2 object-key allowlist.
- [x] Supabase migration adds the ebook IDs to the digital-order constraint.
- [x] R2 object-key manifest and required environment variables documented.

## Required staging setup — not performed
1. Set STRIPE_PRICE_EBOOK_01 through STRIPE_PRICE_EBOOK_10 and STRIPE_PRICE_EBOOK_BUNDLE to Stripe TEST Price IDs in Cloudflare Pages Preview.
2. Apply the new Supabase migration to the isolated staging project after review and backup.
3. Upload each generated individual ZIP to the private PRODUCTS_BUCKET at its exact key; upload the master ZIP for the bundle.
4. Configure the staging Stripe webhook endpoint and confirm the event signing secret.
5. Confirm Resend sender, SITE_URL, service-role secret and download-token secret are staging values.

## Tests
- Static allowlist and product ID mapping reviewed.
- Checkout cannot accept arbitrary amount or Stripe Price ID from browser input.
- Webhook still requires a valid Stripe signature, paid status and one-time payment mode.
- Download still requires HMAC token, matching paid order and unexpired entitlement.
- Duplicate order insert remains idempotent; delivery claim remains in place.

## Blocked / pending
- No Stripe Price IDs or secret values were created or changed.
- No Supabase migration was applied.
- No R2 objects were uploaded.
- No live or test payment was initiated.
- No browser end-to-end or webhook integration tests were run.
- Editorial review and final legal/policy review remain pending.
- No deployment, merge or publication performed.

## Execution evidence
- [x] GitHub branch and integration files verified after commit.
- [x] Static regression test script added at `scripts/test-premium-ebook-integration.mjs`.
- [x] Existing smoke workflow updated to include this staging branch and the new test.
- [ ] GitHub Actions run: no run record was returned for the latest branch commit at the time of this report; do not mark CI as passed.
- [ ] Browser checkout, webhook, email and private R2 download tests require configured staging services and test credentials.
