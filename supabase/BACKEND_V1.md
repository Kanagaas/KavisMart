# KavisMart Backend V1

This folder contains the consolidated database migration and backend guidance.

## Migration
Run `supabase/migrations/202611210001_backend_v1.sql` in Supabase SQL Editor (or migration tooling). It is idempotent for the named tables/policies/functions, but review it before execution.

## Security boundaries
- RLS enabled on all listed user data tables.
- Authenticated users can read their own profile, projects, credit balance, subscription rows, and credit ledger.
- Project CRUD is scoped to `auth.uid()`.
- Credit ledger and subscription tables have no client write policies.
- `consume_credits` atomically deducts credits and records usage in one transaction.
- Credit grants, subscription/payment verification, admin operations, and AI provider keys must be handled by trusted server-side code only.

## Important
This migration does not deploy an Edge Function, configure Storage buckets, connect Stripe/Razorpay, or verify live RLS behavior. Test with separate accounts before production.
