# Payhip listing pack — draft copy only

Payhip is the proposed home for downloadable files, bundles and future memberships. Product creation and file upload are currently dashboard workflows; the public API documentation describes coupons and licence keys, not full product CRUD.

## Product offers

| SKU | Product | Proposed price |
|---|---|---:|
| KM-DIGITAL-BUSINESS-PLAYBOOK | AI Digital Business Playbook | $9.99 |
| KM-ETSY-SELLER-AI-TOOLKIT | Etsy Seller AI Toolkit | $12.99 |
| KM-KDP-PUBLISHER-TOOLKIT | KDP Publisher Toolkit | $12.99 |
| KM-DIGITAL-SELLER-BUNDLE | Digital Seller Launch Bundle | $29.99 |

## Store description

KavisMart creates practical digital resources and creator tools for people building digital-product businesses. Explore beginner-friendly playbooks, seller toolkits, publishing workbooks and SaaS tools designed to make planning, packaging and launching easier.

## Bundle description

**Digital Seller Launch Bundle — $29.99 proposed**

A starter collection for creators who want one organized path from product idea to marketplace launch. Includes the AI Digital Business Playbook, Etsy Seller AI Toolkit and KDP Publisher Toolkit as downloadable resources. Check the included-files manifest before uploading; the bundle is educational and does not guarantee commercial outcomes.

## Payhip webhook setup

After an approved staging deployment:
1. Open Payhip Settings → Developer.
2. Add the staging webhook endpoint: `https://<approved-staging-host>/api/marketplace-sales/payhip`.
3. Select `paid`, `refunded`, `subscription.created` and `subscription.deleted` events as applicable.
4. Store the Payhip API key in the Cloudflare staging secret `PAYHIP_API_KEY`; never put it in Git or browser JavaScript.
5. Send a test event and verify the sales ledger records no buyer email or IP address.

The handler validates the Payhip signature using SHA-256 of the API key, records minimal sales fields and ignores duplicate event IDs. Do not configure the live kavismart.com webhook until a separate production release is approved.

## Marketplace eligibility note

Payhip's discovery marketplace currently requires at least $50 in total sales, account review and approval of individual products. Marketplace inclusion is not automatic.
