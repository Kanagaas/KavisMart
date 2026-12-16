# V1 QA and release gates

## Completed in this branch
- [x] Separate feature branch created from `main`.
- [x] Six marketplace channels mapped with their supported integration modes.
- [x] Product catalogue and proposed USD price points documented.
- [x] Etsy listing copy and tag sets drafted.
- [x] Payhip, Gumroad, KDP, Creative Market and AppSumo listing/readiness copy drafted.
- [x] Product source-file manifest points to the previously generated KavisMart launch bundle.
- [x] Normalized sales CSV template created.
- [x] Minimal service-role-only sales ledger migration drafted.
- [x] Payhip webhook handler drafted with signature validation and duplicate-event handling.
- [x] Production website and main branch left unchanged.

## Not completed / blocked on seller authorization or approval
- [ ] Etsy seller app registration, API key and OAuth consent.
- [ ] Payhip account sign-in and webhook registration.
- [ ] Gumroad seller connection and minimum-scope authorization.
- [ ] KDP Bookshelf sign-in and review of existing ASIN / KDP Select status.
- [ ] Creative Market seller application and original design asset portfolio.
- [ ] AppSumo partner application and SaaS launch acceptance.
- [ ] Marketplace gallery images (not generated in this branch).
- [ ] Staging Supabase project and migration application.
- [ ] Cloudflare staging secrets and webhook endpoint configuration.
- [ ] Automated integration tests against sandbox/test accounts.

## Mandatory manual review
- Verify legal seller entity, payout account, country eligibility, tax/VAT/GST, refund policy and customer support.
- Confirm ownership/licences for every product file and image.
- Confirm proposed pricing after channel fees and FX.
- Check KDP Select exclusivity before distributing any KDP Select ebook elsewhere.
- Verify no accidental public listing or active checkout.

## Release approval checklist
- [ ] User approves each marketplace listing for creation.
- [ ] User approves each listing publication separately.
- [ ] User approves any seller fee or paid marketplace submission.
- [ ] User approves staging deployment.
- [ ] User approves production deployment.
- [ ] User approves merge to main.
