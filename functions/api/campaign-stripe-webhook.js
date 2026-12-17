const PRODUCT_LABELS = {
  starter: "AI Digital Business Starter Kit",
  bundle: "Digital Product Creator Bundle",
  launch_setup: "Premium Launch Setup Service"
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
async function supabase(env, path, init = {}) {
  const response = await fetch(env.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/" + path, {
    ...init,
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY,
      "content-type": "application/json",
      ...(init.headers || {})
    }
  });
  if (!response.ok) throw new Error("Campaign order storage failed: " + response.status);
  if (response.status === 204) return null;
  return response.json();
}
export async function onRequestPost({ request, env }) {
  const required = ["STRIPE_WEBHOOK_SECRET", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "DOWNLOAD_TOKEN_SECRET", "RESEND_API_KEY", "SITE_URL"];
  if (required.some(key => !env[key])) return new Response("Campaign webhook environment is incomplete.", { status: 500 });
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_SECRET_KEY.startsWith("sk_test_")) return new Response("Campaign webhook is test-mode only.", { status: 503 });
  const raw = await request.text();
  const signature = request.headers.get("stripe-signature") || "";
  const timestamp = signature.split(",").map(part => part.trim()).find(part => part.startsWith("t="))?.slice(2);
  const signatures = signature.split(",").map(part => part.trim()).filter(part => part.startsWith("v1=")).map(part => part.slice(3));
  if (!timestamp || !Number.isFinite(Number(timestamp)) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) {
    return new Response("Invalid signature timestamp.", { status: 400 });
  }
  const expected = await hmac(env.STRIPE_WEBHOOK_SECRET, timestamp + "." + raw);
  if (!signatures.some(value => safeEqual(value, expected))) return new Response("Invalid Stripe signature.", { status: 400 });
  let event;
  try { event = JSON.parse(raw); } catch { return new Response("Invalid event JSON.", { status: 400 }); }
  if (!["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type)) return new Response("Event ignored.", { status: 200 });
  const session = event.data?.object;
  const productId = session?.metadata?.campaign_product_id;
  if (session?.metadata?.campaign_id !== "7-day-1000" || !PRODUCT_LABELS[productId]) return new Response("Not a KavisMart campaign session.", { status: 400 });
  if (session.mode !== "payment" || session.payment_status !== "paid" || session.livemode !== false || !/^cs_test_[A-Za-z0-9]+$/.test(session.id || "")) {
    return new Response("Only verified paid test-mode sessions can be fulfilled.", { status: 400 });
  }
  const email = session.customer_details?.email || session.customer_email;
  if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return new Response("Valid customer email is required.", { status: 400 });
  const payload = {
    stripe_session_id: session.id,
    campaign_id: "7-day-1000",
    product_id: productId,
    customer_email: email,
    amount_total: Number.isInteger(session.amount_total) ? session.amount_total : null,
    currency: String(session.currency || "usd").toLowerCase(),
    payment_intent: typeof session.payment_intent === "string" ? session.payment_intent : null,
    paid_at: new Date().toISOString(),
    expires_at: productId === "launch_setup" ? null : new Date(Date.now() + 7 * 86400000).toISOString(),
    delivery_email_sent: false,
    delivery_claimed_at: null
  };
  await supabase(env, "campaign_digital_orders?on_conflict=stripe_session_id", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify(payload)
  });
  const cutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const claim = await supabase(
    env,
    "campaign_digital_orders?stripe_session_id=eq." + encodeURIComponent(session.id) +
      "&delivery_email_sent=eq.false&or=(delivery_claimed_at.is.null,delivery_claimed_at.lt." + encodeURIComponent(cutoff) + ")",
    {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ delivery_claimed_at: new Date().toISOString() })
    }
  );
  if (!Array.isArray(claim) || claim.length === 0) return new Response("Order already delivered or processing.", { status: 200 });
  const tokenSignature = await hmac(env.DOWNLOAD_TOKEN_SECRET, session.id);
  const downloadUrl = env.SITE_URL.replace(/\/$/, "") + "/campaign-download?token=" + encodeURIComponent(session.id + "." + tokenSignature);
  const isService = productId === "launch_setup";
  const message = isService
    ? "<p>Your Premium Launch Setup order is confirmed. Please reply to this email or contact admin@kavismart.com so we can confirm the project brief, timeline and included revision.</p>"
    : "<p><a href='" + downloadUrl + "' style='display:inline-block;padding:13px 18px;background:#55d9ef;color:#061321;text-decoration:none;border-radius:8px;font-weight:bold'>Download your product</a></p><p>This private link expires in 7 days. Please keep it private.</p>";
  const emailResponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({
      from: env.RESEND_FROM || "KavisMart <orders@kavismart.com>",
      to: [email],
      subject: "Your KavisMart order is confirmed",
      html: "<div style='font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#172536'><h2>Thank you for your KavisMart order</h2><p>Order: <b>" + PRODUCT_LABELS[productId] + "</b></p>" + message + "<p>Support: admin@kavismart.com</p></div>"
    })
  });
  if (!emailResponse.ok) {
    await supabase(env, "campaign_digital_orders?stripe_session_id=eq." + encodeURIComponent(session.id), {
      method: "PATCH", headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ delivery_claimed_at: null })
    });
    return new Response("Payment recorded; delivery email can be retried.", { status: 500 });
  }
  await supabase(env, "campaign_digital_orders?stripe_session_id=eq." + encodeURIComponent(session.id), {
    method: "PATCH", headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ delivery_email_sent: true, delivery_claimed_at: null })
  });
  return new Response("Campaign order recorded and email delivered.", { status: 200 });
}
