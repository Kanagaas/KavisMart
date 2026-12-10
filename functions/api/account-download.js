import { requireCustomer, privateJson } from "../_shared/account-auth.js";

const FILES = {
  v2: { key: "v2/KavisMart_V2_Advanced_Professional.zip", name: "KavisMart-Advanced-V2.zip", type: "application/zip" },
  v3: { key: "v3/KavisMart_Advanced_V3_Developer_Edition_A4.pdf", name: "KavisMart-Advanced-V3.pdf", type: "application/pdf" },
  bundle: { key: "bundle/KavisMart_V2_V3_Digital_Bundle.zip", name: "KavisMart-V2-V3-Bundle.zip", type: "application/zip" }
};

export async function onRequestPost({ request, env }) {
  const auth = await requireCustomer(request, env);
  if (auth.response) return auth.response;
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.PRODUCTS_BUCKET) {
    return privateJson({ error: "Secure download storage is not configured." }, 503);
  }

  let body;
  try { body = await request.json(); } catch { return privateJson({ error: "Invalid request." }, 400); }
  const orderId = typeof body?.orderId === "string" ? body.orderId : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(orderId)) {
    return privateJson({ error: "A valid order is required." }, 400);
  }

  const url = new URL(env.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/digital_orders");
  url.searchParams.set("select", "id,product_id,customer_email,paid_at,expires_at");
  url.searchParams.set("id", "eq." + orderId);
  url.searchParams.set("customer_email", "ilike." + auth.user.email);
  url.searchParams.set("limit", "1");
  const lookup = await fetch(url, {
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY
    }
  });
  if (!lookup.ok) return privateJson({ error: "Could not verify this purchase." }, 503);
  const rows = await lookup.json();
  const order = Array.isArray(rows) ? rows[0] : null;
  if (!order || String(order.customer_email).toLowerCase() !== String(auth.user.email).toLowerCase() || !order.paid_at) {
    return privateJson({ error: "This purchase does not belong to the signed-in account." }, 403);
  }
  if (!order.expires_at || Date.parse(order.expires_at) <= Date.now()) {
    return privateJson({ error: "This purchase's original download window has expired. Contact support for help." }, 410);
  }
  const file = FILES[order.product_id];
  if (!file) return privateJson({ error: "The purchased product file is unavailable." }, 404);
  const object = await env.PRODUCTS_BUCKET.get(file.key);
  if (!object) return privateJson({ error: "The product file is being prepared. Contact support." }, 503);

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("content-type", file.type);
  headers.set("content-disposition", 'attachment; filename="' + file.name + '"');
  headers.set("cache-control", "private, no-store");
  headers.set("x-content-type-options", "nosniff");
  headers.set("content-security-policy", "default-src 'none'; sandbox");
  return new Response(object.body, { headers });
}
