const ALLOWED_ORIGINS = new Set([
  "https://kavismart.com",
  "https://www.kavismart.com",
  "https://studio.kavismart.com",
  "https://market.kavismart.com",
]);

function response(body, status, origin) {
  const headers = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store, private",
    "x-content-type-options": "nosniff",
    "vary": "Origin",
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers["access-control-allow-origin"] = origin;
    headers["access-control-allow-headers"] = "authorization, apikey, content-type";
    headers["access-control-allow-methods"] = "GET, OPTIONS";
  }
  return new Response(JSON.stringify(body), { status, headers });
}

export async function onRequest({ request, env }) {
  const origin = request.headers.get("origin") || "";
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return response({ error: "Origin not allowed." }, 403, "");
  }
  if (request.method === "OPTIONS") {
    if (!origin || !ALLOWED_ORIGINS.has(origin)) return response({ error: "Origin not allowed." }, 403, "");
    return new Response(null, {
      status: 204,
      headers: {
        "access-control-allow-origin": origin,
        "access-control-allow-headers": "authorization, apikey, content-type",
        "access-control-allow-methods": "GET, OPTIONS",
        "access-control-max-age": "600",
        vary: "Origin",
      },
    });
  }
  if (request.method !== "GET") return response({ error: "Method not allowed." }, 405, origin);

  const supabaseUrl = env.SUPABASE_URL;
  const publishableKey = env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY;
  if (!supabaseUrl || !publishableKey) {
    return response({ error: "Authentication API is not configured." }, 503, origin);
  }
  const match = (request.headers.get("authorization") || "").match(/^Bearer\\s+(.+)$/i);
  if (!match) return response({ error: "Authentication required." }, 401, origin);

  let authResponse;
  try {
    authResponse = await fetch(supabaseUrl.replace(/\\/$/, "") + "/auth/v1/user", {
      headers: {
        apikey: publishableKey,
        authorization: "Bearer " + match[1],
      },
    });
  } catch {
    return response({ error: "Authentication service unavailable." }, 502, origin);
  }
  if (authResponse.status === 401 || authResponse.status === 403) {
    return response({ error: "Invalid or expired session." }, 401, origin);
  }
  if (!authResponse.ok) return response({ error: "Unable to verify session." }, 502, origin);

  const user = await authResponse.json();
  if (!user?.id) return response({ error: "Invalid authentication response." }, 502, origin);
  return response({
    authenticated: true,
    user: {
      id: user.id,
      email: user.email || null,
      email_confirmed_at: user.email_confirmed_at || null,
      created_at: user.created_at || null,
    },
  }, 200, origin);
}
