const encoder = new TextEncoder();

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store, private",
      "x-content-type-options": "nosniff"
    }
  });
}

function toHex(bytes) {
  return [...new Uint8Array(bytes)].map((value) => value.toString(16).padStart(2, "0")).join("");
}

async function sha256(value) {
  return toHex(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
}

async function hashPayload(value) {
  return sha256(JSON.stringify(value));
}

function safeCurrency(value) {
  const currency = String(value || "").toUpperCase();
  return /^[A-Z]{3}$/.test(currency) ? currency : null;
}

function toMinor(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.round(amount) : 0;
}

export async function onRequestPost({ request, env }) {
  if (!env.PAYHIP_API_KEY || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: "Marketplace sales ingestion is not configured." }, 503);
  }

  const length = Number(request.headers.get("content-length") || 0);
  if (length > 64 * 1024) return json({ error: "Payload too large." }, 413);

  let event;
  try {
    event = await request.json();
  } catch {
    return json({ error: "Invalid JSON payload." }, 400);
  }

  if (!event || typeof event !== "object" || Array.isArray(event)) {
    return json({ error: "Invalid event." }, 400);
  }

  const suppliedSignature = String(event.signature || "").toLowerCase();
  const expectedSignature = await sha256(env.PAYHIP_API_KEY);
  if (!suppliedSignature || suppliedSignature.length !== expectedSignature.length ||
      !crypto.subtle.timingSafeEqual) {
    // Workers runtimes do not expose timingSafeEqual consistently; compare fixed-length digests below.
    if (!suppliedSignature || suppliedSignature.length !== expectedSignature.length) {
      return json({ error: "Invalid signature." }, 401);
    }
  }
  let mismatch = 0;
  for (let i = 0; i < expectedSignature.length; i++) {
    mismatch |= expectedSignature.charCodeAt(i) ^ suppliedSignature.charCodeAt(i);
  }
  if (mismatch !== 0) return json({ error: "Invalid signature." }, 401);

  const eventType = String(event.type || "paid");
  const allowed = new Set(["paid", "refunded", "subscription.created", "subscription.deleted"]);
  if (!allowed.has(eventType)) return json({ error: "Unsupported event type." }, 400);

  const eventId = String(event.id || event.subscription_id || event.payment_id || "").trim();
  const currency = safeCurrency(event.currency || "USD");
  if (!eventId || !currency) return json({ error: "Missing event ID or valid currency." }, 400);

  const payloadHash = await hashPayload(event);
  const gross = toMinor(event.price);
  const fee = toMinor(Number(event.stripe_fee || 0) + Number(event.payhip_fee || 0));
  const items = Array.isArray(event.items) && event.items.length ? event.items : [{
    product_id: event.product_id || event.product_link || "",
    product_name: event.product_name || "",
    quantity: 1
  }];

  const rows = items.slice(0, 25).map((item, index) => ({
    marketplace: "payhip",
    external_event_id: items.length > 1 ? eventId + ":" + String(item.product_id || index) : eventId,
    external_order_id: eventId,
    product_sku: null,
    external_product_id: String(item.product_id || ""),
    event_type: eventType,
    currency,
    gross_minor: eventType === "refunded" ? -Math.abs(gross) : gross,
    fee_minor: fee,
    net_minor: eventType === "refunded" ? -Math.abs(gross) + fee : gross - fee,
    occurred_at: Number.isFinite(Number(event.created_at)) ? new Date(Number(event.created_at) * 1000).toISOString() : new Date().toISOString(),
    source_reference: "payhip_webhook",
    payload_hash: payloadHash
  }));

  const endpoint = new URL("/rest/v1/marketplace_sales", env.SUPABASE_URL);
  endpoint.searchParams.set("on_conflict", "marketplace,external_event_id");
  const response = await fetch(endpoint.toString(), {
    method: "POST",
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY,
      "content-type": "application/json",
      prefer: "resolution=ignore-duplicates,return=minimal"
    },
    body: JSON.stringify(rows)
  });

  if (!response.ok) return json({ error: "Sales ledger write failed." }, 502);
  return json({ received: true, accepted: rows.length }, 200);
}

export async function onRequest({ request }) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: { "allow": "POST, OPTIONS" } });
  }
  return json({ error: "Method not allowed." }, 405);
}
