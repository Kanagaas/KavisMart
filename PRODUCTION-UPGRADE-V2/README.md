# KavisMart Production Upgrade V2 — Audit Branch

This branch is a non-destructive diagnostics package. It does not change application code, production database data, DNS, payment settings, or deployment configuration.

## Run order
1. Review this package and the branch diff.
2. Run the read-only SQL diagnostic in Supabase SQL Editor.
3. Save/export a database backup using your Supabase dashboard before any future schema changes.
4. Run the local static audit script: `node PRODUCTION-UPGRADE-V2/static-audit.js`.
5. Record results in the evidence template.
6. Only after evidence review, plan targeted changes.

## Files
- `diagnostics.sql`: read-only schema, RLS, policies, grants and function metadata diagnostics.
- `static-audit.js`: source-level static checks; no credentials or network access.
- `evidence-template.md`: record test evidence.
- `rollback.md`: branch and rollback guidance.

## Limits
Diagnostics do not prove runtime security. Two-account isolation, auth, browser, payment, restore and deployment tests must be conducted in controlled environments.
