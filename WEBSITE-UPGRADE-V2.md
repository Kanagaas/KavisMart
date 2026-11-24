# KavisMart Website Upgrade V2

Branch: `website-upgrade-v2`
Baseline: main, inspected 2026-11-24
Target: https://kavismart.com

## Safety
- This branch is isolated; do not merge to main or deploy until reviewed.
- Do not change live DNS, Supabase schema/data, secrets, payment settings, or production deployment settings as part of this UI upgrade.
- Preserve existing routes, Studio/Marketplace/account features and PWA behavior.

## Baseline inspection
- Root homepage: index.html
- Studio: studio.html and apps/studio/index.html
- Marketplace: marketplace.html and apps/market/index.html
- Shared account pages and browser-safe Supabase config
- PWA manifest and service worker
- Existing security headers and smoke-check script

## Findings to verify
1. Validate links/routes across root and subdomain deployments; avoid cross-host relative-path errors.
2. Run browser-level mobile navigation tests and keyboard/accessibility checks.
3. Review Supabase RLS policies, project schema, authentication redirect allowlist, email confirmation and cloud-save behavior in Supabase dashboard; do not assume these are safe based on client code.
4. Test PWA cache upgrade, offline fallback and stale-cache behavior.
5. Pin and review CDN dependencies.
6. Review HTML injection and user-generated-content rendering in Studio.
7. Verify checkout only after provider webhook/entitlement checks; live payments are not part of this branch's initial change.
8. Check performance: image/media loading, script size, font loading, page rendering and mobile network behavior.

## Upgrade sequence
- [ ] Preserve baseline and recovery plan
- [ ] Design-system and homepage refinement
- [ ] Mobile navigation and accessibility
- [ ] Performance optimizations
- [ ] Security review (client code plus dashboard verification)
- [ ] Route and feature regression tests
- [ ] PWA/cache testing
- [ ] Deployment preview validation
- [ ] Owner approval to merge/deploy

## Acceptance criteria
- No existing feature or route intentionally removed.
- No private secrets committed.
- Smoke checks and browser checks pass.
- Supabase policies and auth configuration verified independently.
- Production rollout has rollback plan and explicit owner approval.
