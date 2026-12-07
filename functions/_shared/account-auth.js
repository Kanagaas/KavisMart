export async function requireCustomer(request, env) {
  const json = (body, status) => new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff" }
  });
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const base = (env.SUPABASE_URL || "").replace(/\/$/, "");
  const apiKey = env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !apiKey || !token) return { response: json({ error: "Sign in to access your purchases." }, 401) };
  let response;
  try {
    response = await fetch(base + "/auth/v1/user", {
      headers: { apikey: apiKey, authorization: "Bearer " + token }
    });
  } catch {
    return { response: json({ error: "Account verification is temporarily unavailable." }, 503) };
  }
  if (!response.ok) return { response: json({ error: "Your session has expired. Sign in again." }, 401) };
  const user = await response.json().catch(() => null);
  if (!user?.id || !user?.email) return { response: json({ error: "A verified customer account is required." }, 403) };
  if (!user.email_confirmed_at) return { response: json({ error: "Confirm your email address before accessing downloads." }, 403) };
  return { user };
}

export function privateJson(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "private, no-store", "x-content-type-options": "nosniff" }
  });
}
