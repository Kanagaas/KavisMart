import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const base = process.env.APP_BASE_URL || "http://127.0.0.1:8788";
const endpoint = new URL("/api/me", base);
// Deterministic non-secret fixtures keep mocked auth tests independent of CI secrets.
const env = {
  SUPABASE_URL: process.env.SUPABASE_URL || "https://supabase.example.test",
  SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY || "sb_publishable_test_fixture",
};
const mockUser = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "creator@example.test",
  email_confirmed_at: "2026-01-01T00:00:00Z",
  created_at: "2026-01-01T00:00:00Z",
};
const originalFetch = globalThis.fetch;

async function invoke(request, overrides = {}) {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    if (overrides.fetch) return overrides.fetch(url, options);
    return new Response(JSON.stringify(mockUser), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const source = await readFile(new URL("../functions/api/me.js", import.meta.url), "utf8");
    const { onRequest } = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));
    const response = await onRequest({ request, env: overrides.env || env });
    return { response, calls };
  } finally {
    globalThis.fetch = originalFetch;
  }
}

try {
  let result = await invoke(new Request(endpoint));
  assert.equal(result.response.status, 401, "missing bearer token must be rejected");
  assert.equal(result.calls.length, 0, "missing token must not call Supabase");

  result = await invoke(new Request(endpoint, {
    headers: { authorization: "Bearer invalid-token", origin: "https://kavismart.com" },
  }), { fetch: async () => new Response(JSON.stringify({ message: "invalid token" }), { status: 401 }) });
  assert.equal(result.response.status, 401, "invalid session must be rejected");

  result = await invoke(new Request(endpoint, {
    headers: { authorization: "Bearer test-access-token", origin: "https://kavismart.com" },
  }));
  assert.equal(result.response.status, 200, "valid session must be accepted");
  const body = await result.response.json();
  assert.equal(body.authenticated, true);
  assert.equal(body.user.id, mockUser.id);
  assert.equal(body.user.email, mockUser.email);
  assert.equal("app_metadata" in body.user, false, "private metadata must not be returned");
  assert.equal(result.calls.length, 1);
  assert.match(result.calls[0].url, /\/auth\/v1\/user$/);
  assert.equal(result.calls[0].options.headers.apikey, env.SUPABASE_PUBLISHABLE_KEY);
  assert.equal(result.calls[0].options.headers.authorization, "Bearer test-access-token");
  assert.equal(result.response.headers.get("cache-control"), "no-store, private");
  assert.equal(result.response.headers.get("access-control-allow-origin"), "https://kavismart.com");

  result = await invoke(new Request(endpoint, {
    headers: { authorization: "Bearer token", origin: "https://evil.example" },
  }));
  assert.equal(result.response.status, 403, "untrusted browser origin must be rejected");
  assert.equal(result.calls.length, 0, "untrusted origin must not call Supabase");

  result = await invoke(new Request(endpoint, {
    headers: { authorization: "Bearer test-access-token" },
  }), { env: {} });
  assert.equal(result.response.status, 503, "missing public configuration must fail closed after token presence is established");

  console.log("PASS /api/me rejects missing and invalid sessions");
  console.log("PASS /api/me returns minimal verified user fields");
  console.log("PASS /api/me uses only the publishable key");
  console.log("PASS /api/me blocks untrusted origins and disables caching");
  console.log("PASS /api/me fails closed when configuration is missing");
} finally {
  globalThis.fetch = originalFetch;
}
