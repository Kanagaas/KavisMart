import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const [headers, analytics, privacy, contact, homepage, products, marketplace, checkout] = await Promise.all([
  read("_headers"), read("scripts/kavismart-analytics.js"), read("privacy.html"),
  read("contact.html"), read("index.html"), read("products.html"),
  read("marketplace.html"), read("functions/api/checkout.js")
]);

for (const [label, ok] of [
  ["security headers include CSP", /Content-Security-Policy:/i.test(headers)],
  ["security headers deny framing and object embeds", /frame-ancestors 'none'/i.test(headers) && /object-src 'none'/i.test(headers)],
  ["security headers include nosniff and referrer policy", /X-Content-Type-Options:\s*nosniff/i.test(headers) && /Referrer-Policy:/i.test(headers)],
  ["HTML responses are not cached", /\/\*\.html[\s\S]*?no-store/i.test(headers)],
  ["CSS and JavaScript have bounded revalidation caching", /\/\*\.css[\s\S]*?max-age=3600/i.test(headers) && /\/\*\.js[\s\S]*?max-age=3600/i.test(headers)],
  ["analytics integration is included on key conversion pages", [homepage, products, marketplace, contact].every(page => page.includes("/scripts/kavismart-analytics.js"))],
  ["analytics remains disabled until a valid measurement ID is configured", analytics.includes('if (!/^G-[A-Z0-9]{6,20}$/.test(measurementId)) return;') && /content=""/.test(homepage)],
  ["analytics consent is stored locally and rejects are respected", /localStorage\.getItem\(storageKey\)/.test(analytics) && /consent !== "denied"/.test(analytics)],
  ["ad storage and personalisation remain denied", /ad_storage:\s*"denied"/.test(analytics) && /ad_personalization:\s*"denied"/.test(analytics)],
  ["conversion events cover checkout, enquiries and creator tools", /checkout_start/.test(analytics) && /plan_enquiry_click/.test(analytics) && /free_tool_open/.test(analytics)],
  ["contact form includes campaign attribution only in the prepared email", /utm_source/.test(contact) && /km:enquiry-prepared/.test(contact)],
  ["privacy policy explains optional consent-gated analytics", /optional analytics/i.test(privacy) && /choose Allow/i.test(privacy)],
  ["checkout constrains configured site origins", /function validSiteUrl/.test(checkout) && /allowedRequestOrigin/.test(checkout)],
  ["checkout validates request size and content type", /MAX_BODY_BYTES/.test(checkout) && /application\/json/.test(checkout)],
  ["checkout validates Stripe redirect host", /checkout\.stripe\.com/.test(checkout)]
]) {
  console.log((ok ? "PASS " : "FAIL ") + label);
  assert.ok(ok, label);
}

for (const [label, source] of [
  ["analytics JavaScript", analytics],
  ["checkout endpoint JavaScript", checkout],
  ["contact inline JavaScript", contact.split("<script>").slice(1).map(x => x.split("</script>")[0]).join("\n")],
  ["marketplace inline JavaScript", marketplace.split("<script>").slice(1).map(x => x.split("</script>")[0]).join("\n")]
]) {
  const result = spawnSync(process.execPath, ["--input-type=module", "--check"], { input: source, encoding: "utf8" });
  console.log((result.status === 0 ? "PASS " : "FAIL ") + label + " syntax");
  if (result.status !== 0) throw new Error(result.stderr || label + " syntax failed");
}
console.log("PASS phases 5–8 static acceptance checks");
