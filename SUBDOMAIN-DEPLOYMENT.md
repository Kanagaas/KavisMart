# KavisMart Subdomain Architecture

This repository now contains subdomain-ready deployment directories. Each directory can be deployed as a separate Cloudflare Pages project from the same GitHub repository, using the directory as the build output directory.

## Projects
- **Studio**: output directory `apps/studio` → `studio.kavismart.com`
- **Marketplace**: output directory `apps/market` → `market.kavismart.com`

Each deployment directory includes the app page, shared account page, and public Supabase browser config. The apps use the same Supabase project. The public publishable key is safe for browser use only when database RLS policies are correctly enforced. Never add service-role keys.

## Cloudflare Pages setup (repeat per project)
1. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git.
2. Select this repository and production branch `main`.
3. Framework preset: None; build command: blank.
4. Set output directory to the project's directory (e.g. `apps/studio`).
5. Deploy. In the Pages project → Custom domains → add the respective hostname.
6. Repeat with the other directory and hostname.

## Auth and Supabase
Use the existing Supabase project. In Authentication → URL Configuration, set the primary Site URL to your chosen canonical auth landing URL (recommended `https://kavismart.com/account.html`) and add redirect URLs for the app hostnames and their account pages. Configure email confirmation links to land on the account page. Supabase sessions across subdomains are not guaranteed to share automatically; the apps currently use their own host origin and the same project. For seamless cross-subdomain session sharing, explicitly configure cookie/session domain behavior and test it; don't assume localStorage sessions transfer between hostnames.

## Deployment caveat
These directories are independent copies of the current HTML pages and config. Keep root pages as the existing primary site. When updating app features, update the root app and its deploy copy or adopt a build/script pipeline to synchronize them.

## Verification
- Visit the Pages project preview URL before adding a custom domain.
- Check browser console for errors.
- Sign in and confirm cloud workspace saves in Supabase.
- Verify redirects and confirmation emails.
- Test mobile layout and refresh/offline behavior.


## Troubleshooting: Coming Soon page appears on a subdomain

If `studio.kavismart.com` or `market.kavismart.com` shows the root Coming Soon page, check the Cloudflare Pages project configuration. The root homepage is intentionally preserved and must not be used as the output for these app deployments.

### Studio deployment
- Cloudflare Dashboard → Workers & Pages → select/create the Studio Pages project.
- Settings → Builds & deployments → Build configuration.
- Production branch: `main`.
- Framework preset: None.
- Build command: leave empty.
- Build output directory: `apps/studio`.
- Save and trigger a new deployment.
- Preview the deployment URL before adding or changing the custom domain.
- Custom domain should be `studio.kavismart.com` on the Studio Pages project.

### Marketplace deployment
Repeat the same settings in the Marketplace Pages project, but set build output directory to `apps/market` and custom domain to `market.kavismart.com`.

### Safety checks
- Do not delete or modify the root Coming Soon deployment.
- Do not change DNS records until the Pages project and preview URL are confirmed.
- Do not attach the same hostname to multiple active projects.
- Confirm the Pages deployment preview loads the correct app before custom-domain testing.
- After DNS/domain attachment, test `/`, `/account.html`, and app navigation on Android.

### Expected page routes
- Studio root: `https://studio.kavismart.com/`
- Studio account: `https://studio.kavismart.com/account.html`
- Marketplace root: `https://market.kavismart.com/`
- Marketplace account: `https://market.kavismart.com/account.html`
- Marketplace Studio link: `https://studio.kavismart.com/`
