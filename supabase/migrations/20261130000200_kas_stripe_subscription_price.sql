-- Add Stripe recurring price reference for Automation Studio only.
alter table public.kas_plans add column if not exists stripe_price_id text;
alter table public.kas_plans add column if not exists razorpay_plan_id text;
update public.kas_plans
set stripe_price_id = 'price_1UhTvKHwit5Co26AtRXRiHMM'
where id = 'pro_monthly' and currency = 'INR' and price_minor = 99900;

-- Webhook upsert key; NULL provider IDs remain allowed for incomplete rows.
create unique index if not exists kas_subscriptions_provider_subscription_uidx
on public.kas_subscriptions(provider, provider_subscription_id);
