# Release Checklist

- [ ] Confirm final product copy, spelling, rights, licenses, and actual deliverables.
- [ ] Confirm USD pricing, tax display, refunds, privacy, terms, and support details.
- [ ] Review schema against existing Supabase tables and naming conventions.
- [ ] Apply migrations only to a dedicated staging project after approval.
- [ ] Configure Stripe and Razorpay sandbox credentials in server-side secret storage.
- [ ] Implement webhook signature validation, idempotency, amount/currency checks.
- [ ] Store downloadable files in private object storage; issue short-lived signed URLs only after entitlement checks.
- [ ] Test success, decline, duplicate webhook, refund, dispute, cancellation, abandoned checkout, and unauthorized download.
- [ ] Verify RLS and ensure no service-role or provider secrets reach the browser.
- [ ] Test mobile, accessibility, email delivery, and cross-border tax handling.
- [ ] Founder approval required before production deployment or merge.

## Explicitly not done
No deployment, no merge, no production payment activation, and no live Supabase migration.
