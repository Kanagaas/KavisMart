# KavisMart repair findings 1–7 — verification and safe rollout

Branch: `repair/audit-findings-1-7-20261124`  
Target: `main`  
Scope: repository changes and operator verification only. No production deployment, SQL mutation, DNS edit, credential rotation, billing change or live data write is included.

## 1. Database access controls (RLS) — operator verification required
Run `supabase/diagnostics/production-readonly-audit.sql` in the Supabase SQL Editor against the correct project. It contains SELECT-only catalog and count queries. Confirm:
- RLS is enabled (and force-RLS where appropriate) on every table containing user data.
- Authenticated SELECT/INSERT/UPDATE/DELETE policies constrain records to the signed-in owner (normally `auth.uid() = user_id`).
- Anonymous users have no unintended access to private workspace data.
- Grants and policies agree; a publishable key is public and is not a substitute for RLS.
Do not apply guessed policy SQL. If schema differs, inspect and prepare a project-specific migration after a verified backup.

## 2. Cloud schema and policy compatibility — operator verification required
Compare actual `public.projects` columns, types, constraints and indexes with Studio's use of `id,user_id,title,app_key,content,updated_at`. Confirm the owner column type matches `auth.uid()`, and determine whether a unique constraint exists for the intended workspace key. Check duplicate counts before considering cleanup. No migration is included or run.

## 3. Authentication redirect allowlist — operator action required
In Supabase Dashboard → Authentication → URL Configuration, verify the Site URL and add exact redirect URLs:
- `https://kavismart.com/account.html`
- `https://studio.kavismart.com/account.html`
- `https://market.kavismart.com/account.html`
- Any exact Cloudflare Pages preview URLs used for QA (remove temporary entries after testing).
The app confirmation flow currently redirects to the current host's `/account.html`. Test sign-up confirmation, sign-in, sign-out and refresh persistence on both subdomains. Supabase sessions stored per hostname are not automatically shared across subdomains.

## 4. Backup and restore — operator action required
Before schema or data work, create a Supabase-managed backup or database export appropriate to the plan. Keep it private and encrypted. Separately export a Studio workspace backup from the app. Verify the backup is non-empty, note its timestamp/project reference, and perform a restore rehearsal in a separate test project. Do not restore over production as a test.

## 5. Cloud-save reliability — runtime tests required
On a staging/preview deployment and a test account only:
1. Create one local draft; export a local JSON backup.
2. Sign in and save; verify exactly one row exists for the expected owner and app key.
3. Edit and save again; verify the same row updates rather than creating a duplicate.
4. Refresh and sign out/in; verify data reloads.
5. Test a second test account; confirm it cannot read the first account's workspace.
6. Disconnect network, edit locally, reconnect and save; verify local backup remains available.
7. Test simultaneous sessions and duplicate rows before enabling multi-device editing.
Do not use valuable production workspace data for these tests. Current code's merge behavior is not a conflict-resolution protocol; concurrent edits need explicit product decisions.

## 6. Account and app navigation
Each Cloudflare Pages project must use its own output directory:
- Studio: `apps/studio` → `https://studio.kavismart.com/`
- Marketplace: `apps/market` → `https://market.kavismart.com/`
The Studio account page links to its own root and the Marketplace host; Marketplace account/navigation links to its own root and Studio host. Confirm `/`, `/account.html`, `/manifest.webmanifest` and `/sw.js` on each preview before production deployment. Root Coming Soon site is intentionally untouched.

## 7. CI smoke checks
The included regression script checks required files, account route targets, service-worker/manifest presence and Supabase config parity. It is a static source check, not a browser, database, authentication or security certification. Review the GitHub Actions result on this PR before merge.

## Rollback
This work is isolated to this branch and draft PR. To abandon it, close the PR without merging. If later merged, revert the merge commit through GitHub and redeploy the previous known-good Pages build. Do not delete Pages projects or change DNS as part of rollback.

## Explicitly not completed by this PR
- No Supabase SQL has been run or altered.
- No RLS policy has been changed or certified.
- No Supabase redirect allowlist has been edited.
- No database backup has been created or restored.
- No live signup/login/cloud-save test has been performed.
- No Cloudflare Pages production deployment or DNS modification has occurred.
