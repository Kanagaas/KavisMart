function text(body, status = 200) {
  return new Response(body, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store, private", "x-content-type-options": "nosniff" }
  });
}

function fromBase64(value) {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function toBase64(value) {
  let binary = "";
  for (const byte of new Uint8Array(value)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function encryptToken(tokenSet, keyBase64) {
  const rawKey = fromBase64(keyBase64);
  if (rawKey.length !== 32) throw new Error("Invalid encryption key.");
  const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(tokenSet)));
  return JSON.stringify({ v: 1, iv: toBase64(iv), ciphertext: toBase64(ciphertext) });
}

export async function onRequestGet({ request, env }) {
  if (!env.ETSY_API_KEYSTRING || !env.ETSY_REDIRECT_URI || !env.SITE_URL ||
      !env.MARKETPLACE_OAUTH_KV || !env.MARKETPLACE_TOKEN_ENCRYPTION_KEY) {
    return text("Etsy connection is not configured in this environment.", 503);
  }

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");
  if (oauthError) return text("Etsy authorization was not completed. Return to KavisMart and try again.", 400);
  if (!code || !state) return text("Missing Etsy authorization response.", 400);

  const stateKey = "etsy-oauth-state:" + state;
  const stored = await env.MARKETPLACE_OAUTH_KV.get(stateKey);
  if (!stored) return text("This Etsy connection request expired. Start again from KavisMart.", 400);

  let stateData;
  try { stateData = JSON.parse(stored); } catch { return text("Invalid connection state.", 400); }
  if (!stateData.userId || !stateData.verifier || Date.now() - Number(stateData.createdAt) > 600000) {
    await env.MARKETPLACE_OAUTH_KV.delete(stateKey);
    return text("This Etsy connection request expired. Start again from KavisMart.", 400);
  }

  const form = new URLSearchParams();
  form.set("grant_type", "authorization_code");
  form.set("client_id", env.ETSY_API_KEYSTRING);
  form.set("redirect_uri", env.ETSY_REDIRECT_URI);
  form.set("code", code);
  form.set("code_verifier", stateData.verifier);

  const tokenResponse = await fetch("https://api.etsy.com/v3/public/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: form
  });
  const tokenSet = await tokenResponse.json().catch(() => ({}));
  await env.MARKETPLACE_OAUTH_KV.delete(stateKey);
  if (!tokenResponse.ok || !tokenSet.access_token || !tokenSet.refresh_token) {
    return text("Etsy authorization could not be completed. Check the app configuration and try again.", 502);
  }

  try {
    const encrypted = await encryptToken({
      access_token: tokenSet.access_token,
      refresh_token: tokenSet.refresh_token,
      expires_in: Number(tokenSet.expires_in || 3600),
      created_at: Date.now(),
      token_type: tokenSet.token_type || "Bearer"
    }, env.MARKETPLACE_TOKEN_ENCRYPTION_KEY);

    await env.MARKETPLACE_OAUTH_KV.put(
      "etsy-token:" + stateData.userId,
      encrypted,
      { expirationTtl: 60 * 60 * 24 * 90 }
    );
  } catch {
    return text("Etsy authorized, but secure token storage failed. Revoke the app access and contact support.", 500);
  }

  return Response.redirect(new URL("/marketplaces/connected.html?channel=etsy", env.SITE_URL).toString(), 303);
}
