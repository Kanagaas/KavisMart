# KavisMart Platform Foundation + PDF Studio V1

Development milestone on branch `feat/km-platform-pdf-studio-v1`. The existing root page and Studio are not replaced.

## Added components
- `apps/pdf-studio/index.html`: text-based PDF extraction, summary, Q&A, text export and authenticated save/load.
- `supabase/migrations/202611230001_km_platform_pdf_studio.sql`: account credits, PDF project storage, credit-event log, RLS and credit-spend RPC.
- `supabase/functions/pdf-assistant/index.ts`: authenticated server-side AI endpoint; AI provider key remains server-side.

## Before testing/deployment
1. Review and apply SQL in a Supabase preview project first.
2. Confirm trigger/account behavior and RLS with two test users.
3. Deploy the Edge Function with `OPENAI_API_KEY`; optionally set `OPENAI_MODEL`.
4. Verify Supabase URL and publishable key configuration loaded by the app. The page expects `window.KAVISMART_SUPABASE`.
5. Add the Edge Function name `pdf-assistant` to deployment and test with non-sensitive sample PDFs.
6. Review error handling and refund/re-credit policy. V1 consumes a credit before the provider call; failed provider calls currently do not automatically refund.
7. This version extracts selectable text only. OCR for scanned PDFs, PDF uploads to cloud storage and page manipulation are not yet implemented.

## Limitations
- PDF extraction occurs in the browser. A 15 MB and 60,000-character cap is applied.
- Credit pricing is one credit per AI action, not a cost guarantee.
- The account trigger grants 50 initial credits. Test duplicate signup/trigger and migration behavior carefully.
- Configure proper CORS origins and rate limiting before production; the current Edge Function CORS wildcard is for development.
- No payment checkout is included in this milestone.
