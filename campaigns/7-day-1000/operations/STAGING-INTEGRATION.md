# Campaign staging integration — implementation and release gates

## Implemented in the isolated GitHub branch
- Campaign-only Stripe Checkout endpoint: POST /api/campaign-checkout.
- Checkout is hard-gated by CAMPAIGN_CHECKOUT_ENABLED=true and a Stripe secret beginning sk_test_; the returned session is also checked for livemode=false and a cs_test_ identifier.
- Campaign-only webhook endpoint: POST /api/campaign-stripe-webhook; validates the Stripe signature and timestamp, accepts only paid test sessions tagged with campaign metadata, records the order and claims one delivery email.
- Campaign-only download endpoint: GET /campaign-download?token=...; validates an HMAC token, confirms a paid unexpired order in Supabase and reads from a private R2 binding.
- Premium setup service orders receive an order confirmation email and a contact instruction rather than a download link.
- Existing KavisMart checkout, webhook and download endpoints are not modified.

## Required staging environment bindings
Set these only in the Cloudflare Pages Preview environment for the campaign branch:
- CAMPAIGN_CHECKOUT_ENABLED=true
- STRIPE_SECRET_KEY=sk_test_... (test key only)
- STRIPE_WEBHOOK_SECRET=whsec_... (test endpoint signing secret)
- CAMPAIGN_STRIPE_PRICE_STARTER=price_...
- CAMPAIGN_STRIPE_PRICE_BUNDLE=price_...
- CAMPAIGN_STRIPE_PRICE_SETUP=price_...
- SITE_URL=<the exact Cloudflare preview origin>
- SUPABASE_URL=<dedicated staging Supabase project URL>
- SUPABASE_SERVICE_ROLE_KEY=<staging-only service role secret>
- DOWNLOAD_TOKEN_SECRET=<random high-entropy secret unique to this preview>
- RESEND_API_KEY=<staging transactional email credential>
- RESEND_FROM=<verified staging sender>
- R2 binding named CAMPAIGN_PRODUCTS_BUCKET, bound to a private staging bucket.

Never reuse production secrets in Preview, never expose any secret in HTML or client JavaScript, and do not add secret values to GitHub files or logs.

## Stripe test product mapping
Create three one-time USD prices in the Kavi test-mode account and set the returned Price IDs as Preview secrets:
- starter: $29.00
- bundle: $99.00
- launch_setup: $199.00

The code does not create or activate Stripe products automatically. Confirm tax settings, seller eligibility and the correct merchant entity before live-mode setup.

## Private R2 objects to upload
- starter/KavisMart_AI_Digital_Business_Starter_Kit.zip
- bundle/KavisMart_Digital_Product_Creator_Bundle.zip

Upload the actual reviewed ZIP files to the private staging bucket. The R2 binding must not be public. Confirm each object's size and checksum before testing delivery.

## Supabase staging migration
Migration file: supabase/migrations/202612170001_campaign_digital_orders.sql.

Apply this migration only to a dedicated campaign staging project/branch. The currently connected KavisMart Supabase project is not modified by this GitHub commit. The table denies anon/authenticated access and grants server-side service_role access only.

## Test matrix before enabling preview checkout
1. Missing configuration returns 503.
2. Live-mode Stripe key is rejected.
3. Unknown product id or missing Price ID is rejected.
4. Cross-origin checkout request is rejected.
5. Test checkout creates a session with campaign metadata.
6. Invalid webhook signature and stale timestamp are rejected.
7. Unpaid, live-mode, wrong-campaign and unknown-product sessions are rejected.
8. Duplicate webhook delivery produces one order and one delivery email.
9. Email failure releases the delivery claim for retry.
10. Invalid token, unpaid order, expired token and wrong campaign are denied.
11. Missing R2 object returns 503 without exposing a public object URL.
12. Starter and bundle orders download the correct ZIP; service orders do not receive a download.

## Current blockers
- No dedicated KavisMart campaign Supabase staging project/branch is currently available in the connected project list.
- No dedicated campaign R2 staging bucket or uploaded product ZIP objects has been provisioned.
- Stripe test Price IDs and a test webhook endpoint signing secret have not been created/configured.
- Resend Preview sender/credentials have not been confirmed.
- No browser-based end-to-end payment test has been run.
- No deployment or merge has been performed; both still require explicit owner approval.
