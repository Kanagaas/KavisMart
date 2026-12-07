import { requireCustomer, privateJson } from "../_shared/account-auth.js";

export async function onRequestGet({ request, env }) {
  const auth = await requireCustomer(request, env);
  if (auth.response) return auth.response;
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return privateJson({ error: "Purchase history is not configured." }, 503);

  const url = new URL(env.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/digital_orders");
  url.searchParams.set("select", "id,product_id,customer_email,amount_total,currency,paid_at,expires_at,created_at");
  url.searchParams.set("customer_email", "ilike." + auth.user.email);
  url.searchParams.set("order", "created_at.desc");
  const response = await fetch(url, {
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY
    }
  });
  if (!response.ok) return privateJson({ error: "Could not load purchase history." }, 503);
  const rows = await response.json();
  const email = String(auth.user.email).toLowerCase();
  const orders = (Array.isArray(rows) ? rows : [])
    .filter(row => String(row.customer_email || "").toLowerCase() === email && row.paid_at)
    .map(row => ({
      id: row.id,
      product_id: row.product_id,
      amount_total: row.amount_total,
      currency: row.currency,
      paid_at: row.paid_at,
      expires_at: row.expires_at,
      downloadable: Boolean(row.expires_at && Date.parse(row.expires_at) > Date.now())
    }));
  return privateJson({ orders });
}
