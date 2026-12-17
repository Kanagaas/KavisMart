const PRICE_ENV = {
  starter: "CAMPAIGN_STRIPE_PRICE_STARTER",
  bundle: "CAMPAIGN_STRIPE_PRICE_BUNDLE",
  launch_setup: "CAMPAIGN_STRIPE_PRICE_SETUP"
};
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});
export async function onRequestPost({ request, env }) {
  if (env.CAMPAIGN_CHECKOUT_ENABLED !== "true") return json({ error: "Campaign checkout is not enabled." }, 503);
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_SECRET_KEY.startsWith("sk_test_")) return json({ error: "A Stripe test-mode secret key is required." }, 503);
  if (!env.SITE_URL) return json({ error: "Campaign site URL is not configured." }, 503);
  const origin = request.headers.get("origin");
  let siteOrigin;
  try { siteOrigin = new URL(env.SITE_URL).origin; } catch { return json({ error: "Invalid campaign site URL." }, 500); }
  if (origin && origin !== siteOrigin) return json({ error: "Cross-origin checkout request rejected." }, 403);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid request body." }, 400); }
  const productId = typeof body?.productId === "string" ? body.productId : "";
  const priceName = PRICE_ENV[productId];
  const priceId = priceName ? env[priceName] : null;
  if (!priceId || !/^price_[A-Za-z0-9]+$/.test(priceId)) return json({ error: "Unknown or unconfigured campaign offer." }, 400);
  const base = env.SITE_URL.replace(/\/$/, "");
  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("line_items[0][price]", priceId);
  form.set("line_items[0][quantity]", "1");
  form.set("billing_address_collection", "auto");
  form.set("success_url", base + "/campaigns/7-day-1000/sales/launch-page.html?checkout=success&session_id={CHECKOUT_SESSION_ID}");
  form.set("cancel_url", base + "/campaigns/7-day-1000/sales/launch-page.html?checkout=cancelled");
  form.set("metadata[campaign_id]", "7-day-1000");
  form.set("metadata[campaign_product_id]", productId);
  form.set("client_reference_id", "kavismart-campaign-7-day-1000-" + productId);
  form.set("allow_promotion_codes", "true");
  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { authorization: "Bearer " + env.STRIPE_SECRET_KEY, "content-type": "application/x-www-form-urlencoded" },
    body: form
  });
  const session = await response.json().catch(() => ({}));
  if (!response.ok || !session.url || session.livemode !== false || !String(session.id || "").startsWith("cs_test_")) {
    return json({ error: "Stripe test checkout could not be created." }, 502);
  }
  return json({ url: session.url });
}
