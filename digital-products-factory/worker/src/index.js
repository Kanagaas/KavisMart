/**
 * Cloudflare Worker integration scaffold.
 * NOT production-ready: provider-specific signature verification and
 * database persistence must be implemented and tested before activation.
 */
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" }
  });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "kavismart-dpf-checkout", mode: "scaffold" });
    }
    if (request.method === "POST" && url.pathname === "/checkout") {
      // TODO: authenticate the user.
      // TODO: validate SKU and price from trusted database, never from client.
      // TODO: create provider-hosted Stripe Checkout / Razorpay order server-side.
      // TODO: persist pending order and return only provider checkout URL.
      return json({ error: "Checkout is not enabled. Complete provider integration and staging QA first." }, 501);
    }
    if (request.method === "POST" && url.pathname.startsWith("/webhooks/")) {
      // TODO: read raw request body and verify provider signature.
      // TODO: deduplicate provider event ID; validate amount, currency and order.
      // TODO: grant entitlement transactionally and send receipt email.
      return json({ error: "Webhook handler is not configured." }, 501);
    }
    return json({ error: "Not found" }, 404);
  }
};
