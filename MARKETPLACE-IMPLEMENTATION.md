# KavisMart Marketplace — implementation notes

## Published route
- Marketplace preview: `/marketplace.html`
- Existing Coming Soon homepage: `/index.html` (unchanged)
- Existing Creator Commerce Studio: `/studio.html` (unchanged)

## Included in this release
- Responsive KavisMart marketplace landing page using the dark emerald and gold brand palette.
- Search and Free/Pro filters for tool cards.
- Five working, browser-local free utilities:
  1. Listing Title Helper
  2. Product Description Builder
  3. Digital Product Pricing Calculator
  4. Keyword Organizer
  5. Product Launch Checklist
- Ten Pro product previews with clear Planned / Preview labels.
- Links to the existing Creator Commerce Studio.
- Service worker cache updated to `km-marketplace-v1` and includes `/marketplace.html`.

## Important production boundaries
This release is a static marketplace preview. It does not implement user accounts, Supabase persistence, AI API calls, subscriptions, Stripe/Razorpay checkout, paid entitlements, product delivery, or live Etsy/Amazon/Shopify publishing. The Pro cards are previews, not purchasable products. Do not advertise payments or account features as active until server-side integrations and end-to-end tests are complete.

## Deploy
Cloudflare Pages is connected to GitHub branch `main`. The new commits should trigger a production deployment automatically. After the deployment succeeds, test:
- `https://kavismart.com/marketplace.html`
- `https://kavismart.com/`
- `https://kavismart.com/studio.html`

On Android Chrome, if an older cached page appears, close the tabs and reopen in Incognito. The service worker cache version has been incremented to force a fresh asset cache on activation.

## Next production milestones
1. Approve product catalogue names, features and commercial pricing.
2. Create Supabase schema, authentication, user profiles and row-level security.
3. Implement server-side AI routes, credit metering and abuse limits.
4. Implement Stripe and Razorpay checkout with verified webhooks and entitlement checks.
5. Build protected customer dashboard, saved projects and secure file delivery.
6. Add legal pages, privacy disclosures, support and analytics.
7. Run security, mobile, accessibility and payment sandbox tests before public sale.
