# KavisMart Codespaces Prompt Library

## Read-only audit
Inspect the current project only. Do not edit, deploy, or run database migrations. Audit structure, UX, accessibility, JavaScript, authentication, data access, RLS assumptions, integration configuration, tests, deployment and recovery. Report findings with file paths, evidence, severity and remediation suggestions. Never expose secrets.

## Prioritized fix plan
Turn the audit into a prioritized plan. Separate safe local code changes from changes requiring approval, credentials, database operations or deployment. Include rollback and test steps.

## Implement approved code-only fixes
Implement only explicitly approved, reversible code changes. Preserve existing features. Do not modify production, secrets, Supabase schema, payment settings or deploy. Run available tests and report exact evidence.

## Supabase review
Review client-side Supabase usage and schema/migration files without connecting to or modifying live data. Flag RLS, privilege, authentication, storage and secret risks. Do not propose placing service-role keys in browser code.

## Release review
Check diff, test results, risks, rollback plan and deployment prerequisites. Do not merge or deploy.
