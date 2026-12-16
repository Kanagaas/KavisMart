import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const checkout = await read("functions/api/ebook-checkout.js");
const webhook = await read("functions/api/stripe-webhook.js");
const download = await read("functions/download.js");
const migration = await read("supabase/migrations/202612170001_premium_ebook_orders.sql");
const page = await read("premium-ebooks.html");
const client = await read("premium-ebooks.js");

for (let i = 1; i <= 10; i++) {
  const id = "ebook_" + String(i).padStart(2, "0");
  const env = "STRIPE_PRICE_EBOOK_" + String(i).padStart(2, "0");
  assert.ok(checkout.includes(id) && checkout.includes(env), "checkout allowlist missing " + id);
  assert.ok(webhook.includes(id), "webhook label missing " + id);
  assert.ok(download.includes(id), "download allowlist missing " + id);
  assert.ok(migration.includes("'" + id + "'"), "database constraint missing " + id);
  assert.ok(page.includes('data-product="' + id + '"'), "catalogue card missing " + id);
}
for (const source of [checkout, webhook, download, migration, page, client]) {
  assert.ok(source.length > 0, "integration source unexpectedly empty");
}
assert.ok(checkout.includes("env[priceEnv]"), "Stripe Price IDs must be server environment values");
assert.ok(checkout.includes('form.set("metadata[product_id]", productId)'), "checkout metadata missing");
assert.ok(webhook.includes("session?.payment_status!==\"paid\""), "webhook must require paid status");
assert.ok(webhook.includes("safeEqual(s,expected)"), "webhook signature verification missing");
assert.ok(download.includes("safeEqual(supplied,expected)"), "download HMAC verification missing");
assert.ok(download.includes("order.paid_at"), "download must verify a paid order");
assert.ok(download.includes("order.expires_at"), "download must enforce expiry");
assert.ok(page.includes('data-product="ebook_bundle"'), "complete bundle offer missing");
assert.ok(webhook.includes("ebook_bundle") && download.includes("ebook_bundle"), "bundle delivery mapping missing");
assert.ok(!client.includes("STRIPE_SECRET_KEY"), "Stripe secret must never appear in browser code");
console.log("Premium ebook integration static checks passed: 10 products + bundle, checkout allowlist, signed webhook, paid/expiring downloads.");
