# KavisMart Automation Studio

Cloudflare Pages output directory: `apps/automation`.
Suggested custom domain: `automation.kavismart.com` (attach only after preview verification).

This app connects to the existing Supabase project `uyazlcqecuxfvkvvcxss` using its browser-safe publishable key. It reads the `kas_commands` catalogue, supports Supabase Auth email signup/login/logout, and saves prompts in `kas_saved_prompts`.

## Deploy preview
- Framework preset: None
- Build command: blank
- Build output directory: `apps/automation`
- Production branch: `main` after PR review and merge
- Preview this branch first; do not change the root website, Studio or Marketplace Pages projects.

## Auth configuration
In Supabase Authentication > URL Configuration, add the Cloudflare Pages preview hostname and the approved production hostname to Redirect URLs. Keep the existing Site URL and other KavisMart redirect URLs unchanged. Test confirmation and recovery email flows on the exact deployed host.

## Billing
Pro subscription billing is intentionally disabled. Existing KavisMart Store Stripe functions process one-time digital-product purchases and must not be reused for recurring subscriptions. Create separate recurring price IDs, dedicated subscription checkout/webhook handlers, idempotent event processing and subscription entitlement lifecycle before charging customers.

## Security
Only the publishable key is present in browser code. Never add Supabase secret/service-role keys, Stripe secret keys, Razorpay secrets or webhook signing secrets to this directory.
