import { createClient } from "npm:@supabase/supabase-js@2";

const json = (body: unknown, status = 200, origin = "") =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "authorization, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin",
    },
  });

Deno.serve(async (req) => {
  const allowed = (Deno.env.get("PDF_STUDIO_ALLOWED_ORIGINS") || "")
    .split(",").map((v) => v.trim()).filter(Boolean);
  const origin = req.headers.get("origin") || "";
  if (!origin || !allowed.includes(origin)) return json({ error: "Origin not allowed." }, 403);
  if (req.method === "OPTIONS") return new Response("ok", {
    headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "authorization, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin",
    },
  });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const stripeKey = Deno.env.get("STRIPE_PDF_STUDIO_SECRET_KEY");
  if (!supabaseUrl || !serviceKey || !stripeKey || !stripeKey.startsWith("sk_test_")) {
    return json({ error: "PDF Studio TEST checkout is not configured." }, 503, origin);
  }

  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "Sign in before checkout." }, 401, origin);
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await supabase.auth.getUser(token);
  if (authError || !authData.user) return json({ error: "Invalid session." }, 401, origin);

  const { data: plan, error: planError } = await supabase.from("pdf_studio_plans")
    .select("plan_key,currency,amount_minor,stripe_price_id,active")
    .eq("plan_key", "pro_monthly").eq("active", true).single();
  if (planError || !plan?.stripe_price_id || plan.currency !== "INR" || plan.amount_minor !== 49900) {
    return json({ error: "PDF Studio Pro TEST price is not configured." }, 409, origin);
  }

  // Verify the configured Price at Stripe, rather than trusting a database string.
  const priceResponse = await fetch("https://api.stripe.com/v1/prices/" + encodeURIComponent(plan.stripe_price_id), {
    headers: { Authorization: "Bearer " + stripeKey },
  });
  const price = await priceResponse.json();
  if (!priceResponse.ok || !price.active || price.livemode !== false ||
      price.currency !== "inr" || price.unit_amount !== 49900 ||
      price.recurring?.interval !== "month") {
    console.error("PDF Studio Stripe Price validation failed", priceResponse.status);
    return json({ error: "The configured Stripe TEST price does not match ₹499/month." }, 409, origin);
  }

  const params = new URLSearchParams();
  params.set("mode", "subscription");
  params.set("success_url", origin + "/?checkout=success&session_id={CHECKOUT_SESSION_ID}");
  params.set("cancel_url", origin + "/?checkout=cancelled");
  params.set("client_reference_id", authData.user.id);
  if (authData.user.email) params.set("customer_email", authData.user.email);
  params.set("line_items[0][price]", plan.stripe_price_id);
  params.set("line_items[0][quantity]", "1");
  params.set("metadata[user_id]", authData.user.id);
  params.set("metadata[plan_key]", "pro_monthly");
  params.set("metadata[app]", "kavismart-pdf-studio");
  params.set("subscription_data[metadata][user_id]", authData.user.id);
  params.set("subscription_data[metadata][plan_key]", "pro_monthly");
  params.set("subscription_data[metadata][app]", "kavismart-pdf-studio");

  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: "Bearer " + stripeKey, "Content-Type": "application/x-www-form-urlencoded" },
    body: params,
  });
  const session = await response.json();
  if (!response.ok || !session.url || session.livemode !== false) {
    console.error("PDF Studio TEST Checkout creation failed", response.status);
    return json({ error: "Unable to start PDF Studio TEST checkout." }, 502, origin);
  }
  return json({ url: session.url, session_id: session.id, mode: "test" }, 200, origin);
});
