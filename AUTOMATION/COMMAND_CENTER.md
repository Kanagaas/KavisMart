# KavisMart Site & App Automation Command Center

Brand: KavisMart — Build. Automate. Launch.

Use the commands below as task briefs for an AI developer or team. Commands request real implementation, tests, documentation and deployment preparation; they do not imply deployment has occurred.

## Master
`/site & app`: inspect → plan → design → build → automate → secure → test → fix → package → deploy. Preserve current homepage and working routes. Report blockers and verification honestly.

## Commands
- `/site.build`: build responsive website, landing page or marketing site.
- `/app.build`: build functional app modules, workflows and UI.
- `/site.upgrade`: upgrade existing site without breaking routes.
- `/app.upgrade`: upgrade existing app and integrations.
- `/site.debug`: diagnose site, routing, deployment and UI issues.
- `/app.debug`: diagnose app, JavaScript, API and backend issues.
- `/app.auth`: auth, signup, login, recovery, redirects.
- `/app.database`: schema, migrations, indexes and RLS.
- `/app.api`: API integration and endpoints.
- `/app.ai`: secure AI integration through server-side APIs.
- `/app.credit-system`: metering and usage accounting.
- `/app.payment`: payment integration and billing workflows.
- `/app.admin`: admin dashboard and role protections.
- `/app.secure`: security review and fixes.
- `/app.test`: run available automated tests and report.
- `/site.seo`: metadata, sitemap, robots, structured data.
- `/app.pwa`: manifest, installability, offline strategy.
- `/app.github`: repository automation and CI.
- `/app.cloudflare`: Cloudflare Pages deployment prep.
- `/app.release`: release packaging, changelog, checks.
- `/app.maintenance`: backup, monitoring and maintenance.
- `/app.audit`: comprehensive code, security, deployment and product audit.
- `/app.monetize`: pricing, free/pro tiers, subscriptions and credits.

## Project guardrails
- Preserve root homepage and existing project files.
- Keep Studio and Marketplace independent Cloudflare Pages output directories.
- Never commit credentials or service-role keys.
- Treat browser publishable keys as public and enforce RLS.
- Test preview URLs before custom-domain or DNS changes.
- Never claim deployment or integration success without evidence.

## Deployment targets
- Root site: existing root directory.
- Studio: `apps/studio`.
- Marketplace: `apps/market`.

See `SUBDOMAIN-DEPLOYMENT.md` for Cloudflare setup.
