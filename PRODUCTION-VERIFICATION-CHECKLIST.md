# KavisMart Production Verification Checklist

## Repository and CI
- [ ] Open GitHub Actions and verify Smoke Checks run succeeds.
- [ ] Review branch diff before merge.
- [ ] Confirm root homepage remains intact.

## Cloudflare Pages
- [ ] Root project output directory configured correctly.
- [ ] Studio project output directory: `apps/studio`.
- [ ] Marketplace project output directory: `apps/market`.
- [ ] Preview each project URL before custom domain.
- [ ] Test each custom domain and routes on Android.
- [ ] Confirm no hostname is attached to multiple Pages projects.

## Supabase
- [ ] Confirm project URL and browser publishable key are correct.
- [ ] Confirm no secret/service-role key is in repository or client files.
- [ ] Confirm schema for `projects` matches Studio's payload.
- [ ] Confirm RLS is enabled.
- [ ] Test policies with two separate user accounts (cross-user reads/writes must fail).
- [ ] Test signup, email confirmation, login, logout and password recovery.
- [ ] Test redirect URLs on all subdomains.
- [ ] Test save/load and offline fallback.
- [ ] Back up data and test restoration.

## Product workflows
- [ ] Create and save an ebook outline.
- [ ] Create and save a digital-product blueprint.
- [ ] Create and save a campaign.
- [ ] Search library and delete a draft.
- [ ] Export local backup and confirm it opens.
- [ ] Refresh and confirm persistence.
- [ ] Confirm cloud save status is accurate.

## Security and privacy
- [ ] Review escaping for every user-controlled value rendered into HTML.
- [ ] Confirm sensitive content is not stored without a documented purpose.
- [ ] Add Privacy Policy, Terms and data-retention notice.
- [ ] Configure server-side AI/payment endpoints; do not expose secrets.
- [ ] Verify payment webhooks and entitlements before enabling checkout.

## Launch readiness
- [ ] Test phone, tablet and desktop layouts.
- [ ] Test keyboard navigation and accessible focus.
- [ ] Test browser console and network failures.
- [ ] Confirm contact/support routes.
- [ ] Confirm actual product catalog and pricing.
- [ ] Record release date/version and rollback plan.
