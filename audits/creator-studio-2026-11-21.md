# Creator Studio upgrade — source audit (2026-11-21)

Status: preliminary, non-production audit. No live application or database changes.

## Confirmed
- KavisMart repository is private, default branch main.
- Homepage index.html links to https://studio.kavismart.com/ and /account.html.
- Homepage is a static directory/landing page; it does not prove Studio functionality.
- Another accessible private repository Kanagaas/AppForge has a Node/Express package, Supabase client dependency, index.html and app.js.
- AppForge is **not confirmed** as the code deployed at studio.kavismart.com.

## Potential issues in AppForge (source-only, untested)
1. package.json scripts refer to src/server.js and src/validation.js, but fetch attempts returned 404. Verify paths and repository completeness before building.
2. Mobile sidebar toggling in app.js does not visibly update aria-expanded or handle Escape.
3. JSON export revokes the object URL immediately after clicking the download link. Test Android downloads and delay revocation if needed.
4. Launch checklist persists in localStorage rather than account-specific cloud storage.
5. Auth state changes call loadProjects without concurrency protection; check stale responses on account switches.
6. Verify Supabase RLS and server authorization independently; client-side checks do not establish security.
7. Test all advertised endpoints, deployment environments, and recovery paths.

## Blockers
- Identify canonical repository and branch for studio.kavismart.com.
- Inspect actual deployment and environment configuration (redacted; do not disclose secrets).
- Locate Supabase project and review schema/RLS without altering it.
- Establish repeatable build/test commands and a staging URL.

## Safe implementation policy
- Use isolated review branches; do not merge or deploy automatically.
- Never modify DNS, payment settings, production secrets, database migrations, or user data during audit.
- Preserve existing features and add tests before code changes.
- Mark all runtime behavior unverified until tested.

## Proposed acceptance tests
- Android menu opens/closes with Escape and correct aria-expanded.
- Two separate accounts cannot read or mutate one another's projects.
- Sign-in, sign-out, recovery, session expiry and refresh behave correctly.
- Exported files download and open on Android and desktop.
- No secrets appear in browser bundles or logs.
- Production remains unchanged until explicit review and approval.
