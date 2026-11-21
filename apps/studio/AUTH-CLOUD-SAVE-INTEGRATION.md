# Auth & cloud-save integration notes

The account pages currently use Supabase Auth. This release adds a reusable cloud-save module but does not silently rewrite the existing Studio UI or make a live deployment.

## Wire into Studio
1. Import `saveProject` and `loadProjects` from `./cloud-save-helper.js` in the Studio app (adjust path if deploying a copied directory).
2. Obtain the authenticated user with `supabase.auth.getUser()`; require a non-null user.
3. Save projects using `saveProject({supabase,user,project})`.
4. Load only the current user's records using `loadProjects({supabase,user})`.
5. Display a visible status: Saving…, Saved at timestamp, or Save failed. Keep the local copy on failure.
6. Debounce frequent edits; never claim saved until Supabase returns success.
7. On load, confirm the user ID; do not overwrite local unsaved work without prompting.
8. For recovery, preserve local workspace data and offer retry/export when cloud sync fails.

## Password recovery
Add a forgot-password UI that calls:
`supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/account.html?reset=1' })`
Add that redirect URL to Supabase Auth's allowlist. In recovery mode, handle the password update via:
`supabase.auth.updateUser({ password: newPassword })`
Confirm the recovery flow works in a mobile browser before release.

## Scope caveat
This helper is not automatically wired into the existing large Studio HTML file. Integrate and test in the preview deployment first.
