-- Defense in depth: these tables are written/read only by trusted server-side
-- payment/download processing. RLS is enabled and no browser policies exist.
-- Keep service_role/server-side processing intact; remove direct browser grants.
revoke all privileges on table
  public.kas_payment_events,
  public.km_product_files,
  public.km_stripe_events
from anon, authenticated;
