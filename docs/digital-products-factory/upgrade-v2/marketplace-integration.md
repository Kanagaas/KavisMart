# Marketplace integration contract — DPF V2

## Product lifecycle
`draft → review → approved → published → archived`

A published product must reference a reviewed immutable version. Do not mutate customer-facing assets in place; create a new version and retain the previous release for audit/support.

## Suggested records
- Product: SKU, slug, title, description, status, category, visibility, created_by, timestamps.
- Product version: product_id, version, manifest, private storage keys, checksum, file size, QA status, release notes.
- Order: customer_id, provider, provider_order_id, currency, amount_minor, status, idempotency_key.
- Entitlement: customer_id, product_id, order_id, status, granted_at, revoked_at.
- Download event: entitlement_id, version_id, timestamp, outcome, minimal security metadata.

## Access rules
- Public visitors may read only published product listing fields.
- Only authorized staff may create/update drafts, upload files, approve releases or publish.
- Customers may read only their own orders and entitlements.
- Customers never receive raw private storage keys or service credentials.
- A download endpoint must verify authenticated user + active entitlement before creating a short-lived signed URL.

## Payment verification
Create checkout sessions/orders on the server. Treat browser redirect success as informational only. Verify webhook signatures using the raw request body. Persist provider event IDs and process each event idempotently. Validate amount, currency, product/SKU and order reference before granting access.

## Provider mapping
Stripe: Checkout Session / PaymentIntent identifiers and signed webhook events.  
Razorpay: Order and Payment identifiers with verified webhook signatures.  
Use one internal order state model; do not trust client-submitted paid flags.

## Delivery
Store approved product versions in a private R2 bucket. Issue short-lived signed URLs only after entitlement checks. Set download limits/rate limits according to a documented support policy. Record failed and successful delivery attempts without logging sensitive payment data.

## Staging acceptance
1. Unpaid user cannot download.
2. Paid user receives only the purchased product version.
3. Duplicate webhook does not duplicate entitlement.
4. Invalid signature does not change order state.
5. Refund/chargeback can revoke entitlement according to policy.
6. Expired signed URL fails.
7. Cross-account access is denied.
8. Admin-only publish actions reject ordinary users.
