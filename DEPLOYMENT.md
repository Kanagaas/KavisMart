# KavisMart deployment guide

## Status
This is a deployment **preparation**, not a live deployment. The existing production Cloudflare Worker and DNS records are unchanged. The Studio "Access denied" incident is **not confirmed repaired**.

## Source and build
- GitHub: `Kanagaas/KavisMart`
- Current safe preparation branch: `audit/creator-studio-2026-11-21`
- Static site, no Node server and no build framework required.
- Node.js 20+; run `npm run check`.
- Build output: `dist/`.
- CI workflow validates and uploads `dist` as an artifact. It **does not deploy**.
- The build copies an explicit allowlist to prevent exposing repository, test, and audit files.

## Cloudflare Pages (recommended preview)
1. Review this branch and open a pull request; do not merge until approved.
2. Cloudflare dashboard > Workers & Pages > Create > Pages > Connect to Git.
3. Select `Kanagaas/KavisMart`, choose the audit branch for initial preview.
4. Framework preset: None. Build command: `npm run build`. Build output directory: `dist`. Root directory: repository root. Node: 22.
5. Keep the generated `*.pages.dev` hostname for testing. **Do not add `kavismart.com`, `www.kavismart.com`, `studio.kavismart.com` or `market.kavismart.com` yet.** These are currently bound to the production `kavismart-studio` Worker.
6. Check `/`, `/studio.html`, `/account.html`, `/marketplace.html`, `/supabase-config.js`, `/manifest.webmanifest` and `/sw.js`.
7. Test sign-in, sign-out, password reset, private project access and two-user isolation. Verify Supabase Auth URL allowlist before using real accounts on a preview hostname.
8. Test mobile navigation, buttons, file export and service-worker update behavior.
9. Only after review, plan a separately approved domain migration with backup, rollback and an exact DNS/Worker custom-domain change window.

**Important:** Cloudflare Pages serves `/index.html` at `/` by default. The Creator Studio remains available at `/studio.html` on the preview. Mapping the root of a separate Studio hostname to `/studio.html` requires a tested routing rule and a separately planned production change.

## Hostinger static hosting alternative
1. Run `npm run check` locally and inspect `dist/`.
2. In Hostinger File Manager, upload the **contents** of `dist/` to the chosen website's `public_html` directory (or an isolated test subdomain directory).
3. Preserve any existing `public_html` content and back it up before overwriting.
4. Hostinger does not automatically apply Cloudflare `_headers`. Translate the required security/cache headers into hosting-specific web-server configuration (for Apache, carefully reviewed `.htaccess` rules).
5. Keep Cloudflare DNS, MX, SPF, DKIM and DMARC records unchanged unless a separate cutover is approved.
6. Verify HTTPS, file paths, redirects and Supabase Auth allowed URLs on the actual test hostname.

## Security and limitations
- `supabase-config.js` contains a browser publishable key; never put `service_role`, `sb_secret_`, Stripe secret keys or private API credentials into the static build.
- Keep Supabase RLS enforced and confirm owner isolation using two accounts.
- Keep billing disabled until verified.
- Current live Worker source and deployed static-asset manifest were not retrievable from the connected API. Do not replace the Worker with the experimental router in `repairs/` without inspecting the production entrypoint and verifying its bindings.
- GitHub CI tests static build integrity only. They do **not** establish that the deployed website, auth, downloads or buttons work.

## Go/no-go
**NO-GO for production cutover** until the Studio denial is traced to an HTTP response/security event, preview smoke tests pass, and a rollback is documented.
