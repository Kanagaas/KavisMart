KavisMart AI PDF Studio V1

Isolated application at /pdf-studio/ on feature/pdf-studio-v1. Production homepage and Store are intentionally untouched.

Included: browser PDF merge, split, rotate and image-to-PDF; Supabase Auth; PDF text extraction; English OCR; AI summary and Ask PDF; private R2 upload endpoint; additive SQL migration for file metadata and server-only atomic credit debit.

Preview-only bindings required in an isolated Cloudflare Pages environment: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY (secret), OPENAI_API_KEY (secret), and PDF_BUCKET (R2 binding). Never expose service-role or OpenAI keys in browser code.

Database: Review supabase/migrations/202612020001_pdf_studio_v1.sql and apply only to a clean, backed-up development database. Do not apply to production without separate approval.

Cloudflare preview: connect Kanagaas/KavisMart, pin branch feature/pdf-studio-v1, output directory pdf-studio. Ensure root Pages Functions are included. Do not attach kavismart.com or production hostnames.

Release gates: test anonymous requests return 401; test user ownership; test private R2 objects; verify credit debit and insufficient balance; verify PDF operations, OCR and text extraction; add credit compensation for OpenAI failures; add ownership-checked download route; integrate Stripe/Razorpay entitlements; run browser E2E and security tests.

Limitations: preview only, not production. Checkout and webhook entitlements are not yet connected. OCR starts with English. Saved-file download is not yet implemented. Provider errors after credit reservation require reconciliation. Do not upload sensitive customer documents to preview.