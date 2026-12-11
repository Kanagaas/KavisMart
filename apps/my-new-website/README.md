# My New Website — Digital Products Marketplace

A separate static marketplace application built within the KavisMart repository. It does not replace the root KavisMart homepage, current Marketplace deployment or Store.

## Included in this milestone
- Responsive public marketplace and Supabase-backed published product catalog
- Search, category filtering and price sorting
- Product detail page
- Supabase email/password authentication
- Customer dashboard with saved products and signed-in enquiry history
- Contact form with input validation and a honeypot field
- Additive Supabase schema migration with row-level security
- Starter Privacy and Terms pages

## Supabase setup
1. Back up and review the intended Supabase project.
2. Apply supabase/migrations/202612010001_my_new_website_marketplace.sql.
3. Confirm the three mnw_* tables exist and RLS is enabled.
4. Test catalog reads as anonymous and authenticated users.
5. Test that a user can only read/save/delete their own saved products.
6. Test that anonymous users can submit contact messages but cannot read messages.
7. Test that authenticated users can read only their own contact messages.
8. Add products through a trusted Supabase admin workflow and set is_published=true only after reviewing listing content.

The app reuses the existing KavisMart Supabase project URL and browser publishable key. The key is browser-safe; never add a service-role key or payment secret to this directory.

## Cloudflare Pages preview
Create a new Pages project connected to Kanagaas/KavisMart:
- Production branch for eventual release: main
- Framework preset: None
- Build command: leave blank
- Build output directory: apps/my-new-website

Preview the feature branch first. Do not attach a custom domain until the preview and Supabase tests pass. Keep the existing root, market.kavismart.com and Studio projects unchanged.

## Not enabled in this milestone
- Checkout, subscriptions, paid download delivery or order fulfilment
- Admin product management UI
- Email notifications for contact messages
- CAPTCHA/rate limiting or automated spam triage

Do not advertise products as purchasable until a separate server-side checkout, verified webhook, private file delivery and entitlement workflow is implemented and tested.
