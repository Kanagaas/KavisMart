# KavisMart Frontend Suite V1

This is an isolated frontend preview package. It does not replace the root homepage or the independent Marketplace and Creator Studio deployments.

## Preview routes

- `/frontend/` — landing page and responsive global header/footer
- `/frontend/#login` — Supabase email/password sign-in
- `/frontend/#signup` — Supabase registration
- `/frontend/#dashboard` — workspace overview and responsive sidebar
- `/frontend/#profile` — profile metadata editor
- `/frontend/#pricing` — Free/Pro comparison
- `/frontend/#checkout` — intentionally disabled checkout information page

## Integration notes

- Uses the root `supabase-config.js` browser-safe publishable key; never add service-role or Stripe secret keys to browser code.
- Authentication uses Supabase Auth. Profile updates write only Supabase Auth user metadata.
- Project lists, usage credits, paid entitlements and billing history are not fabricated; those require their authorized backend APIs.
- Checkout is disabled until the existing server-side Stripe/Razorpay mapping, tax configuration, webhook processing and subscription entitlements are verified.
- Footer legal links reuse the existing root privacy, terms and refund pages.

## Release safety

Deploy this package to a preview first. Do not point the production root route at it until responsive browser testing, authentication redirect testing and accessibility checks pass. Preserve `apps/market` and `apps/studio` as separate Cloudflare Pages projects.
