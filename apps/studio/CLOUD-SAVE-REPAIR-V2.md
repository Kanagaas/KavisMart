# KavisMart Studio Cloud Save Repair V2

This repair is isolated on `studio-cloud-save-repair-v2`, branched from `website-upgrade-v2`. It is not deployed and does not alter production.

## Changes
- Verifies an UPDATE returned an affected row using `select(...).maybeSingle()`.
- On a stale workspace ID, clears the ID and schedules a retry rather than reporting success.
- Looks for an existing owner/app-key workspace before inserting, reducing duplicate workspace creation.
- Keeps the owner and app-key filters on the update.
- Preserves the pre-save local backup and failure notification.
- Adds a save-in-progress guard to avoid concurrent save requests.

## Manual runtime verification (required)
1. Sign in to Studio using a test account.
2. Save a uniquely named test product.
3. Confirm the Studio status says saved.
4. Run this read-only SQL:
   ```sql
   SELECT id,user_id,title,app_key,updated_at,content
   FROM public.projects
   WHERE app_key='creator-studio-workspace'
   ORDER BY updated_at DESC
   LIMIT 5;
   ```
5. Refresh Studio and confirm the product remains.
6. Edit the test product and save again; verify `updated_at` changes.
7. Sign in as a second test user and confirm the first account's workspace is not returned.
8. Review browser console/network for errors.

## Limitations
- Static/source checks cannot prove live authentication, RLS enforcement, persistence, or refresh behavior.
- This patch does not merge or deploy.
- No project records are deleted by the patch.
