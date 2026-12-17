const OBJECTS = {
  starter: ["starter/KavisMart_AI_Digital_Business_Starter_Kit.zip", "KavisMart-AI-Digital-Business-Starter-Kit.zip"],
  bundle: ["bundle/KavisMart_Digital_Product_Creator_Bundle.zip", "KavisMart-Digital-Product-Creator-Bundle.zip"]
};
const hex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
async function hmac(secret, message) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
async function getOrder(env, sessionId) {
  const url = env.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/campaign_digital_orders?stripe_session_id=eq." +
    encodeURIComponent(sessionId) + "&select=product_id,paid_at,expires_at,campaign_id";
  const response = await fetch(url, {
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY }
  });
  if (!response.ok) throw new Error("Order lookup failed.");
  const rows = await response.json();
  return rows[0] || null;
}
export async function onRequestGet({ request, env }) {
  const token = new URL(request.url).searchParams.get("token") || "";
  const dot = token.lastIndexOf(".");
  if (dot < 1 || !env.DOWNLOAD_TOKEN_SECRET || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.CAMPAIGN_PRODUCTS_BUCKET) {
    return new Response("Invalid or unavailable campaign download link.", { status: 400 });
  }
  const sessionId = token.slice(0, dot);
  const supplied = token.slice(dot + 1);
  const expected = await hmac(env.DOWNLOAD_TOKEN_SECRET, sessionId);
  if (!/^cs_test_[A-Za-z0-9]+$/.test(sessionId) || !/^[a-f0-9]{64}$/.test(supplied) || !safeEqual(supplied, expected)) {
    return new Response("Invalid campaign download link.", { status: 403 });
  }
  let order;
  try { order = await getOrder(env, sessionId); } catch { return new Response("Could not verify this order. Contact support.", { status: 503 }); }
  if (!order || order.campaign_id !== "7-day-1000" || !order.paid_at || !order.expires_at || Date.parse(order.expires_at) < Date.now()) {
    return new Response("This download is expired or unavailable. Contact admin@kavismart.com.", { status: 403 });
  }
  const item = OBJECTS[order.product_id];
  if (!item) return new Response("This order does not include a downloadable file.", { status: 404 });
  const object = await env.CAMPAIGN_PRODUCTS_BUCKET.get(item[0]);
  if (!object) return new Response("The product package is not yet uploaded to the private campaign R2 bucket.", { status: 503 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("content-type", "application/zip");
  headers.set("content-disposition", 'attachment; filename="' + item[1] + '"');
  headers.set("cache-control", "private, no-store");
  headers.set("x-content-type-options", "nosniff");
  return new Response(object.body, { headers });
}
