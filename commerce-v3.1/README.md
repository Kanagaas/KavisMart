# KavisMart Unified Commerce V3.1

Isolated integration branch. Existing production homepage, Studio and Marketplace are not replaced.

## Install
1. Copy `supabase-config.js.example` to `supabase-config.js` in this directory and enter the Supabase URL and publishable key. Never use secret/service-role keys in browser code.
2. Apply `supabase/migrations/20261122_commerce_v31.sql` in a staging project first.
3. Deploy this directory as a separate Cloudflare Pages project: root `commerce-v3.1`, build blank, output `/`.
4. Configure Supabase Auth redirect URLs for the staging domain.
5. Sign in, test catalog creation and RLS.

This isolated V3.1 integration is a starter. Payment checkout, verified webhooks, secure delivery, affiliate payout approval and admin roles are not implemented. Keep checkout inactive until server-side provider processing and idempotent fulfillment exist.
