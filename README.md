# KavisMart
**Build. Automate. Launch.**

KavisMart digital-product creator platform repository.

## Project layout
- Root: existing website / landing page
- `apps/studio`: Creator Studio Pages deployment
- `apps/market`: Marketplace Pages deployment
- `supabase-config.js`: browser-safe Supabase configuration only
- `AUTOMATION/COMMAND_CENTER.md`: reusable site and app automation commands
- `PRODUCTION-AUDIT.md`: repository audit summary
- `PRODUCTION-VERIFICATION-CHECKLIST.md`: manual verification checklist

## CI
GitHub Actions runs static smoke checks on pushes and pull requests. This is not a live integration or browser test.

## Deploy
See `SUBDOMAIN-DEPLOYMENT.md`. Preview each output directory before attaching custom domains. Preserve the root site.
