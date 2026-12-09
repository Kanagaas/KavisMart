# KavisMart Cloudflare Pages Preview Repair

## Scope

This is a preview-only deployment guide for the existing repository layout. It does not migrate or modify the separate `kavismart` Worker project.

The repository root contains the primary static homepage and the Pages Functions directory at `functions/`. The root website must remain independent from the `apps/studio`, `apps/market`, and other app deployments.

## Correct Pages project configuration for the repository root

In Cloudflare Dashboard → Workers & Pages → the dedicated Pages project used for the root-site preview → Settings → Builds & deployments:

- Project type: **Cloudflare Pages** (not Workers Builds).
- Connected repository: `Kanagaas/KavisMart`.
- Root directory: repository root (leave blank / `/`).
- Framework preset: **None**.
- Build command: **leave blank** (there is no root build step).
- Build output directory: `.` (repository root, because the root `index.html` and its static assets are the website).
- Production branch: keep the currently configured production branch; do not change it as part of this repair.
- Preview deployments: enable for the dedicated repair branch only if branch controls are available.

Pages Functions are discovered from the repository-root `functions/` directory. Do not run `npx wrangler deploy` for this Pages project.

## Why the previous build failed

The failed build ran:

```bash
npx wrangler deploy
```

Wrangler detected both a repository-root `functions/` directory and static files at the root. That is a Pages Functions layout, not a standalone Worker entry-point deployment. The Worker deploy command cannot safely publish this layout as-is and would leave the Pages Functions undeployed.

For the root website, use the Pages Git integration and Pages build configuration above. Do not try to convert the repository into a Worker as part of this repair.

## Preview-only validation

Use the Cloudflare-generated `*.pages.dev` preview URL. Do not attach or change any custom domain.

Validate:

1. Homepage returns HTTP 200 and renders on mobile.
2. CSS, JavaScript, images, and fonts load without 404s.
3. Existing root navigation and links work.
4. Expected Pages Function routes are present and return their intended responses.
5. No server-only keys appear in browser source, network responses, or logs.
6. Browser console has no new uncaught errors.
7. Existing Store, Studio, Marketplace, and BusinessOS URLs remain unchanged.

## Production protection

- Do not change the existing `kavismart` Worker project as part of this Pages repair.
- Do not change production branch settings, custom domains, DNS, Worker routes, R2 bindings, secrets, or environment variables.
- Do not merge this repair branch into `main`.
- Do not apply Supabase migrations or enable payment routes.
- Do not trigger a production deployment.
- Stop if the Cloudflare project is a Worker project rather than a Pages project; create/use a separate Pages preview project instead.

## Important distinction

A successful `kavismart-preview.pages.dev` page load proves that a Pages preview is serving the homepage. It does not prove that the separate `kavismart.kanagaa50.workers.dev` Worker deployment succeeded. Keep the two project types and their release processes separate.
