# KavisMart Full-Stack Upgrade V2 — implementation report

## Branch and scope
- Repository: Kanagaas/KavisMart
- Base: main (audit PR #51 is already merged)
- Upgrade branch: upgrade/full-stack-v2-20261210
- Production homepage and deployed environments are not intentionally modified.
- No Supabase migration is applied by this change; the migration is a reviewed candidate only.
- Payment credentials are not read, changed, or activated.

## Implemented in this branch
1. Added the deployable Supabase CLI entrypoint at `supabase/functions/ai-generate/index.ts`; the root `index.ts` remains a source mirror for compatibility.\n2. AI generation now reserves credits atomically through the existing user-scoped `consume_credits` RPC before calling the model.
2. Provider failures and empty responses request a refund through a new user-scoped, idempotent `refund_credits` RPC.
3. Added a partial unique index so a single AI usage reference can be refunded only once.
4. Added a signed-in customer Credits & Billing page that reads the user's own balance, subscription and credit ledger through existing RLS policies.
5. Added a link to the Credits & Billing page from the Studio account page.
6. Razorpay subscription creation now explicitly refuses non-test API keys. The existing Stripe subscription checkout already requires a test-mode key.
7. Added read-only SQL regression assertions for refund function ACL, search_path and idempotency.

## Existing integrations retained
- Stripe one-time checkout and signed webhook processing remain in place.
- Stripe subscription checkout remains test-key-only.
- Razorpay subscription and webhook endpoints remain server-side; Razorpay creation is now test-key-only.
- Existing Supabase auth, user credits, subscriptions and credit transaction tables are reused.

## Required before release
- Create a separate Supabase preview branch (estimated compute cost USD $0.01344/hour; owner approval required), then apply `supabase/migrations/202612100001_ai_credit_refunds.sql` only on that branch. Do not apply to production.
- Run `supabase/tests/ai_credit_refund_regression.sql` and exercise success, insufficient balance, provider error and duplicate-refund cases with test users.
- Deploy `ai-generate` to the Supabase preview branch with JWT verification enabled, then verify Edge Function secrets and secrets `OPENAI_API_KEY`, `OPENAI_MODEL`, `AI_CREDIT_COST`, `APP_ORIGIN`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY` without exposing values.
- Verify Razorpay test credentials and test webhook signature handling.
- Confirm the deployed Studio root serves `/credits.html` and `/supabase-config.js` as expected.
- Resolve existing Cloudflare Worker preview build failures and inspect the live Access/DNS/Pages configuration.
- Test on preview with test accounts and payment providers only.

## Not changed
- Root homepage design/content, production DNS, Cloudflare Access policies, production Worker/Pages deployments, secrets, live database schema/data, and existing customer records.
- No PR merge or production deployment.
