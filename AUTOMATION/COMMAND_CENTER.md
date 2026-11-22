# KavisMart Automation Command Center

Reusable commands and safe workflows for maintaining the KavisMart site and applications.

## Safe operating procedure
1. Inspect the repository, deployment configuration, and current branch first.
2. Work on a feature branch; do not edit production/main directly.
3. Preserve working features, user data, authentication, and payment integrations.
4. Avoid exposing private credentials. Browser configuration must contain only browser-safe public settings.
5. Audit HTML, JavaScript, CSS, configuration, accessibility, responsiveness, and links.
6. Run the static smoke check: `node scripts/kavismart-smoke-check.js`.
7. Verify changes in a preview deployment before merging.
8. Document changes, checks, limitations, and recovery steps.

## Commands
- `/site.audit` — inspect website source and functionality.
- `/app.audit` — inspect an app and its integration boundaries.
- `/backend.audit` — review backend configuration, auth and access policies.
- `/security.audit` — inspect security risks and exposed configuration.
- `/deploy.preview` — prepare and validate a preview deployment.
- `/maintenance` — perform a controlled maintenance review.

## GitHub workflow
Create a branch, commit small changes, run checks, open a pull request, review preview deployment, then merge only after approval.
