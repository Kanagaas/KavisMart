const allowedOrigins = (env) => new Set(["https://automation.kavismart.com", env.ADMIN_ALLOWED_ORIGIN].filter(Boolean));
const json = (body, status = 200, origin = "https://automation.kavismart.com") =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
      "access-control-allow-origin": origin,
      "access-control-allow-headers": "authorization, apikey, content-type",
      "access-control-allow-methods": "GET, OPTIONS",
      "vary": "Origin",
      "x-content-type-options": "nosniff",
    },
  });

async function rest(env, table, query, method = "GET") {
  const response = await fetch(
    env.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/" + table + "?" + query,
    {
      method,
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY,
        "content-type": "application/json",
        prefer: "count=exact",
      },
    },
  );
  if (!response.ok) throw new Error("Admin data query failed: " + table + " (" + response.status + ")");
  const range = response.headers.get("content-range") || "";
  const total = Number(range.split("/").pop());
  const data = method === "HEAD" ? null : await response.json();
  return { count: Number.isFinite(total) ? total : null, data };
}

export async function onRequest({ request, env }) {
  const origin = request.headers.get("origin") || "";
  if (!allowedOrigins(env).has(origin)) return json({ error: "Origin not allowed." }, 403, origin || "https://automation.kavismart.com");
  if (request.method === "OPTIONS") return new Response(null, {
    status: 204,
    headers: {
      "access-control-allow-origin": origin,
      "access-control-allow-headers": "authorization, apikey, content-type",
      "access-control-allow-methods": "GET, OPTIONS",
      "access-control-max-age": "600",
      vary: "Origin",
    },
  });
  if (request.method !== "GET") return json({ error: "Method not allowed." }, 405);

  const supabaseUrl = env.SUPABASE_URL;
  const publishableKey = env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY;
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !publishableKey || !serviceKey) {
    return json({ error: "Admin API environment is incomplete." }, 503, origin);
  }
  const match = (request.headers.get("authorization") || "").match(/^Bearer\s+(.+)$/i);
  if (!match) return json({ error: "Authentication required." }, 401, origin);

  const authResponse = await fetch(supabaseUrl.replace(/\/$/, "") + "/auth/v1/user", {
    headers: { apikey: publishableKey, authorization: "Bearer " + match[1] },
  });
  if (!authResponse.ok) return json({ error: "Invalid session." }, 401, origin);
  const user = await authResponse.json();
  if (user?.app_metadata?.role !== "admin") {
    return json({ error: "Administrator access required." }, 403, origin);
  }

  try {
    const [commands, plans, subscriptions, processed, recentSubs, recentEvents] = await Promise.all([
      rest(env, "kas_commands", "select=id&published=eq.true", "HEAD"),
      rest(env, "kas_plans", "select=id&active=eq.true", "HEAD"),
      rest(env, "kas_subscriptions", "select=id", "HEAD"),
      rest(env, "kas_payment_events", "select=id&processed_at=not.is.null", "HEAD"),
      rest(env, "kas_subscriptions", "select=plan_id,provider,status,current_period_end,created_at&order=created_at.desc&limit=10"),
      rest(env, "kas_payment_events", "select=provider,event_type,processed_at,created_at&order=created_at.desc&limit=10"),
    ]);
    return json({
      administrator: user.email || user.id,
      metrics: [
        { name: "Published commands", value: commands.count },
        { name: "Active plans", value: plans.count },
        { name: "Subscriptions", value: subscriptions.count },
        { name: "Processed events", value: processed.count },
      ],
      subscriptions: recentSubs.data || [],
      events: recentEvents.data || [],
    }, 200, origin);
  } catch (error) {
    console.error("Automation admin summary failed", String(error));
    return json({ error: "Unable to load administrator metrics." }, 502, origin);
  }
}
