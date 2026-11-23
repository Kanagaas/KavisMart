# KavisMart Live Auth/Email Repair Diagnostic

## Audit status
- Browser Supabase configuration file exists and contains a Supabase URL and publishable key.
- Root, Marketplace and Studio account pages initialize Supabase JS v2 and provide signup/sign-in.
- The account form surfaces only the caught error message; a generic browser/network "Failed to fetch" can occur before SMTP is involved.
- Live network access, Auth endpoint status, SMTP delivery and deployed Pages source were not independently verified in this audit.

## Safe verification (do not expose keys)
1. Open https://kavismart.com/supabase-config.js and verify the URL matches the Supabase project. Do not copy/share the key.
2. In a browser, open https://YOUR_PROJECT_REF.supabase.co/auth/v1/health (replace project ref). A reachable endpoint should return a response; this checks endpoint/network, not SMTP.
3. Supabase Dashboard > Authentication > URL Configuration: Site URL https://kavismart.com and allowed redirects include https://kavismart.com/** and https://studio.kavismart.com/** if using subdomains.
4. Authentication > Providers: Email enabled; email signups enabled as intended.
5. Authentication > SMTP Settings: Custom SMTP enabled; Host smtp.resend.com, Port 465 (or 587), Username resend, Password Resend API key, sender address on verified domain.
6. Resend: verify sender/domain and inspect Logs for the test email.
7. Cloudflare Pages: verify deployed asset /supabase-config.js and /account.html are current, and inspect deployment logs.
8. On Android Chrome: open account page, attempt signup, then inspect browser console/network in desktop Chrome if available. Record the exact error text and endpoint (redact keys, tokens and email).

## Interpretation
- "Failed to fetch" during an Auth request: endpoint unreachable, DNS/network/extension/browser cache/service-worker issue, or misconfigured URL; SMTP is not the first suspect.
- HTTP 400: request/input/provider configuration issue; inspect response body.
- HTTP 401: key/project mismatch or invalid credentials.
- HTTP 429: rate limit.
- SMTP/provider error after Auth request reaches Supabase: check SMTP and Resend Logs.

## Production safety
No main branch or homepage changes were made. This diagnostic is intended to be completed before applying any production code changes.
