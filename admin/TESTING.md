# Admin access pre-deployment verification

Target: existing Supabase project (confirm project ID before applying SQL).
No migration has been executed by this repository change.

1. Review `supabase/migrations/20261121_km_admin_auth.sql` against the existing schema.
2. Confirm project reference, and check for existing `km_admin_members` / `km_is_admin` to avoid overwriting other systems.
3. Apply the reviewed SQL through the authorized database migration workflow.
4. Identify the intended administrator from `auth.users` by verified user ID. Bootstrap only that ID using privileged SQL. Do not add admin rights through the browser.
5. Configure `admin/config.js` with the existing project URL and public/publishable key only. Never put a service-role or secret key in the frontend.
6. Serve the admin page on a nonproduction preview URL.

Test cases (NOT EXECUTED):
- Anonymous visitor: cannot open dashboard; RPC not executable as anon.
- Authenticated non-admin: RPC returns false; dashboard denied.
- Authenticated authorized admin: RPC returns true; dashboard shown.
- Forged user metadata / localStorage role: access still denied.
- Authenticated user attempts insert/update/delete in km_admin_members: denied.
- Sign out: dashboard hidden.
- Mobile viewport and keyboard navigation: inspect manually.
- Existing Creator Studio login and cross-user isolation: regression test.
- Confirm no production migration or deployment occurred before approval.

IMPORTANT: Browser dashboard gating is not authorization for future admin APIs.
Every privileged server operation must independently validate admin status and
use a trusted server-side boundary. Never expose service-role credentials.
