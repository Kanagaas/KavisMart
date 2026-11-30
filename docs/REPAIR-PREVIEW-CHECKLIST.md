# KavisMart Repair Preview Checklist

This checklist is for isolated preview deployments only. Do not attach production hostnames, change production DNS, or deploy from `main` as part of this repair.

## Repositories and branches

- `Kanagaas/KavisMart`: `repair/site-full-stack-20261201`
- `Kanagaas/KavisMart-Unified-SaaS-Foundation`: `repair/site-full-stack-20261201`
- Backups are preserved on `backup/site-repair-20261201` in each repository.

## Cloudflare Pages project layout

Create or use separate preview projects, each pinned to the repair branch:

| App | Build output directory | Preview validation |
|---|---|---|
| Main website | `/` | Existing Coming Soon homepage remains unchanged |
| Automation Studio | `apps/automation` | Login, command list, admin route |
| Marketplace | `apps/market` | Listing, filters, account route |
| Studio | `apps/studio` | Editor, save/load, account route |

The Pages Functions directory is at repository root: `functions/`. For the Automation preview, verify that Pages Functions are included when the output directory is `apps/automation`; if the project's root-directory setting excludes the root `functions/` folder, adjust the project root/build settings rather than copying secrets or duplicating function code.

Use generated `*.pages.dev` preview hostnames. Do not attach `kavismart.com`, `automation.kavismart.com`, `market.kavismart.com`, or `studio.kavismart.com` to a preview project.

## Automation admin endpoint

The admin dashboard now calls `GET /api/automation-admin`. Configure these Cloudflare Pages environment variables in the preview environment only:

- `ADMIN_ALLOWED_ORIGIN`: the exact HTTPS `*.pages.dev` preview origin for the Automation preview.
- `SUPABASE_URL`: the intended non-production Supabase project URL.
- `SUPABASE_PUBLISHABLE_KEY` (or `SUPABASE_ANON_KEY`): public key used only to validate the user session with Supabase Auth.
- `SUPABASE_SERVICE_ROLE_KEY`: private server-side key; never expose to browser builds or logs.

The endpoint:
- Accepts only the configured Automation origin.
- Validates the bearer session against Supabase Auth.
- Requires trusted `app_metadata.role = admin`.
- Uses the service-role key only server-side to read payment events and summary data.
- Returns no-store responses and does not expose raw payment-event identifiers.

Before testing, confirm the actual Automation preview origin and adjust the origin allowlist through a reviewed branch change. Never broaden CORS to `*`.

## Supabase preview and schema gates

- The connected KavisMart project is `uyazlcqecuxfvkvvcxss`.
- The existing Supabase development branch is currently reported as `MIGRATIONS_FAILED`; do not use it as a clean test environment.
- A new Supabase development branch was quoted at **$0.01344/hour**. Do not create one until the owner explicitly approves the recurring hourly cost.
- The separate project named `Deployment` (`ebbaojncapicwvuyvyow`) has existing tables but an empty migration history. Do not replay repository migrations into it until the owner confirms whether it is production and a schema baseline/backup is established.
- The Foundation security migration is committed to the repository repair branch only; it has not been applied to any database.

## Security tests

Run with isolated test identities and no real payments:

1. Anonymous request to admin endpoint returns 401.
2. Signed-in non-admin request returns 403.
3. Admin with trusted `app_metadata.role = admin` can read the summary.
4. User A cannot read or mutate User B's profile/project.
5. Authenticated profile update may change `display_name`, but not role or identity fields.
6. Payment-event table remains inaccessible to anon/authenticated browser roles.
7. Replayed Stripe/Razorpay webhook event IDs are idempotent; invalid signatures are rejected.
8. Checkout abuse controls are tested with provider test keys and a Cloudflare rate-limit rule.
9. Private download rejects altered, expired and unpaid tokens; valid test order returns the expected R2 object.
10. Signup, email confirmation, password reset, and cross-subdomain redirect behavior are tested on preview.

## Cloudflare rate limiting

Configure rate limits in the Cloudflare preview zone for:
- `/api/checkout`
- `/functions/v1/kas-create-subscription-checkout`
- `/functions/v1/kas-create-razorpay-subscription`

Start with conservative per-IP thresholds, observe false positives, and avoid throttling webhook endpoints solely by IP unless provider source IPs are verified and maintained. Webhooks must rely on signature validation and provider event idempotency. Record the exact deployed rule IDs and limits in the release notes.

## Content Security Policy

Do not enable an enforced CSP until all script, font, image, and API origins have been inventoried for each app. First deploy `Content-Security-Policy-Report-Only` to preview, inspect violations, then propose an enforced policy. Do not enable HSTS or change DNS as part of preview testing.

## Rollback

- Revert the preview branch commit or restore the previous Pages preview deployment.
- Revert SQL changes only with a reviewed compensating migration; do not disable RLS or restore broad browser grants.
- Keep production `main`, production DNS and live Supabase schema unchanged until a separately approved release.
