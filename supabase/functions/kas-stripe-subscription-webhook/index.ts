import { createClient } from "npm:@supabase/supabase-js@2";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

async function verifyStripeSignature(payload: string, header: string, secret: string): Promise<boolean> {
  const parts = header.split(",").map((v) => v.trim());
  const timestamp = parts.find((v) => v.startsWith("t="))?.slice(2);
  const signatures = parts.filter((v) => v.startsWith("v1=")).map((v) => v.slice(3));
  if (!timestamp || signatures.length === 0) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signed = new TextEncoder().encode(timestamp + "." + payload);
  const digest = new Uint8Array(await crypto.subtle.sign("HMAC", key, signed));
  const expected = Array.from(digest).map((b) => b.toString(16).padStart(2, "0")).join("");
  return signatures.some((sig) => sig.length === expected.length && sig === expected);
}
const iso = (seconds: number | null | undefined) => seconds ? new Date(seconds * 1000).toISOString() : null;

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const secret = Deno.env.get("STRIPE_AUTOMATION_WEBHOOK_SECRET");
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret || !url || !serviceKey) return json({ error: "Webhook is not configured." }, 503);
  const raw = await req.text();
  const signature = req.headers.get("stripe-signature") || "";
  if (!await verifyStripeSignature(raw, signature, secret)) return json({ error: "Invalid Stripe signature." }, 400);

  let event: any;
  try { event = JSON.parse(raw); } catch { return json({ error: "Invalid JSON." }, 400); }
  if (!event?.id || !event?.type) return json({ error: "Invalid event." }, 400);
  const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const { error: insertError } = await supabase.from("kas_payment_events").insert({
    provider: "stripe", provider_event_id: event.id, event_type: event.type,
  });
  if (insertError && insertError.code !== "23505") {
    console.error("Could not record Stripe event", insertError.code);
    return json({ error: "Could not record event." }, 500);
  }
  if (insertError?.code === "23505") {
    const { data: existing, error } = await supabase.from("kas_payment_events")
      .select("processed_at").eq("provider", "stripe").eq("provider_event_id", event.id).maybeSingle();
    if (error) return json({ error: "Could not inspect event state." }, 500);
    if (existing?.processed_at) return json({ received: true, duplicate: true });
  }

  const obj = event.data?.object || {};
  try {
    if (event.type.startsWith("customer.subscription.")) {
      const userId = obj.metadata?.user_id;
      const planId = obj.metadata?.plan_id || "pro_monthly";
      if (!userId || !obj.id) throw new Error("Subscription metadata is missing user_id.");
      const allowed = new Set(["trialing", "active", "past_due", "canceled", "incomplete"]);
      const rawStatus = obj.status === "incomplete_expired" ? "expired" : obj.status;
      const status = allowed.has(rawStatus) || rawStatus === "expired" ? rawStatus : "incomplete";
      const row = {
        user_id: userId, plan_id: planId, provider: "stripe",
        provider_customer_id: typeof obj.customer === "string" ? obj.customer : obj.customer?.id || null,
        provider_subscription_id: obj.id, status,
        current_period_start: iso(obj.current_period_start),
        current_period_end: iso(obj.current_period_end),
        cancel_at_period_end: !!obj.cancel_at_period_end,
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase.from("kas_subscriptions").upsert(row, { onConflict: "provider,provider_subscription_id" });
      if (error) throw error;
    } else if (event.type === "invoice.paid" || event.type === "invoice.payment_failed") {
      const subId = typeof obj.subscription === "string" ? obj.subscription : obj.subscription?.id;
      if (subId) {
        const { error } = await supabase.from("kas_subscriptions")
          .update({ status: event.type === "invoice.paid" ? "active" : "past_due", updated_at: new Date().toISOString() })
          .eq("provider", "stripe").eq("provider_subscription_id", subId);
        if (error) throw error;
      }
    }
    const { error: markError } = await supabase.from("kas_payment_events")
      .update({ processed_at: new Date().toISOString() })
      .eq("provider", "stripe").eq("provider_event_id", event.id);
    if (markError) throw markError;
    return json({ received: true });
  } catch (error) {
    console.error("Stripe event processing failed", event.id, String(error));
    return json({ error: "Event processing failed; Stripe may retry." }, 500);
  }
});
