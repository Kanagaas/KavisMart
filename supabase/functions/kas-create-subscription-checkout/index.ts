import { createClient } from "npm:@supabase/supabase-js@2";
const ALLOWED_ORIGINS = new Set(["https://automation.kavismart.com"]);
const cors = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const json = (body: unknown, status = 200, origin = "https://automation.kavismart.com") =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "";
  if (!ALLOWED_ORIGINS.has(origin)) return json({ error: "Origin not allowed." }, 403);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  if (!supabaseUrl || !serviceKey || !stripeKey || !stripeKey.startsWith("sk_test_")) {
    return json({ error: "Test checkout is not configured." }, 503, origin);
  }
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "Sign in before checkout." }, 401, origin);

  const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await supabase.auth.getUser(token);
  if (authError || !authData.user) return json({ error: "Invalid session." }, 401, origin);

  const { data: plan, error: planError } = await supabase.from("kas_plans")
    .select("id,name,price_minor,currency,stripe_price_id,active")
    .eq("id", "pro_monthly").eq("active", true).single();
  if (planError || !plan?.stripe_price_id || plan.currency !== "INR" || plan.price_minor !== 99900) {
    return json({ error: "Pro monthly test price is not configured." }, 409, origin);
  }

  const params = new URLSearchParams();
  params.set("mode", "subscription");
  params.set("success_url", origin + "/?subscription=success&session_id={CHECKOUT_SESSION_ID}");
  params.set("cancel_url", origin + "/?subscription=cancelled");
  params.set("client_reference_id", authData.user.id);
  if (authData.user.email) params.set("customer_email", authData.user.email);
  params.set("line_items[0][price]", plan.stripe_price_id);
  params.set("line_items[0][quantity]", "1");
  params.set("metadata[user_id]", authData.user.id);
  params.set("metadata[plan_id]", plan.id);
  params.set("metadata[app]", "kavismart-automation-studio");
  params.set("subscription_data[metadata][user_id]", authData.user.id);
  params.set("subscription_data[metadata][plan_id]", plan.id);
  params.set("subscription_data[metadata][app]", "kavismart-automation-studio");

  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: "Bearer " + stripeKey, "Content-Type": "application/x-www-form-urlencoded" },
    body: params,
  });
  const data = await response.json();
  if (!response.ok || !data.url) {
    console.error("Automation Stripe Checkout failed", data?.error?.type || response.status);
    return json({ error: "Unable to start subscription checkout." }, 502, origin);
  }
  return json({ url: data.url, session_id: data.id, mode: "test" }, 200, origin);
});
