# KavisMart Store V4 — preview and release checklist

## Preview scope
V4 refreshes only the digital storefront presentation and its checkout/delivery reliability. It retains the V2, V3 and V2+V3 bundle IDs, current USD price points, existing Stripe checkout endpoint, Supabase order ledger, Resend delivery and private R2 object keys. No production domain, main branch, DNS, secrets, or live database are changed by this branch.

## Preview branch
- Branch: `store-v4-complete-preview`
- Base: `launch/digital-products-v1` (the existing digital-store implementation)
- Expected preview path: `/products.html`
- Cloudflare Pages should create a branch preview if the connected project is configured for preview deployments. The preview URL is assigned by Cloudflare; do not assume a URL until the deployment completes.

## Existing products retained
- V2: $7.99 one-time — handbook + workbook ZIP
- V3: $14.99 one-time — developer edition PDF
- V2 + V3 bundle: $24.99 one-time — consolidated ZIP

The product objects must remain in the private R2 bucket under the existing object keys:
- `v2/KavisMart_V2_Advanced_Professional.zip`
- `v3/KavisMart_Advanced_V3_Developer_Edition_A4.pdf`
- `bundle/KavisMart_V2_V3_Digital_Bundle.zip`

## Preview verification
1. Confirm the Cloudflare preview build succeeds and `/products.html`, `/store-v4.css`, and `/store-v4.js` load.
2. Check responsive layout at mobile and desktop widths, keyboard focus, navigation anchors, comparison table, FAQ and all three product cards.
3. Keep Stripe test-mode keys and test Price IDs in Preview environment only. Never copy production secrets into Preview.
4. Use a separate test Supabase project if possible. Apply the migration there and confirm RLS is enabled and anon/authenticated privileges are revoked.
5. Confirm the private R2 binding and all three preview/test product objects exist.
6. Test successful payment, failed/cancelled payment, duplicate webhook delivery, invalid signature, missing buyer email, email delivery failure/retry, invalid token, expired token, unpaid session and missing object.
7. Verify a successful test payment creates one order and delivers one email; a duplicate event must not create a second order or duplicate delivery.
8. Verify a download is unavailable before the verified paid webhook and after expiry.

## Backend hardening in V4
- Webhook delivery uses a database claim timestamp to avoid concurrent duplicate emails. A failed Resend call releases the claim for retry.
- Download tokens are checked against a paid order and database expiry before reading from the private R2 bucket.
- Service-role credentials remain server-only.

## Production release gates — not completed by this PR
- [ ] Preview build and browser checks pass.
- [ ] Supabase migration applied and reviewed in the intended project; backup/restore plan confirmed.
- [ ] RLS and service-role-only access verified.
- [ ] Preview-only Stripe test checkout and webhook tests pass.
- [ ] All three private R2 objects verified by checksum/content inspection.
- [ ] Resend sender and retry behavior verified.
- [ ] Refund/terms, tax treatment and seller eligibility reviewed for the selling entity and customer markets.
- [ ] Production secrets independently confirmed; no test secrets in production or vice versa.
- [ ] Explicit approval to merge and separately deploy production.

This branch is a preview implementation, not evidence that live payments or delivery are active. Do not merge or announce production checkout until all release gates pass.