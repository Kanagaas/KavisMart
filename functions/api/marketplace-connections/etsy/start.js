function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store, private", "x-content-type-options": "nosniff" }
  });
}

function base64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function sha256Base64Url(value) {
  return base64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}

async function getUser(request, env) {
  const authorization = request.headers.get("authorization") || "";
  if (!authorization.startsWith("Bearer ")) return null;
  const response = await fetch(new URL("/auth/v1/user", env.SUPABASE_URL), {
    headers: { apikey: env.SUPABASE_ANON_KEY, authorization }
  });
  if (!response.ok) return null;
  const user = await response.json();
  return user && typeof user.id === "string" ? user : null;
}

export async function onRequestPost({ request, env }) {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.ETSY_API_KEYSTRING ||
      !env.ETSY_REDIRECT_URI || !env.SITE_URL || !env.MARKETPLACE_OAUTH_KV) {
    return json({ error: "Etsy OAuth is not configured for this environment." }, 503);
  }

  const origin = request.headers.get("origin") || "";
  if (origin !== new URL(env.SITE_URL).origin) return json({ error: "Origin not allowed." }, 403);

  const user = await getUser(request, env);
  if (!user) return json({ error: "Sign in to KavisMart before connecting Etsy." }, 401);

  const state = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(48)));
  const challenge = await sha256Base64Url(verifier);
  await env.MARKETPLACE_OAUTH_KV.put(
    "etsy-oauth-state:" + state,
    JSON.stringify({ userId: user.id, verifier, createdAt: Date.now() }),
    { expirationTtl: 600 }
  );

  const authUrl = new URL("https://www.etsy.com/oauth/connect");
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("redirect_uri", env.ETSY_REDIRECT_URI);
  authUrl.searchParams.set("scope", "listings_r listings_w shops_r transactions_r");
  authUrl.searchParams.set("client_id", env.ETSY_API_KEYSTRING);
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", challenge);
  authUrl.searchParams.set("code_challenge_method", "S256");

  return json({ authorizationUrl: authUrl.toString() });
}
