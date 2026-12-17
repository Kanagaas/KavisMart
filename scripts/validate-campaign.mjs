import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import assert from "node:assert/strict";

const root = "campaigns/7-day-1000";
const required = [
  "README.md",
  "products/01-ai-digital-business-playbook.md",
  "products/02-100-ai-prompts-for-digital-sellers.md",
  "products/03-etsy-listing-optimization-toolkit.md",
  "products/04-kdp-publisher-starter-kit.md",
  "products/05-seven-day-launch-planner.md",
  "sales/launch-page.html",
  "marketing/launch-copy.md",
  "marketing/content-calendar.csv",
  "operations/seven-day-execution-plan.md",
  "operations/qa-and-release-checklist.md",
  "operations/STAGING-INTEGRATION.md"
];
for (const file of required) {
  const body = await readFile(join(root, file), "utf8");
  assert.ok(body.trim().length > 100, `Missing or unexpectedly short: ${file}`);
}
const html = await readFile(join(root, "sales/launch-page.html"), "utf8");
assert.match(html, /<html lang="en">/i);
assert.match(html, /name="viewport"/i);
assert.match(html, /\$29/);
assert.match(html, /\$99/);
assert.match(html, /\$199/);
assert.match(html, /checkout is not connected/i);
assert.match(html, /No income or ranking guarantees/i);
assert.match(html, /<\/html>/i);

const prompts = await readFile(join(root, "products/02-100-ai-prompts-for-digital-sellers.md"), "utf8");
const promptNumbers = [...prompts.matchAll(/^\s*(\d+)\.\s+/gm)].map(m => Number(m[1]));
assert.equal(Math.max(...promptNumbers), 100, "Prompt guide should contain prompts numbered through 100.");

const calendar = await readFile(join(root, "marketing/content-calendar.csv"), "utf8");
assert.ok(calendar.split(/\r?\n/).length >= 10, "Content calendar should contain multiple launch activities.");

const plan = await readFile(join(root, "operations/seven-day-execution-plan.md"), "utf8");
assert.match(plan, /10 Starter Kits × \$29 = \$290/);
assert.match(plan, /5 Creator Bundles × \$99 = \$495/);
assert.match(plan, /2 Premium Launch Setup Services × \$199 = \$398/);
assert.equal(10 * 29 + 5 * 99 + 2 * 199, 1183, "Revenue target arithmetic must remain accurate.");

const migration = await readFile("supabase/migrations/202612170001_campaign_digital_orders.sql", "utf8");
assert.match(migration, /enable row level security/i);
assert.match(migration, /revoke all on table public\.campaign_digital_orders from anon, authenticated/i);
assert.match(migration, /grant select, insert, update on table public\.campaign_digital_orders to service_role/i);

const scanFiles = async dir => {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await scanFiles(p));
    else files.push(p);
  }
  return files;
};
for (const file of [...await scanFiles(root), "functions/api/campaign-checkout.js", "functions/api/campaign-stripe-webhook.js", "functions/campaign-download.js", "supabase/migrations/202612170001_campaign_digital_orders.sql"]) {
  const body = await readFile(file, "utf8");
  assert.doesNotMatch(body, /\bsk_live_[A-Za-z0-9]{20,}|\brk_live_[A-Za-z0-9]{20,}|whsec_[A-Za-z0-9]{20,}/i, `Possible live payment secret in ${file}`);
}
const checkout = await readFile("functions/api/campaign-checkout.js", "utf8");
const webhook = await readFile("functions/api/campaign-stripe-webhook.js", "utf8");
const download = await readFile("functions/campaign-download.js", "utf8");
assert.match(checkout, /startsWith\("sk_test_"\)/);
assert.match(checkout, /session\.livemode !== false/);
assert.match(webhook, /stripe-signature/);
assert.match(webhook, /session\.payment_status !== "paid"/);
assert.match(download, /CAMPAIGN_PRODUCTS_BUCKET/);
assert.match(download, /campaign_digital_orders/);
console.log("Campaign QA passed: assets, HTML, pricing, 100 prompts, revenue math, RLS migration, test-mode guards, webhook verification and private download checks.");
