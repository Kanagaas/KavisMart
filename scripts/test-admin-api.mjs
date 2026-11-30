import fs from "node:fs/promises";
import assert from "node:assert/strict";

const source = await fs.readFile("functions/api/automation-admin.js", "utf8");
const moduleUrl = "data:text/javascript;base64," + Buffer.from(source).toString("base64");
const { onRequest } = await import(moduleUrl);

const origin = "https://preview-kavismart.pages.dev";
const env = {
  ADMIN_ALLOWED_ORIGIN: origin,
  SUPABASE_URL: "https://project-ref.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test_only",
  SUPABASE_SERVICE_ROLE_KEY: "server-secret-test-only",
};
let userRole = "admin";
let authCalls = 0;
let serviceCalls = 0;
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(String(input));
  if (url.pathname.endsWith("/auth/v1/user")) {
    authCalls++;
    assert.equal(init.headers.apikey, env.SUPABASE_PUBLISHABLE_KEY);
    assert.equal(init.headers.authorization, "Bearer test-token");
    return Response.json({ id: "user-1", email: "admin@example.test", app_metadata: { role: userRole } });
  }
  serviceCalls++;
  assert.equal(init.headers.apikey, env.SUPABASE_SERVICE_ROLE_KEY);
  assert.equal(init.headers.authorization, "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY);
  if (init.method === "HEAD") {
    const count = url.pathname.endsWith("/kas_commands") ? 7 :
      url.pathname.endsWith("/kas_plans") ? 2 :
      url.pathname.endsWith("/kas_subscriptions") ? 3 : 4;
    return new Response(null, { status: 200, headers: { "content-range": "0-0/" + count } });
  }
  if (url.pathname.endsWith("/kas_subscriptions")) {
    return Response.json([{ plan_id: "pro_monthly", provider: "stripe", status: "active" }]);
  }
  if (url.pathname.endsWith("/kas_payment_events")) {
    return Response.json([{ provider: "stripe", event_type: "invoice.paid" }]);
  }
  throw new Error("Unexpected endpoint " + url.pathname);
};

const call = (headers = {}) => onRequest({
  request: new Request("https://preview-kavismart.pages.dev/api/automation-admin", { headers }),
  env,
});

let response = await onRequest({
  request: new Request("https://preview-kavismart.pages.dev/api/automation-admin", {
    headers: { origin: "https://untrusted.example", authorization: "Bearer test-token" },
  }),
  env,
});
assert.equal(response.status, 403, "reject unapproved origin");

response = await call({ origin });
assert.equal(response.status, 401, "require bearer token");

userRole = "user";
response = await call({ origin, authorization: "Bearer test-token" });
assert.equal(response.status, 403, "reject authenticated non-admin");
assert.equal(authCalls, 1, "only non-admin request reaches auth validation");

userRole = "admin";
response = await call({ origin, authorization: "Bearer test-token" });
assert.equal(response.status, 200, "allow trusted administrator");
const result = await response.json();
assert.equal(result.administrator, "admin@example.test");
assert.deepEqual(result.metrics.map(x => x.value), [7, 2, 3, 4]);
assert.equal(result.subscriptions.length, 1);
assert.equal(result.events.length, 1);
assert.equal(JSON.stringify(result).includes("server-secret-test-only"), false, "never return server key");
assert.equal(response.headers.get("cache-control"), "no-store");
assert.equal(response.headers.get("access-control-allow-origin"), origin);
assert.equal(serviceCalls, 6, "admin data queries use server-side service key");

console.log("PASS admin API origin, authentication, authorization, data access, and response tests");
