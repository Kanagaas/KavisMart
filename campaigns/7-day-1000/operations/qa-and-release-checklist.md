# QA and Release Checklist

## Content
- [ ] Product titles, contents and prices match the sales page.
- [ ] All claims are factual and appropriately qualified.
- [ ] No copied or unlicensed third-party material.
- [ ] Proofread, dated and versioned.
- [ ] Usage license, support scope and refund terms visible.
- [ ] PDF exports and source files open on Android, iOS and desktop.

## Sales page
- [ ] Responsive at 360px, 768px and desktop widths.
- [ ] Keyboard navigation and visible focus work.
- [ ] Page title, description, canonical and social metadata reviewed.
- [ ] Price, currency, deliverables and CTA are consistent.
- [ ] No false testimonials, fake countdowns or unsupported guarantees.
- [ ] CTA stays in preview/contact mode until approved checkout URLs exist.

## Payments and delivery — not enabled by this campaign branch
- [ ] Stripe/Razorpay products and tax settings reviewed by account owner.
- [ ] Test mode only during QA.
- [ ] Server verifies webhook signatures.
- [ ] Duplicate webhook is idempotent.
- [ ] Unpaid, cancelled, refunded and expired orders cannot download.
- [ ] Private file delivery uses short-lived signed links.
- [ ] No secret keys in HTML, JavaScript, repository or client bundle.
- [ ] Refund and failed-delivery support process tested.

## Privacy and legal
- [ ] Privacy, terms, refund policy and contact details reviewed.
- [ ] Consent obtained for marketing email.
- [ ] Applicable consumer, digital-content, privacy and tax requirements checked for seller entity and target markets.
- [ ] Service scope, revision count, timeline and exclusions written before accepting service payment.

## Release authorization
- [ ] Owner approves exact files and pricing.
- [ ] Owner approves checkout configuration.
- [ ] Owner separately approves deployment.
- [ ] Owner separately approves merge.
