# KavisMart Studio CSP remediation plan

## Current audit gate
The Playwright CSP test requires a policy and rejects `unsafe-inline` and `unsafe-eval`. This is a deliberate gate; it is not proof the existing production site has a CSP.

## Recommended rollout
1. Inventory all inline scripts, event handlers, inline styles, external origins, and dynamic code.
2. Refactor inline JavaScript into external modules; replace inline event handlers with listeners.
3. Move inline styling toward CSS classes. If unavoidable, assess style-src separately.
4. Test first with `Content-Security-Policy-Report-Only` at the Cloudflare edge and review browser reports.
5. Start from a restrictive policy and tailor only required origins:
   - default-src 'self'
   - base-uri 'self'
   - object-src 'none'
   - frame-ancestors 'none'
   - form-action 'self'
   - script-src 'self'
   - connect-src 'self' plus explicitly required Supabase/AI API origins
   - img-src 'self' data: blob: plus explicitly required image origins
   - style-src 'self' plus carefully evaluated inline style requirements
6. Validate the actual deployed headers in browser DevTools and test auth, cloud saving, imports, exports, PWA/service worker and integrations.
7. Remove report-only mode and enforce the policy only after the compatibility and security review.

## Cloudflare deployment
Configure the response header at the Cloudflare edge (e.g. a response-header transform rule or Worker) for the Studio path. Avoid adding a policy blindly: the current single-file app has inline code and may break under a strict policy. Use report-only first, and do not copy a production policy until its required origins and script sources have been verified.

## PR gate
Use repository branch protection/rulesets to require the `Studio Security Audit V2 Gate` status before merge. Workflow files alone do not automatically enforce required checks.
