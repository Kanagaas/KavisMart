# KavisMart Studio Phase 4 — Schema and live-test gate

## Status
Phase 3 Cloud & Recovery UI is merged into main (PR #6). Phase 2 RLS guide and migration are also merged (PR #3). This phase supplies a **read-only schema preflight** and a test plan. No live Supabase database credentials or SQL execution endpoint were available, so the live schema and RLS remain unverified.

## Read-only schema preflight
Run `supabase/diagnostics/studio-schema-preflight.sql` in Supabase SQL Editor. It reports columns/types, constraints, indexes, RLS flags, policies, grants, and duplicate workspace records. It does not change the database.

Before running any hardening migration, compare results with expected columns: `id`, `user_id`, `title`, `app_key`, `content`, `updated_at`. Confirm the id type, content type and uniqueness/constraints. Do not apply the migration if schema differs.

## Two-user test (required)
1. Export a workspace JSON backup on account A.
2. Sign in as A, create a unique test product, click **Save to cloud now**, and note the displayed saved time/status.
3. Refresh; verify the test product persists.
4. Sign out and sign in as B. B must not see A's workspace. B cannot read/update/delete A's row even by direct API calls.
5. Create and save a B workspace; sign back into A. A must not access B's row.
6. Signed-out requests must not read rows.
7. Verify account switch clears the prior account's cloud row selection and does not display stale remote content.
8. Test export, restore to a temporary test workspace, refresh and verify.
9. Test failure: disable network briefly and attempt save. UI must retain local state and report failure, not claim cloud success. Reconnect and retry.
10. Check Supabase logs and browser console for failures.

## Important limitation / conflict handling
The merged Studio sync is local-first and includes backup/export/restore. It is not a full multi-device conflict-resolution engine. Test simultaneous edits from two tabs/devices and avoid editing the same workspace concurrently until conflict resolution is added.

## Safe deployment order
1. Run read-only SQL and export/backup first.
2. Verify schema and policies, then run migration only if reviewed and compatible.
3. Preview Studio deployment before custom-domain promotion.
4. Perform tests above on preview with test accounts and non-sensitive test data.
5. Roll back to previous Cloudflare Pages deployment if regression occurs.
