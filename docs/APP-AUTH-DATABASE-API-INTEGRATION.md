# KavisMart Auth, Database and API Integration (V1)

## Scope and release boundary

This work is isolated on `feature/app-auth-database-api-v1`. It does not modify `main`, production DNS, Cloudflare production settings, existing user data, payment credentials, or deployment configuration.

The current shared account page uses Supabase Auth email/password sign-in, sign-up, email confirmation, password recovery and password update. Supabase persists sessions in the browser. The same Supabase user identity can sign in to each KavisMart application, but browser sessions are origin-scoped; do not describe this as cross-subdomain single sign-on.

## API endpoint

`GET /api/me` is implemented in `functions/api/me.js`.

- Requires a Supabase access token in the Bearer authorization header.
- Verifies the token through Supabase Auth `/auth/v1/user`.
- Uses only `SUPABASE_PUBLISHABLE_KEY` (or the legacy public `SUPABASE_ANON_KEY`).
- Returns a minimal identity object; it never returns app metadata, user metadata, tokens, or secrets.
- Rejects unknown browser origins, non-GET methods, missing tokens and invalid sessions.
- Sends `Cache-Control: no-store, private`.
- Does not use the service-role key and does not bypass RLS.

## Environment variables

Cloudflare Pages Functions runtime variables:

| Name | Exposure | Purpose |
|---|---|---|
| `SUPABASE_URL` | Runtime configuration | Supabase project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Public/publishable | Supabase client key used to verify sessions |
| `SUPABASE_ANON_KEY` | Public/legacy fallback | Use only if the project still uses the legacy anon key |

Never place `SUPABASE_SERVICE_ROLE_KEY`, Stripe secrets, Razorpay secrets or webhook signing secrets in browser variables, HTML, repository files, logs, or test fixtures.

## Automated endpoint tests

Run the isolated mocked tests:

```sh
node scripts/test-app-auth-database-api.mjs
```

The tests verify missing/invalid bearer rejection, successful minimal identity response, use of the publishable key, origin restrictions, no-store caching and fail-closed configuration. They do not contact Supabase or use real credentials.

## Preview-only integration test plan

Run only against a separately identified non-production Supabase project and disposable test accounts.

1. Configure Auth Site URL and redirect allowlist for the preview origin and account recovery URL.
2. Create two disposable, email-confirmed test users (A and B).
3. Sign in both users through the preview account page.
4. Call `GET /api/me` with each user's access token; confirm the returned user IDs match.
5. With user A, create one uniquely named row in `public.projects` with `user_id = auth.uid()`.
6. Query the same row as user B; it must not be visible.
7. Attempt an insert as user A with user B's UUID; it must be rejected by RLS.
8. Confirm user A can read/update/delete only their own test row; clean up the test row.
9. Verify password recovery and email confirmation redirect to the preview origin.
10. Record test output without access tokens, passwords, email links or secret values.

Do not run destructive tests against production or real customer accounts.

## Existing database observations to resolve in preview

- All 23 inspected public tables had RLS enabled.
- Duplicate profile/project owner policies were reported by the Supabase performance advisor. The existing migration `202612010001_consolidate_duplicate_owner_policies.sql` removes only duplicate policies after verifying matching predicates and tightens grants for Automation subscription writes. It has not been recorded as applied in the inspected project's migration history.
- `km_product_files` and `km_stripe_events` are RLS-enabled and currently have no policies; the inspected grants showed service-role-only access. Preserve this boundary unless a documented client use case requires otherwise.
- `consume_credits` is a SECURITY DEFINER function. Its current implementation derives the caller from `auth.uid()`, rejects unauthenticated calls and atomically deducts only the caller's balance. Keep its execution limited to the intended authenticated/service roles; do not remove authenticated execution without testing all AI credit flows.
- The separate Supabase project named `Deployment` has 8 inspected public tables with RLS enabled. Its security advisor reports `handle_new_user()` and `rls_auto_enable()` as executable by `anon` and `authenticated`. The `handle_new_user()` function is attached to the `auth.users` insert trigger; the trigger itself must remain functional. Migration `202612110001_harden_preview_auth_functions.sql` narrows execution grants and sets a safer `search_path` for the profile trigger. It is prepared on this branch but has not been applied.
- Enable Supabase leaked-password protection after confirming the project's Auth settings and plan support it.

## Release gates

- [ ] Preview project identity and non-production status confirmed.
- [ ] Preview Auth settings and redirect allowlist verified.
- [ ] Mocked endpoint tests pass.
- [ ] Two-user RLS isolation tests pass.
- [ ] Existing Studio and Marketplace flows regression-tested.
- [ ] Database migration reviewed and applied to preview only, then re-tested.
- [ ] Stripe/Razorpay test-mode webhook verification completed separately.
- [ ] Pull request reviewed and explicitly approved.
- [ ] Production merge/deployment requires separate approval.
