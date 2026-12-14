import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../functions/api/checkout.js", import.meta.url), "utf8");
const { onRequestPost } = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));
const baseEnv = {
  SITE_URL: "https://kavismart.com",
  STRIPE_SECRET_KEY: "sk_test_fixture_only",
  STRIPE_PRICE_V2: "price_test_v2",
};
const originalFetch = globalThis.fetch;
let calls = 0;
let stripeResponse = { ok: true, json: async () => ({ url: "https://checkout.stripe.com/c/pay/cs_test_fixture" }) };

async function invoke({ body = { productId: "v2" }, headers = {}, env = baseEnv, fetchImpl } = {}) {
  calls = 0;
  globalThis.fetch = async (...args) => {
    calls++;
    return (fetchImpl || (async () => new Response(JSON.stringify(await stripeResponse.json()), { status: stripeResponse.ok ? 200 : 400 } )))(...args);
  };
  const request = new Request("https://kavismart.com/api/checkout", {
    method: "POST",
    headers: { origin: "https://kavismart.com", "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  try {
    const response = await onRequestPost({ request, env });
    return { response, data: await response.json(), calls };
  } finally {
    globalThis.fetch = originalFetch;
  }
}

try {
  let r = await invoke({ env: { ...baseEnv, STRIPE_SECRET_KEY: "" } });
  assert.equal(r.response.status, 503);
  assert.equal(r.calls, 0);

  r = await invoke({ headers: { origin: "https://attacker.example" } });
  assert.equal(r.response.status, 403);
  assert.equal(r.calls, 0);

  r = await invoke({ headers: { "content-type": "text/plain" } });
  assert.equal(r.response.status, 415);
  assert.equal(r.calls, 0);

  r = await invoke({ body: "not-json" });
  assert.equal(r.response.status, 400);
  assert.equal(r.calls, 0);

  r = await invoke({ body: "x".repeat(2100) });
  assert.equal(r.response.status, 413);
  assert.equal(r.calls, 0);

  r = await invoke({ body: { productId: "not-a-product" } });
  assert.equal(r.response.status, 400);
  assert.equal(r.calls, 0);

  r = await invoke({ env: { ...baseEnv, STRIPE_PRICE_V2: "not-a-price" } });
  assert.equal(r.response.status, 400);
  assert.equal(r.calls, 0);

  r = await invoke();
  assert.equal(r.response.status, 200);
  assert.equal(r.data.url, "https://checkout.stripe.com/c/pay/cs_test_fixture");
  assert.equal(r.calls, 1);
  assert.equal(r.response.headers.get("cache-control"), "no-store, private");

  r = await invoke({ fetchImpl: async () => new Response(JSON.stringify({ url: "https://evil.example/steal" }), { status: 200 }) });
  assert.equal(r.response.status, 502);

  r = await invoke({ fetchImpl: async () => { throw new Error("network failure"); } });
  assert.equal(r.response.status, 502);

  console.log("PASS checkout rejects missing configuration");
  console.log("PASS checkout enforces same-site request origin");
  console.log("PASS checkout enforces JSON content type and bounded body size");
  console.log("PASS checkout rejects malformed JSON, unknown products and invalid price IDs");
  console.log("PASS checkout returns only verified Stripe Checkout URLs");
  console.log("PASS checkout fails closed on upstream errors");
} finally {
  globalThis.fetch = originalFetch;
}
