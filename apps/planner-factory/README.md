# KavisMart Planner Factory — Preview MVP

A standalone, static-first prototype for the KavisMart Digital Products Factory.

## Current preview capabilities

- Planner types: weekly, daily, habit tracker, meal planner and study planner.
- Editable title, subtitle, audience, page size and visual style.
- Live preview cards for the planner cover and page concepts.
- Print-friendly export: use **Print / Save PDF** and choose **Save as PDF** in the browser print dialog.
- Starter Etsy listing copy and social marketing copy.
- Copy-to-clipboard actions.
- Local draft persistence in the current browser using localStorage.

## Current limitations

This is a front-end prototype only. It does **not** yet connect to:
- OpenAI or another live AI provider.
- Supabase authentication, database or file storage.
- Stripe or Razorpay subscriptions.
- Etsy APIs or automatic publishing.
- Cloud file sync or multi-device access.

Generated listing and marketing copy comes from deterministic starter templates. It is not live AI output, verified keyword research, legal advice or a promise of sales. Review all product content, artwork, licensing and marketplace requirements before selling.

## Run locally

Open `index.html` in a modern browser. No package installation or build command is required.

## Cloudflare Pages preview

The intended Pages output directory is `apps/planner-factory`. Use a separate Pages project connected to the `feature/planner-factory-mvp` branch for an isolated preview. Do not attach a production custom domain. The existing root site, Studio and Marketplace deployments must remain unchanged.

## Next implementation stages

1. Validate layout and print output on desktop and mobile.
2. Agree on the Supabase project and create isolated Planner Factory tables/storage policies.
3. Add secure server-side AI generation and usage metering.
4. Add authenticated cloud drafts and generated-file storage.
5. Add subscription entitlements and payment webhooks.
6. Run functional, security and cost tests before production approval.
