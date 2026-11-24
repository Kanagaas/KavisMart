# Supabase cloud-save repair V1

## Source finding
Studio expects the `projects` columns `user_id,title,app_key,content,updated_at`. The Backend V1 migration defines `name` rather than `title` and does not include `app_key`, so cloud-save code can fail against that schema.

## Proposed additive migration
`202611240001_cloud_save_compatibility_repair.sql` adds title/app_key, copies legacy `name` into title when present, supplies defaults, enforces not-null, adds an index and reapplies owner-only RLS policies. It is intentionally not run against the live database.

## Before applying
1. Export/backup the live database.
2. In SQL editor, inspect `public.projects` columns and all current policies.
3. Review this migration against that schema. If the projects table is absent or its content/user_id types differ, STOP and adapt.
4. Apply in a maintenance window.
5. Verify policy definitions and test with two separate accounts plus signed-out access.

## Acceptance tests
- Account A creates, loads, edits, and deletes its own test workspace.
- Account B cannot read/update/delete A's workspace.
- A cannot change owner `user_id` to B.
- Signed-out users cannot read or write projects.
- Reload and a second browser/device show persisted workspace.
- Cloud failure keeps local data and clearly reports failure.
- No browser bundle or storage contains service-role/secret keys.

## Current status
Source-only change on `website-upgrade-v2`. No live SQL execution, database changes, merge, or deployment performed.
