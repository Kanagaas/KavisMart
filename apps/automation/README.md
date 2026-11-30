# KavisMart Automation Studio

Separate Cloudflare Pages app. It does not replace the root website, Marketplace, Studio or Store.

## Cloudflare Pages preview
Create a NEW Pages project in the existing Cloudflare account:
- Repository: `Kanagaas/KavisMart`
- Branch: `feature/automation-studio-v1-final`
- Framework preset: None
- Build command: blank
- Build output directory: `apps/automation`
- Project name suggestion: `kavismart-automation`
- Preview URL: use the exact `*.pages.dev` URL Cloudflare assigns.
- Do not change settings, domains, routes or build commands of existing KavisMart Pages projects.

After preview verification, attach `automation.kavismart.com` as a custom domain to THIS new Pages project only. Keep root DNS and all existing website routes unchanged.

## Supabase Auth
Existing project: `uyazlcqecuxfvkvvcxss`.
In Authentication > URL Configuration, add the exact preview URL and `https://automation.kavismart.com` to Redirect URLs. Keep the existing Site URL and all other KavisMart redirects unchanged. Test signup confirmation, login, logout and password recovery.

## Stripe TEST subscriptions
A separate Stripe TEST-mode product and recurring price were created for Automation Studio Pro: INR 999/month. Price ID is stored in `public.kas_plans.stripe_price_id`. The dedicated Edge Functions are:
- `kas-create-subscription-checkout` (JWT required)
- `kas-stripe-subscription-webhook` (signature verified)

A TEST-mode webhook endpoint was created at:
`https://uyazlcqecuxfvkvvcxss.supabase.co/functions/v1/kas-stripe-subscription-webhook`

Enable these events: `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`.

Copy the endpoint's signing secret from Stripe TEST-mode webhook details into Supabase Edge Function Secrets as `STRIPE_AUTOMATION_WEBHOOK_SECRET`. Existing `STRIPE_SECRET_KEY` is used only if it is a test key. Do not copy secrets into GitHub or browser code. Stripe Checkout currently allows only `https://automation.kavismart.com`; do not run checkout from the preview hostname.

## Razorpay TEST subscriptions
Separate functions are deployed:
- `kas-create-razorpay-subscription` (JWT required)
- `kas-razorpay-subscription-webhook` (signature verified)

Create a monthly INR 999 plan in Razorpay TEST mode, then set its plan ID in `public.kas_plans.razorpay_plan_id`. Add these Edge Function Secrets: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`. Configure the webhook URL:
`https://uyazlcqecuxfvkvvcxss.supabase.co/functions/v1/kas-razorpay-subscription-webhook`
Subscribe to Razorpay subscription lifecycle events (authenticated, activated, charged, pending, halted, cancelled, completed). Razorpay credentials and plan are not configured yet.

## Admin
The read-only admin page is `/admin.html`. Admin-only RLS policies use trusted `app_metadata.role = 'admin'`. Assign this only to the designated administrator through Supabase Auth admin tooling, then refresh that user's session. Do not use user-editable `user_metadata` for admin authorization.

## Security
Only the Supabase publishable key is present in browser code. Never add Supabase secret/service-role keys, Stripe secret keys, Razorpay secrets or webhook signing secrets to this repository or frontend. Store and Store checkout Edge Functions remain unchanged.
