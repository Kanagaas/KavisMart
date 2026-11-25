# KavisMart Digital Store — launch configuration

## What this release adds
- `/products.html`: V2, V3 and bundle sales page.
- `POST /api/checkout`: creates Stripe-hosted one-time Checkout Sessions from server-side allowlisted Stripe Price IDs.
- `POST /api/stripe-webhook`: verifies Stripe signatures, records paid orders in Supabase and sends a private delivery link using Resend.
- `GET /download?token=...`: validates a signed, time-limited token and streams the purchased object from a private R2 bucket.
- `/order-success.html`: neutral confirmation page; it does not grant access by redirect alone.

## Product files to upload to private R2 bucket
Create a private R2 bucket, bind it to the Pages project as `PRODUCTS_BUCKET`, then upload:
- `v2/KavisMart_Advanced_V2_Complete_SaaS_Development_Handbook.pdf`
- `v3/KavisMart_Advanced_V3_Developer_Edition_A4.pdf`
- `bundle/KavisMart_V2_V3_Digital_Bundle.zip`

The V2 product includes its implementation workbook in the offer; either include the workbook in the V2 object as a ZIP instead, or amend the product file mapping before enabling V2 sales. The current V2 mapping is a single PDF and therefore must be updated to a ZIP containing both the handbook and workbook before live launch. Do not enable checkout until the object keys exist and have been tested.

## Supabase
1. Back up the project.
2. Run `supabase/migrations/202611250001_digital_orders.sql` in the correct Supabase project.
3. Keep RLS enabled. Do not add anon/authenticated read policies for `digital_orders`.
4. Use the service-role key only as a Cloudflare Pages secret; never put it in GitHub/browser code.

## Cloudflare Pages settings
Add Functions binding:
- R2 bucket binding: variable name `PRODUCTS_BUCKET`, select your private bucket.

Add encrypted environment variables/secrets for Production (and Preview separately if testing there):
- `SITE_URL` = `https://kavismart.com`
- `STRIPE_SECRET_KEY` = Stripe restricted/secret API key for this store
- `STRIPE_WEBHOOK_SECRET` = signing secret for the endpoint `https://kavismart.com/api/stripe-webhook`
- `STRIPE_PRICE_V2` = Stripe Price ID for the one-time V2 product
- `STRIPE_PRICE_V3` = Stripe Price ID for the one-time V3 product
- `STRIPE_PRICE_BUNDLE` = Stripe Price ID for the one-time bundle
- `SUPABASE_URL` = existing Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` = service-role secret (server-side only)
- `DOWNLOAD_TOKEN_SECRET` = random secret with at least 32 bytes of entropy
- `RESEND_API_KEY` = Resend API key
- `RESEND_FROM` = verified sender, e.g. `KavisMart <orders@kavismart.com>`

## Stripe configuration
Create three one-time prices in USD: 7.99, 14.99 and 24.99. Copy their Price IDs into the matching Cloudflare variables. Register a webhook endpoint at `https://kavismart.com/api/stripe-webhook` and subscribe to:
- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`

Use Stripe test mode first. Complete successful payment, declined payment, cancelled checkout, duplicate webhook delivery and refund/support checks. Then switch all variables and webhook to live mode. Never test live with a real charge unless you intend to purchase.

## Critical release gates
- [ ] Confirm the V2 download object is a ZIP containing both V2 handbook and workbook; update `functions/download.js` to point at it.
- [ ] Upload all three private product objects to R2.
- [ ] Apply the Supabase migration.
- [ ] Configure all Cloudflare secrets and the R2 binding.
- [ ] Create Stripe products/prices and configure webhook.
- [ ] Confirm Resend sender is verified and delivery works.
- [ ] Run end-to-end test payments in Stripe test mode and verify the file is not downloadable before a paid webhook.
- [ ] Test expired/invalid token, unknown order and missing R2 object.
- [ ] Review refund policy, terms, tax treatment and seller eligibility before live sales.

The repository change is a deployment scaffold, not proof that production payments or delivery are active. Do not announce live checkout until every gate passes.
