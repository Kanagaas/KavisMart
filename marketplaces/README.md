# KavisMart Multi-Marketplace Integration V1

Status: **PREPARATION ONLY — NOT PUBLISHED / NOT DEPLOYED**

Branch: `feature/multi-marketplace-integration-v1`  
Production baseline: `main`  
Brand hub: https://kavismart.com

## Scope

This release prepares six sales channels:

| Channel | Primary use | V1 integration mode | Current limitation |
|---|---|---|---|
| Etsy | Printable kits, workbooks, templates | API-ready draft listing pack; seller OAuth prerequisites documented | Etsy Seller App/API key and OAuth consent required |
| Payhip | Digital downloads, bundles, memberships | Verified webhook ingestion + manual product publishing | Public API currently focuses on coupons and license keys; product setup remains dashboard-based |
| Gumroad | Ebooks, downloads, bundles | Listing pack + connector-ready sales workflow | Product creation/upload via public API is not supported; use Gumroad dashboard/authorized connector |
| Amazon KDP | Ebooks and print books | KDP metadata and upload checklist | Publishing is completed in KDP Bookshelf; no supported public self-service publishing API is assumed |
| Creative Market | Original design assets/templates | Listing pack and seller application checklist | Seller approval and asset/IP review are manual |
| AppSumo | SaaS launches and lifetime offers | SaaS launch dossier and offer checklist | Partner acceptance, deal terms and launch scheduling are manual |

The website remains the central product catalogue and customer-support hub. Marketplace accounts remain the merchant of record where the channel requires it.

## Safety boundaries

- Do not publish, activate, submit, schedule or promote listings from this branch.
- Do not create paid marketplace listings or accept seller fees.
- Do not create or charge customer checkouts.
- Do not deploy, merge, alter DNS, or modify the production domain.
- Do not store seller passwords, API keys, OAuth tokens or buyer personal data in Git.
- Keep OAuth tokens and webhook secrets in Cloudflare encrypted secrets/KV only.
- Product files and listing copy are prepared for review; every marketplace listing remains a draft/offline package until approved.
- Customer marketing consent must be collected explicitly; do not export marketplace buyer emails into KavisMart marketing lists by default.

## Product catalogue

See [catalog.json](./catalog.json). Existing source package assets from the KavisMart 7-Day Digital Business Launch bundle:

- `AI_Digital_Business_Playbook.pdf` and `.docx`
- `Etsy_Seller_AI_Toolkit.pdf` and `.docx`
- `KDP_Publisher_Toolkit.pdf` and `.docx`
- Individual downloadable ZIP packages and the consolidated `Digital_Seller_Launch_Bundle.zip`

The original generated bundle is maintained as a separate deliverable; this branch does not fabricate binary source assets or claim that unverified files have been uploaded to marketplace accounts.

## Sales tracking

- Payhip webhook endpoint: `POST /api/marketplace-sales/payhip`
- Payhip signature validation: SHA-256 digest of the configured Payhip API key, compared to the event's `signature`.
- Normalized records store marketplace, external event/order IDs, product ID, currency, gross amount in minor units, event type and timestamp only.
- Buyer email, IP address, names and payment details are deliberately excluded.
- Idempotency: unique key on `(marketplace, external_event_id)`.
- Other channels: use the CSV template in [sales/import-template.csv](./sales/import-template.csv) until a verified read API or webhook is configured.
- SQL migration: `supabase/migrations/202612160001_marketplace_sales.sql`.

## Required environment configuration

Cloudflare Pages Functions secrets/bindings (set only after review and approval):

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY` — used only to validate the signed-in KavisMart user for Etsy OAuth routes
- `SUPABASE_SERVICE_ROLE_KEY` — server-side only, never expose in browser code
- `MARKETPLACE_OAUTH_KV` — Cloudflare KV binding for short-lived OAuth state and encrypted marketplace tokens
- `MARKETPLACE_TOKEN_ENCRYPTION_KEY` — base64-encoded 32-byte AES-GCM key; generate and store securely
- `ETSY_API_KEYSTRING` — Etsy app keystring / OAuth client ID
- `ETSY_SHARED_SECRET` — Etsy API shared secret; reserved for authenticated Etsy API requests
- `ETSY_REDIRECT_URI` — exact callback URL: `https://<approved-host>/api/marketplace-connections/etsy/callback`
- `SITE_URL` — exact origin for the environment being tested
- `PAYHIP_API_KEY` — used only to validate Payhip webhook signatures

Etsy OAuth routes:
- `POST /api/marketplace-connections/etsy/start` — requires a signed-in KavisMart user and returns an Etsy authorization URL.
- `GET /api/marketplace-connections/etsy/callback` — validates one-time state, exchanges the code using PKCE, encrypts tokens with AES-GCM and stores them server-side.
- `GET /api/marketplace-connections/etsy/status` — returns connection status only; never returns tokens.
- `POST /api/marketplace-connections/etsy/disconnect` — deletes the encrypted token for the authenticated user.

The Etsy Seller App must be registered and the exact callback URI added in the Etsy Developer Portal before this flow can be used. Token refresh and Etsy listing/order API operations are a follow-on implementation after the app credentials and seller authorization have been verified.

Cloudflare Pages Functions secrets (set only after review and approval):

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` — server-side only, never expose in browser code
- `PAYHIP_API_KEY` — used only to validate Payhip webhook signatures

Payhip webhook URL to enter manually after deployment approval:
`https://kavismart.com/api/marketplace-sales/payhip`

Do not configure the production webhook before a production deployment is explicitly approved. Use a staging/preview URL for validation first.

## Channel setup links

- Etsy Developer Portal: https://www.etsy.com/developers
- Payhip Developer settings: https://payhip.com/api-reference
- Gumroad MCP / seller connection: https://gumroad.com/mcp
- Amazon KDP Bookshelf: https://kdp.amazon.com/
- Creative Market seller page: https://creativemarket.com/sell
- AppSumo Partner application: https://appsumo.com/partners/

## Release gates

1. Confirm seller account eligibility and payout setup for the selling entity and target countries.
2. Complete seller account sign-in and authorization; record only account display names and connection status.
3. Configure secrets in a staging environment; never commit secrets.
4. Apply the SQL migration to a separate staging Supabase project and verify RLS.
5. Test Payhip webhook signature validation, malformed payload rejection, idempotency and refund events.
6. Reconcile test events against each marketplace's seller dashboard.
7. Review listing copy, product files, pricing, VAT/GST, refunds, licences and KDP Select exclusivity.
8. Obtain explicit approval for any listing submission, publication, checkout enablement, deployment or merge.

## Official platform references

- Etsy API authentication and OAuth: https://developers.etsy.com/documentation/essentials/authentication/
- Etsy digital listing workflow: https://developers.etsy.com/documentation/tutorials/listings/
- Payhip API scope: https://help.payhip.com/article/347-public-api
- Payhip webhooks: https://help.payhip.com/article/115-webhooks
- Gumroad product/API limitations and connector permissions: https://gumroad.com/help/article/355-connect-ai-assistants-to-gumroad
- KDP manuscript upload workflow: https://kdp.amazon.com/en_US/help/topic/G200641240
