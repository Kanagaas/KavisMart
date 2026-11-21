# KavisMart Supabase Security & Auth Release Guide

## Important schema pre-check
This migration expects public.projects columns: id (UUID), user_id (UUID referencing auth.users), title, app_key, content (JSON/JSONB), updated_at. Inspect the live schema first. Do not run if it differs; adjust migration to the real schema.

## Apply the migration
1. Supabase Dashboard → SQL Editor.
2. Back up/export the database first.
3. Inspect the projects table and confirm column types.
4. Paste and run `supabase/migrations/20261121_projects_rls_hardening.sql`.
5. Review the policy list and confirm RLS is enabled.
6. Test with two separate authenticated users (see below).

## Two-user isolation test
- User A signs in and creates a project.
- User B signs in and tries to list, update and delete User A's project. All should return zero rows / fail safely.
- User B creates a project; User A cannot access it.
- Test signed-out access: no projects should be accessible.
- Test owner reassignment attempt: UPDATE user_id to another account should be rejected by policy.

## Key rules
- Browser config may contain only the URL and publishable/anon key.
- Never put service_role or secret API keys into HTML, JS, GitHub or browser storage.
- RLS is the access boundary, not the frontend hiding controls.
- Keep policies narrow; don't create broad USING(true) policies.
- Do not store passwords in projects or localStorage.
- Add rate limits and CAPTCHA protection for signup if abuse becomes a concern.

## Supabase Auth URL setup
Authentication → URL Configuration:
- Site URL: choose the canonical auth landing page (e.g. https://kavismart.com/account.html).
- Add allowed redirect URLs for root and both app subdomains, including account pages and password-reset destinations.
- Test confirmation and recovery links in mobile browser.
- Sessions in browser storage are origin-specific. Sharing a session across subdomains is not automatic; test each deployment.

## Release checklist
- [ ] Schema pre-check and backup completed
- [ ] Migration reviewed/applied
- [ ] RLS enabled and forced
- [ ] Four owner-only policies verified
- [ ] Two-account isolation test passed
- [ ] Signed-out test passed
- [ ] Signup, email confirmation, login and logout tested
- [ ] Password recovery tested
- [ ] Redirect URL allowlist reviewed
- [ ] Console/network errors reviewed
- [ ] Cloud-save/load tested and restore verified
