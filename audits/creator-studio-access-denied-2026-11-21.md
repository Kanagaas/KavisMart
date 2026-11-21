# Creator Studio access-denied diagnostic — 2026-11-21

## Verified (read-only)
- Canonical GitHub source: `Kanagaas/KavisMart/studio.html`, with `account.html` and `supabase-config.js`.
- Cloudflare zone `kavismart.com` is active.
- `studio.kavismart.com` Worker custom domain is enabled and targets `kavismart-studio` production.
- Zone Worker route list is empty (custom domains are used instead).
- `kavismart-studio` version 35, version ID `a61f6937-b175-4eca-a02a-7aa4306a42f9`, is deployed.
- Version 35 has static assets with `serve_directly: true` and `base_path: /`.
- Cloudflare Access applications seen: one for a different named Worker and one covering preview URLs. No evidence that either applies to the Studio production custom domain.
- Source `studio.html` has Supabase session initialization for cloud features, but no literal `Access denied` string.
- Requests to the custom domain could not be resolved from available test environments. This is not proof of an end-user DNS failure.

## Unverified
- Actual response status, headers and body from `https://studio.kavismart.com/`.
- Whether version 35's asset bundle includes `studio.html`, `account.html` and `supabase-config.js`.
- Whether the deployed Worker has a root-path rewrite, and whether a custom handler denies access.
- Whether a WAF rule or another edge security product blocks this specific client.
- Whether the user's displayed denial is from an old cached app, the Worker, or a login flow.

## Safe diagnostic sequence
1. In Cloudflare Workers & Pages > `kavismart-studio` > Deployments, inspect version 35's assets and routing; do not redeploy or roll back.
2. From an independent browser/network, inspect `/`, `/studio.html`, `/account.html` and `/supabase-config.js` for HTTP status, redirect chain, `content-type`, `cf-ray` and a redacted first line of response. Never record auth cookies or tokens.
3. If only `/` fails and `/studio.html` works, prepare a root-path rewrite in a preview; leave account authentication intact.
4. If both HTML routes fail, inspect static-asset upload/build output and any Worker handler before changing code.
5. If Cloudflare returns a security block, use Security Events with Ray ID to find the exact rule. Do not disable WAF/Access globally.
6. If the HTML loads but cloud operations fail, check Supabase Auth redirect URLs and RLS in read-only mode; never weaken RLS to diagnose.
7. Run smoke tests on a preview URL, including Android navigation and two-user isolation, before requesting production approval.

## Safety
No production DNS, Worker, Cloudflare Access/WAF policy, Supabase configuration, or payment settings should be changed during this diagnostic.
