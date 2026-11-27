const PRODUCTS = { v2: "STRIPE_PRICE_V2", v3: "STRIPE_PRICE_V3", bundle: "STRIPE_PRICE_BUNDLE" };
export async function onRequestPost({ request, env }) {
  const headers = { "content-type": "application/json", "cache-control": "no-store" };
  const json = (body, status=200) => new Response(JSON.stringify(body), { status, headers });
  if (!env.STRIPE_SECRET_KEY || !env.SITE_URL) return json({ error: "Secure checkout is not configured yet." }, 503);
  let body; try { body = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const productId = typeof body?.productId === "string" ? body.productId : "";
  const priceEnv = PRODUCTS[productId];
  const priceId = priceEnv && env[priceEnv];
  if (!priceId) return json({ error: "This product is not available for checkout yet." }, 400);
  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("line_items[0][price]", priceId);
  form.set("line_items[0][quantity]", "1");
  form.set("billing_address_collection", "auto");
  form.set("success_url", env.SITE_URL.replace(/\/$/, "") + "/order-success.html?session_id={CHECKOUT_SESSION_ID}");
  form.set("cancel_url", env.SITE_URL.replace(/\/$/, "") + "/products.html?checkout=cancelled");
  form.set("metadata[product_id]", productId);
  form.set("allow_promotion_codes", "true");
  const result = await fetch("https://api.stripe.com/v1/checkout/sessions", { method: "POST", headers: { authorization: "Bearer " + env.STRIPE_SECRET_KEY, "content-type": "application/x-www-form-urlencoded" }, body: form });
  const data = await result.json().catch(() => ({}));
  if (!result.ok || !data.url) return json({ error: "Stripe could not create checkout. Please try again later." }, 502);
  return json({ url: data.url });
}