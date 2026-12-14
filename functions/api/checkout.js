const PRODUCTS = { v2: "STRIPE_PRICE_V2", v3: "STRIPE_PRICE_V3", bundle: "STRIPE_PRICE_BUNDLE" };
const MAX_BODY_BYTES = 2048;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store, private",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
    },
  });
}

function validSiteUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const allowed = host === "kavismart.com" || host === "www.kavismart.com" ||
      host === "kavismart-preview.pages.dev" || host.endsWith(".kavismart-preview.pages.dev");
    return url.protocol === "https:" && allowed && url.pathname === "/" && !url.search && !url.hash
      ? url.origin : null;
  } catch {
    return null;
  }
}

function allowedRequestOrigin(origin, siteOrigin) {
  if (!origin) return false;
  const requestOrigin = validSiteUrl(origin + "/");
  if (!requestOrigin) return false;
  if (requestOrigin === siteOrigin) return true;
  const a = new URL(requestOrigin).hostname;
  const b = new URL(siteOrigin).hostname;
  const productionPair = a !== b &&
    [a, b].every(host => host === "kavismart.com" || host === "www.kavismart.com");
  const previewPair = a.endsWith(".kavismart-preview.pages.dev") &&
    b.endsWith(".kavismart-preview.pages.dev");
  return productionPair || previewPair;
}

export async function onRequestPost({ request, env }) {
  const siteOrigin = validSiteUrl(env.SITE_URL || "");
  if (!env.STRIPE_SECRET_KEY || !siteOrigin) {
    return json({ error: "Secure checkout is not configured yet." }, 503);
  }

  const origin = request.headers.get("origin");
  if (!allowedRequestOrigin(origin, siteOrigin)) return json({ error: "Request origin not allowed." }, 403);

  if (!(request.headers.get("content-type") || "").toLowerCase().startsWith("application/json")) {
    return json({ error: "Content-Type must be application/json." }, 415);
  }

  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_BODY_BYTES) return json({ error: "Request is too large." }, 413);

  let raw;
  try { raw = await request.text(); } catch { return json({ error: "Invalid request." }, 400); }
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) return json({ error: "Request is too large." }, 413);

  let body;
  try { body = JSON.parse(raw); } catch { return json({ error: "Invalid request." }, 400); }

  const productId = typeof body?.productId === "string" ? body.productId : "";
  const priceEnv = PRODUCTS[productId];
  const priceId = priceEnv && env[priceEnv];
  if (!priceId || typeof priceId !== "string" || !/^price_[A-Za-z0-9]+$/.test(priceId)) {
    return json({ error: "This product is not available for checkout yet." }, 400);
  }

  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("line_items[0][price]", priceId);
  form.set("line_items[0][quantity]", "1");
  form.set("billing_address_collection", "auto");
  form.set("success_url", siteOrigin + "/order-success.html?session_id={CHECKOUT_SESSION_ID}");
  form.set("cancel_url", siteOrigin + "/products.html?checkout=cancelled");
  form.set("metadata[product_id]", productId);
  form.set("allow_promotion_codes", "true");

  let result;
  try {
    result = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        authorization: "Bearer " + env.STRIPE_SECRET_KEY,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: form,
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    return json({ error: "Payment service is temporarily unavailable. Please try again." }, 502);
  }

  const data = await result.json().catch(() => ({}));
  if (!result.ok || typeof data.url !== "string") {
    return json({ error: "Stripe could not create checkout. Please try again later." }, 502);
  }
  try {
    const checkoutUrl = new URL(data.url);
    if (checkoutUrl.protocol !== "https:" || checkoutUrl.hostname !== "checkout.stripe.com") {
      return json({ error: "Payment service returned an invalid checkout address." }, 502);
    }
  } catch {
    return json({ error: "Payment service returned an invalid checkout address." }, 502);
  }
  return json({ url: data.url });
}
