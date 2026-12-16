function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store, private", "x-content-type-options": "nosniff" }
  });
}

export async function onRequestGet({ request, env }) {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.MARKETPLACE_OAUTH_KV) {
    return json({ error: "Marketplace connection status is not configured." }, 503);
  }
  const authorization = request.headers.get("authorization") || "";
  if (!authorization.startsWith("Bearer ")) return json({ error: "Sign in required." }, 401);
  const userResponse = await fetch(new URL("/auth/v1/user", env.SUPABASE_URL), {
    headers: { apikey: env.SUPABASE_ANON_KEY, authorization }
  });
  if (!userResponse.ok) return json({ error: "Sign in required." }, 401);
  const user = await userResponse.json();
  if (!user?.id) return json({ error: "Sign in required." }, 401);
  const encryptedToken = await env.MARKETPLACE_OAUTH_KV.get("etsy-token:" + user.id);
  return json({ channel: "etsy", connected: Boolean(encryptedToken), mode: "oauth", tokenExposed: false });
}
