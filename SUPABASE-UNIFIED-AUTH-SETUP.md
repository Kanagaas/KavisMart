# KavisMart unified Supabase account setup

This release adds a shared Supabase Auth entry point for the Marketplace and Creator Studio. Both pages run on `kavismart.com`, so the Supabase browser client can persist one session for the same origin.

## 1. Use one Supabase project
Use the same project for Marketplace, Studio, and later the AI Edge Functions. Do not create a second project for these pages.

## 2. Apply the database migration
In Supabase Dashboard > SQL Editor, open a new query, paste all of `supabase/migrations/202611180001_kavismart_accounts.sql` and run it. It creates:
- `profiles` linked to Supabase Auth users
- `projects` for future cloud-saved Studio/Marketplace work
- Row Level Security policies so an authenticated user can only read/write their own rows
- A trigger that creates a profile after signup

## 3. Configure the public browser keys
In Supabase Dashboard > Project Settings > API, copy the Project URL and publishable key (or legacy anon key). Put them in `supabase-config.js`:
- `url` = Project URL
- `anonKey` = publishable/anon key

These are browser-public identifiers. Never put a service_role key, database password, or OpenAI API key in this file or in GitHub.

## 4. Set Auth URL configuration
In Supabase Dashboard > Authentication > URL Configuration:
- Site URL: `https://kavismart.com`
- Add Redirect URL: `https://kavismart.com/**` (or the exact callback URLs you use)
Enable email signups. Configure SMTP before public launch so confirmation and password-reset emails reliably arrive.

## 5. Test
1. Open `https://kavismart.com/account.html`.
2. Create a test account using an email you control.
3. Confirm the email if confirmation is enabled.
4. Sign in, refresh, and confirm the session remains.
5. Sign out and sign in again.
6. In Supabase Table Editor, confirm a profile row exists for the user.
7. Test RLS: with two test accounts, neither account can select or modify the other account's `projects` rows.

## Current boundary
The account page and schema are the first authentication milestone. Existing Studio data remains browser-local until a subsequent migration wires its save/load actions to `public.projects`. Marketplace free tools remain usable without login. Studio screens are not yet route-protected, and Pro entitlements, billing, cloud project sync, AI credits, and payments are not activated by this commit.
