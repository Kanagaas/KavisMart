# Premium eBook Staging Storage & Environment Setup

## Stripe Preview environment variables
Create these as Stripe TEST Price IDs in Cloudflare Pages Preview only:
- `STRIPE_PRICE_EBOOK_01` — The AI Digital Product Business Playbook ($19.00 proposed)
- `STRIPE_PRICE_EBOOK_02` — AI eBook Creation Studio ($17.00 proposed)
- `STRIPE_PRICE_EBOOK_03` — The Etsy Seller AI Growth Toolkit ($19.00 proposed)
- `STRIPE_PRICE_EBOOK_04` — AI Prompt Engineering for Digital Creators ($15.00 proposed)
- `STRIPE_PRICE_EBOOK_05` — The 7-Day Digital Product Launch Sprint ($19.00 proposed)
- `STRIPE_PRICE_EBOOK_06` — The Solo Founder’s AI Business Systems Manual ($19.00 proposed)
- `STRIPE_PRICE_EBOOK_07` — Digital Product Pricing & Bundling Strategy ($17.00 proposed)
- `STRIPE_PRICE_EBOOK_08` — AI Content Marketing for Digital Product Creators ($19.00 proposed)
- `STRIPE_PRICE_EBOOK_09` — The Independent KDP Publishing Workflow ($19.00 proposed)
- `STRIPE_PRICE_EBOOK_10` — The Digital Product Customer Experience Handbook ($17.00 proposed)
- `STRIPE_PRICE_EBOOK_BUNDLE` — Complete 10-book Founder Library ($99 proposed)

Do not put secret keys or Price IDs in browser JavaScript. The existing `STRIPE_SECRET_KEY` must be a test secret in Preview.

## Private R2 object keys
Upload each individual product ZIP to the private bucket bound as `PRODUCTS_BUCKET`:
- `premium-ebooks/ai-digital-product-business-playbook_premium_bundle.zip`
- `premium-ebooks/ai-ebook-creation-studio_premium_bundle.zip`
- `premium-ebooks/etsy-seller-ai-growth-toolkit_premium_bundle.zip`
- `premium-ebooks/ai-prompt-engineering-for-creators_premium_bundle.zip`
- `premium-ebooks/digital-product-launch-in-7-days_premium_bundle.zip`
- `premium-ebooks/solo-founder-ai-business-systems_premium_bundle.zip`
- `premium-ebooks/digital-product-pricing-and-bundling_premium_bundle.zip`
- `premium-ebooks/ai-content-marketing-for-creators_premium_bundle.zip`
- `premium-ebooks/kdp-publishing-workflow_premium_bundle.zip`
- `premium-ebooks/digital-product-customer-experience_premium_bundle.zip`
Bundle:
- `premium-ebooks/KavisMart_10_Premium_AI_Business_Ebooks_V1.zip`

Do not make the bucket public. The download route returns the object only after verifying the HMAC token, a paid Supabase order and an unexpired delivery entitlement.

## Supabase
Apply `supabase/migrations/202612170001_premium_ebook_orders.sql` to the isolated staging database only after review and backup. Keep `digital_orders` inaccessible to anon/authenticated roles; server-side service role only.

## Webhook
Add the existing `/api/stripe-webhook` endpoint to the Stripe TEST webhook configuration. Subscribe to `checkout.session.completed` and `checkout.session.async_payment_succeeded`. Store the TEST signing secret in Preview only.

## Release gate
Do not publish or deploy until all ten individual objects plus the bundle are verified, the migration is applied, and success/failure/cancel/duplicate/expired/unpaid delivery tests pass.
