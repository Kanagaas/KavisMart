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
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const digest = new Uint8Array(await crypto.subtle.sign(
    "HMAC", key, new TextEncoder().encode(timestamp + "." + payload),
  ));
  const expected = Array.from(digest).map((b) => b.toString(16).padStart(2, "0")).join("");
  return signatures.some((sig) => sig.length === expected.length && sig === expected);
}
const iso = (seconds: number | null | undefined) =>
  seconds ? new Date(seconds * 1000).toISOString() : null;

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const secret = Deno.env.get("STRIPE_PDF_STUDIO_WEBHOOK_SECRET");
  const stripeKey = Deno.env.get("STRIPE_PDF_STUDIO_SECRET_KEY");
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret || !stripeKey?.startsWith("sk_test_") || !url || !serviceKey) {
    return json({ error: "PDF Studio TEST webhook is not configured." }, 503);
  }

  const raw = await req.text();
  if (!await verifyStripeSignature(raw, req.headers.get("stripe-signature") || "", secret)) {
    return json({ error: "Invalid Stripe signature." }, 400);
  }

  let event: any;
  try { event = JSON.parse(raw); } catch { return json({ error: "Invalid JSON." }, 400); }
  if (!event?.id || !event?.type || event.livemode !== false) {
    return json({ error: "Only valid Stripe TEST events are accepted." }, 400);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { error: insertError } = await supabase.from("pdf_studio_payment_events").insert({
    stripe_event_id: event.id, event_type: event.type,
  });
  if (insertError) {
    if (insertError.code !== "23505") {
      console.error("PDF Studio event insert failed", insertError.code);
      return json({ error: "Could not record event." }, 500);
    }
    const { data: prior, error } = await supabase.from("pdf_studio_payment_events")
      .select("processed_at").eq("stripe_event_id", event.id).maybeSingle();
    if (error) return json({ error: "Could not inspect event state." }, 500);
    if (prior?.processed_at) return json({ received: true, duplicate: true });
    // Another delivery may still be processing, or a previous attempt failed.
    // Ask Stripe to retry rather than risk concurrent side effects.
    return json({ error: "Event is already recorded but not yet completed; retry later." }, 500);
  }

  const markProcessed = async () => {
    const { error } = await supabase.from("pdf_studio_payment_events")
      .update({ processed_at: new Date().toISOString(), processing_error: null })
      .eq("stripe_event_id", event.id);
    if (error) throw error;
  };
  const markFailed = async (message: string) => {
    await supabase.from("pdf_studio_payment_events")
      .update({ processing_error: message.slice(0, 500) })
      .eq("stripe_event_id", event.id);
  };

  try {
    const obj = event.data?.object || {};
    const subscriptionId = event.type.startsWith("customer.subscription.")
      ? obj.id
      : (typeof obj.subscription === "string" ? obj.subscription : obj.subscription?.id);

    if (subscriptionId && (
      event.type.startsWith("customer.subscription.") ||
      event.type === "invoice.paid" ||
      event.type === "invoice.payment_failed"
    )) {
      const stripeResponse = await fetch(
        "https://api.stripe.com/v1/subscriptions/" + encodeURIComponent(subscriptionId),
        { headers: { Authorization: "Bearer " + stripeKey } },
      );
      const subscription = await stripeResponse.json();
      if (!stripeResponse.ok || subscription.livemode !== false) {
        throw new Error("Could not verify PDF Studio TEST subscription with Stripe.");
      }

      if (subscription.metadata?.app !== "kavismart-pdf-studio") {
        await markProcessed();
        return json({ received: true, ignored: "not_pdf_studio" });
      }
      const userId = subscription.metadata?.user_id;
      if (!userId || subscription.metadata?.plan_key !== "pro_monthly") {
        throw new Error("PDF Studio subscription metadata is incomplete.");
      }

      const status = event.type === "customer.subscription.deleted"
        ? "canceled"
        : subscription.status;
      const allowed = new Set(["active", "trialing", "past_due", "canceled", "incomplete", "unpaid"]);
      if (!allowed.has(status)) throw new Error("Unexpected Stripe subscription status.");

      const subRow = {
        user_id: userId,
        plan_key: "pro_monthly",
        provider: "stripe",
        stripe_customer_id: typeof subscription.customer === "string"
          ? subscription.customer : subscription.customer?.id || null,
        stripe_subscription_id: subscription.id,
        status,
        current_period_start: iso(subscription.current_period_start),
        current_period_end: iso(subscription.current_period_end),
        cancel_at_period_end: !!subscription.cancel_at_period_end,
        updated_at: new Date().toISOString(),
      };
      const { data: savedSub, error: upsertError } = await supabase.from("pdf_studio_subscriptions")
        .upsert(subRow, { onConflict: "stripe_subscription_id" })
        .select("id,user_id")
        .single();
      if (upsertError || !savedSub) throw upsertError || new Error("Subscription was not saved.");

      if (event.type === "invoice.paid") {
        const invoiceId = obj.id;
        const line = (obj.lines?.data || []).find((item: any) =>
          item.type === "subscription" || item.parent?.type === "subscription_item_details"
        );
        const periodStart = line?.period?.start ?? subscription.current_period_start;
        const periodEnd = line?.period?.end ?? subscription.current_period_end;
        if (!invoiceId || !periodStart || !periodEnd || periodEnd <= periodStart) {
          throw new Error("Paid invoice billing period could not be verified.");
        }
        const { error: grantError } = await supabase.rpc("pdf_studio_grant_period_credits", {
          p_user_id: userId,
          p_stripe_subscription_id: subscription.id,
          p_stripe_invoice_id: invoiceId,
          p_period_start: iso(periodStart),
          p_period_end: iso(periodEnd),
        });
        if (grantError) throw grantError;
      }

      // invoice.payment_failed only records past_due; it never grants credits.
      if (event.type === "invoice.payment_failed" && subscription.status === "active") {
        const { error } = await supabase.from("pdf_studio_subscriptions")
          .update({ status: "past_due", updated_at: new Date().toISOString() })
          .eq("stripe_subscription_id", subscription.id);
        if (error) throw error;
      }
    }

    await markProcessed();
    return json({ received: true });
  } catch (error) {
    const message = String(error);
    console.error("PDF Studio webhook processing failed", event.id, message);
    await markFailed(message);
    return json({ error: "Event processing failed; Stripe may retry." }, 500);
  }
});
