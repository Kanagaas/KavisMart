# KavisMart Phase 2 — Security, RLS, Cloud Save & Authentication

This change set provides a reviewed RLS migration, verification instructions and a reusable cloud-save helper.

## Added
- `supabase/migrations/20261121_projects_rls_hardening.sql`: owner-only SELECT/INSERT/UPDATE/DELETE policies.
- `supabase/SECURITY-AND-AUTH-RELEASE-GUIDE.md`: schema preflight, backup, two-account test and auth checklist.
- `apps/studio/cloud-save-helper.js`: owner-aware save/load helper with error propagation.
- `apps/studio/AUTH-CLOUD-SAVE-INTEGRATION.md`: integration and password-recovery steps.

## Before production
- Verify schema compatibility and backup.
- Run migration in Supabase SQL Editor.
- Perform two-user isolation tests.
- Integrate the helper into Studio UI and test save/load/restore.
- Validate authentication and recovery redirects on root and subdomains.

No live Supabase database, authentication, Cloudflare deployment or user data was changed or verified by this patch.
