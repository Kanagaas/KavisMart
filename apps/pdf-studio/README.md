# KavisMart AI PDF Studio Pro — isolated implementation

Status: development preparation only. This branch is not deployed and the migration has not been applied.

## Commercial configuration

- Plan: AI PDF Studio Pro
- Price: ₹499/month (INR 49,900 minor units)
- Grant: 500 credits after each verified, successfully paid Stripe invoice
- Standard PDF: 10 credits (maximum 50 standard PDFs per fully unused monthly grant)
- Rollover: none; credits belong to one billing period and are usable only inside that period
- Provider in Phase 1: Stripe TEST mode only

This product is isolated from Automation Studio. Do not alter `kas_plans`, `kas_subscriptions`, `kas_payment_events`, `kas-create-subscription-checkout`, `kas-stripe-subscription-webhook`, or the Automation Studio ₹999/month Stripe price.

## Branch and files

Branch: `feature/pdf-studio-pro-billing-credits`

- `supabase/migrations/20261209000100_pdf_studio_pro_billing_credits.sql` — additive tables, RLS and credit RPCs; NOT applied.
- `apps/pdf-studio/README.md` — implementation, integration and preview test plan.

## Database design

All new objects use the `pdf_studio_*` prefix. The migration does not modify or reuse the existing shared `user_credits` aggregate because that table has no per-product billing-period expiry.

- `pdf_studio_plans`: separate INR 499 plan configuration, 500 monthly credits, 10-credit standard PDF cost. Stripe Price ID intentionally remains unset until a dedicated TEST-mode recurring price is created.
- `pdf_studio_subscriptions`: product-specific Stripe subscription mapping.
- `pdf_studio_credit_periods`: one row per successfully paid invoice; unique invoice ID; 500 credits, period start/end and remaining balance.
- `pdf_studio_credit_transactions`: immutable-style grant/debit/refund ledger with unique idempotency key.
- `pdf_studio_usage_logs`: one request ID per user's generation operation, reservation and settlement status.
- `pdf_studio_payment_events`: Stripe event idempotency record; backend-only.

The authenticated reservation RPC locks a current period and reserves exactly 10 credits atomically. A service-role-only settlement RPC finalizes success or refunds a failed job exactly once. A service-role-only grant RPC creates one 500-credit period for one verified invoice. The period-bound model prevents rollover: an expired period is never selected for a new reservation.

## Stripe TEST checkout integration

Create a dedicated Stripe TEST-mode product and monthly recurring price for INR 499. Do not reuse the Automation Studio ₹999 price. Store its non-secret Price ID in `pdf_studio_plans.stripe_price_id` only after review of the dedicated product.

Add a new Edge Function `pdf-studio-create-subscription-checkout`:
1. Accept POST only and enforce an explicit allowlist for the PDF Studio preview origin.
2. Validate the Supabase access token using Supabase Auth; derive user ID from the verified token, never request body.
3. Read only `pdf_studio_plans.plan_key = 'pro_monthly'`; require active=true, currency=INR, amount_minor=49900 and a configured Stripe Price ID.
4. Require `STRIPE_PDF_STUDIO_SECRET_KEY` to begin with `sk_test_`; never fall back to the shared Automation secret.
5. Create Stripe Checkout in subscription mode, setting user_id, plan_key and app=\"kavismart-pdf-studio\" metadata on both Checkout Session and Subscription.
6. Return only Checkout URL and session ID; do not grant credits from a checkout redirect.

Add a separate `pdf-studio-stripe-webhook`:
1. Verify Stripe's timestamped HMAC signature against the raw request body, with a short replay window.
2. Record event ID in `pdf_studio_payment_events`; handle duplicate event IDs idempotently.
3. Process subscription lifecycle events to upsert only `pdf_studio_subscriptions`.
4. Grant 500 credits only after a verified `invoice.paid` event whose invoice belongs to the matching PDF Studio subscription and whose subscription metadata identifies this app.
5. Derive billing period boundaries from the paid invoice line/subscription data; reject missing or inconsistent identifiers.
6. Call `pdf_studio_grant_period_credits` with the verified invoice ID. Never grant on `checkout.session.completed` or `customer.subscription.created` alone.
7. On `invoice.payment_failed`, mark the subscription past_due; do not create a new credit period. Keep access only through an already-paid period's end.

Required TEST-mode environment variables, to be configured later by an authorized operator (not in this branch): `STRIPE_PDF_STUDIO_SECRET_KEY`, `STRIPE_PDF_STUDIO_WEBHOOK_SECRET`. Supabase URL and service-role key are supplied by the Supabase function runtime; do not put service-role keys in browser code or Git.

## PDF generation integration

A dedicated server endpoint `pdf-studio-generate` must:
- Verify the bearer token and derive user ID server-side.
- Verify an active paid subscription and a current unexpired credit period.
- Call `pdf_studio_reserve_standard_pdf` with a client-generated idempotency UUID; the server/RPC fixes the price at 10 credits.
- Call the AI provider only from the server; provider keys must never enter HTML/JS or Git.
- Generate the PDF and store it in a private R2 bucket under a user-scoped object key.
- On success, call the service-role settlement RPC with the object key.
- On failure, call settlement with success=false so the 10 credits are refunded exactly once.
- Return a short-lived signed download URL; do not make the bucket public.

The browser must not supply user_id, credit cost, remaining balance, plan price, Stripe status or object ownership as trusted inputs.

## Cloudflare inspection and preview deployment gate

Cloudflare connection was not visible in the connected-account status at the time this branch was prepared. Before choosing a Pages project or preview target, perform a read-only inspection of:
- Existing Pages project names, production branches, build output directories, custom domains and recent deployment state.
- Existing Workers and routes relevant to kavismart.com and its subdomains.
- R2 buckets/bindings and environment binding names (names only; never reveal secret values).
- Git integration and preview-branch settings.

No existing Pages project, production branch, custom domain, DNS record, Worker route, environment variable or secret may be changed. The preview must be an isolated new Pages project or a confirmed safe preview configuration with a branch-only deployment. Do not attach a production custom domain.

## Preview test plan

1. **Static isolation:** verify new paths only; diff contains no changes to Automation Studio, root site, Store, Marketplace or shared billing files.
2. **SQL review:** run migration in a disposable Supabase preview project first; inspect grants, RLS policies and function ACLs; do not apply to production.
3. **Plan boundary:** checkout refuses inactive plan, wrong currency, wrong amount, missing price ID and any non-test Stripe secret.
4. **Checkout:** create a test subscription at INR 499/month; verify metadata app key and user ID; ensure Automation Studio checkout still reads its own ₹999 plan and function unchanged.
5. **Webhook:** valid signature accepted; invalid/stale signature rejected; duplicate event ID does not double process; cross-app metadata rejected.
6. **Credit grant:** one successful paid invoice creates exactly 500 credits and one ledger grant; repeated webhook/invoice does not add credits.
7. **Usage:** one standard PDF reserves exactly 10 credits; 50 standard PDFs can consume the grant; the next request fails without a negative balance.
8. **Concurrency/idempotency:** parallel reservations never overspend; repeated request UUID does not debit twice.
9. **Refund:** failed generation restores 10 credits once; repeated settlement does not double refund; successful generation cannot be refunded by an authenticated browser client.
10. **No rollover:** unused credits from a prior period cannot be consumed after period_end; next invoice gets a new 500-credit period.
11. **Subscription lifecycle:** cancel-at-period-end preserves access only until paid-through expiry; failed invoice creates no new credits; canceled/expired subscriptions cannot reserve new usage.
12. **RLS:** two users cannot read each other's subscription, periods, ledger or usage; anon cannot read private rows or payment events; only service_role can write billing state.
13. **Storage:** R2 object keys are user-scoped; bucket private; signed links expire; unauthorized user cannot download another user's file.
14. **UI/device:** test signup/login/logout, checkout return/cancel, credit balance, generation progress/failure, PDF download and mobile layout.
15. **Regression:** verify root site, Store, Marketplace and Automation Studio production remain untouched.

## Explicitly out of scope

No migration execution, Supabase secret changes, Stripe live-mode configuration, Razorpay, production domain/DNS changes, production deployment, merge to main or production website edits.
