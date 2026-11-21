# KavisMart Production App Audit — Manual Checklist

## Root
- [ ] HTTPS, redirects and canonical URL
- [ ] Mobile navigation
- [ ] Contact links
- [ ] SEO metadata, sitemap and robots
- [ ] Root homepage unchanged

## Studio
- [ ] Create/edit/delete product locally
- [ ] Campaign save and export
- [ ] JSON backup export and restore
- [ ] Storage error and offline behavior
- [ ] Dynamic HTML sink review
- [ ] Cloud save/load and saved timestamp

## Marketplace
- [ ] Search and category filters
- [ ] Title/description/keyword tools
- [ ] Pricing calculator validation
- [ ] Checklist state behavior
- [ ] Links and account routes

## Authentication
- [ ] Signup, email confirmation
- [ ] Sign-in, sign-out
- [ ] Password recovery
- [ ] Session expiration
- [ ] Account switching
- [ ] Redirect allowlist
- [ ] Test all hostname origins

## Supabase
- [ ] Schema backup
- [ ] Schema matches migration
- [ ] RLS enabled/forced
- [ ] Owner-only SELECT/INSERT/UPDATE/DELETE
- [ ] Signed-out test
- [ ] User A cannot access User B data
- [ ] Key audit (no secret/service-role in browser)

## Cloudflare/PWA
- [ ] Preview deployment for root/Studio/Marketplace
- [ ] Correct output directories
- [ ] Custom domain attached to correct Pages project
- [ ] Service worker scope and cache
- [ ] Offline fallback
- [ ] Fresh deployment does not serve stale content

## Monetization
- [ ] Server-side checkout
- [ ] Verified webhooks
- [ ] Entitlement enforcement
- [ ] Credit ledger and limits
- [ ] Refund/cancellation handling
- [ ] Privacy/terms/refund/support

## Launch
- [ ] Automated tests pass
- [ ] Mobile browser tests
- [ ] Error monitoring
- [ ] Backup/restore drill
- [ ] Launch approval
