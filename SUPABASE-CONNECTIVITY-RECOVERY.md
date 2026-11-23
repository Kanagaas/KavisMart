# Supabase Connectivity Recovery (KavisMart)

If BOTH the project URL and /auth/v1/health cannot be opened on Android, this is not evidence of an SMTP or frontend-code defect. Test connectivity and project status first.

## 1. Check Supabase project status
Open https://supabase.com/dashboard and sign in. Select the project. If it is paused, resume it. If dashboard itself cannot load, try another network and check the Supabase status page.

## 2. Android network isolation
- Turn off VPN, Private DNS custom setting, ad-blocking DNS, and proxy temporarily.
- Switch Wi-Fi to mobile data (or vice versa).
- In Chrome, use Incognito and retry.
- Android Settings > Network & Internet/Connections > Private DNS: set to Automatic temporarily.
- Restart phone/router if only one network fails.

## 3. Verify URL from the dashboard
In Supabase Dashboard > Project Settings > API, copy the Project URL exactly. Do not rely on a URL copied from old files. Test that URL and append /auth/v1/health.

## 4. If project URL still unreachable
Do not rotate keys or alter auth code yet. Capture the exact Chrome error (DNS_PROBE_FINISHED_NXDOMAIN, ERR_NAME_NOT_RESOLVED, ERR_CONNECTION_TIMED_OUT, etc.), and test from another device/network. If dashboard confirms the project is active but its endpoint fails on multiple networks, contact Supabase support with project ref and timestamps.

## 5. Once endpoint is reachable, verify email separately
Auth settings: email provider enabled, site URL and redirect URLs correct. SMTP: host smtp.resend.com, port 465 (SSL) or 587 (TLS), username resend, password a Resend API key, sender address on the verified domain. Never place SMTP credentials or secret keys in browser code or GitHub.

## Safety
This checklist does not make any production changes. Keep main/live deployment untouched until the endpoint is reachable and tests pass.
