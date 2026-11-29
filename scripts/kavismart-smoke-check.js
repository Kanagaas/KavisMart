#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = process.cwd();
let failures = 0;
const pass = (ok, label, fatal = true) => {
  console.log((ok ? 'PASS ' : (fatal ? 'FAIL ' : 'WARN ')) + label);
  if (!ok && fatal) failures++;
};
const required = [
  'index.html','supabase-config.js','SUBDOMAIN-DEPLOYMENT.md',
  'apps/studio/index.html','apps/studio/account.html','apps/studio/supabase-config.js',
  'apps/market/index.html','apps/market/account.html','apps/market/supabase-config.js',
  'AUTOMATION/COMMAND_CENTER.md','PRODUCTION-AUDIT.md','products.html','store-v4.css',
  'store-v4.js','order-success.html','terms.html','refund-policy.html',
  'functions/api/checkout.js','functions/api/stripe-webhook.js','functions/download.js',
  'supabase/migrations/202611250001_digital_orders.sql','DIGITAL-STORE-SETUP.md'
];
for (const item of required) pass(fs.existsSync(path.join(root, item)), 'required file ' + item);

const configFiles = ['supabase-config.js','apps/studio/supabase-config.js','apps/market/supabase-config.js'];
for (const file of configFiles) {
  if (!fs.existsSync(path.join(root,file))) continue;
  const source = fs.readFileSync(path.join(root,file),'utf8');
  pass(!/(service[_-]?role|secret[_-]?key|sk-[A-Za-z0-9]{20,})/i.test(source), file + ' contains no server-secret patterns');
  pass(/url:\s*["']https:\/\//.test(source), file + ' has a configured Supabase URL');
  pass(/anonKey:\s*["'](?:sb_publishable_|eyJ)/.test(source), file + ' uses a publishable/anon key');
}

const htmlFiles = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir,{withFileTypes:true})) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const full = path.join(dir,entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && entry.name.endsWith('.html')) htmlFiles.push(full);
  }
}
walk(root);
let broken = 0;
for (const file of htmlFiles) {
  const source = fs.readFileSync(file,'utf8');
  const attrs = /(?:href|src)\s*=\s*["']([^"'#]+)["']/gi;
  let match;
  while ((match = attrs.exec(source))) {
    const raw = match[1].trim();
    if (!raw || /^(?:https?:|mailto:|tel:|data:|javascript:|\/\/)/i.test(raw)) continue;
    const pathname = decodeURIComponent(raw.split(/[?#]/)[0]);
    if (!pathname) continue;
    const target = pathname.startsWith('/')
      ? path.join(root, pathname.replace(/^\/+/, ''))
      : path.resolve(path.dirname(file), pathname);
    const candidates = [target, path.join(target,'index.html')];
    if (!candidates.some(candidate => fs.existsSync(candidate))) {
      broken++;
      console.error('BROKEN ' + path.relative(root,file) + ' -> ' + raw);
    }
  }
}
pass(broken === 0, 'local HTML href/src targets (' + htmlFiles.length + ' HTML files; ' + broken + ' broken)');

for (const file of ['functions/api/checkout.js','functions/api/stripe-webhook.js','functions/download.js','store-v4.js']) {
  if (!fs.existsSync(path.join(root,file))) continue;
  const source = fs.readFileSync(path.join(root,file),'utf8');
  const result = spawnSync(process.execPath,['--input-type=module','--check'],{input:source,encoding:'utf8'});
  pass(result.status === 0, 'JavaScript syntax ' + file);
  if (result.status !== 0) console.error(result.stderr || result.stdout);
}
const checkout = fs.readFileSync(path.join(root,'functions/api/checkout.js'),'utf8');
const webhook = fs.readFileSync(path.join(root,'functions/api/stripe-webhook.js'),'utf8');
const download = fs.readFileSync(path.join(root,'functions/download.js'),'utf8');
pass(/PRODUCTS\s*=/.test(checkout) && /env\[priceEnv\]/.test(checkout), 'checkout maps allowlisted product IDs to server-side price bindings');
pass(/stripe-signature/.test(webhook) && /crypto\.subtle/.test(webhook) && /payment_status\s*!==\s*["']paid["']/.test(webhook), 'webhook includes signature and paid-status checks');
pass(/crypto\.subtle/.test(download) && /expires_at/.test(download) && /PRODUCTS_BUCKET/.test(download), 'download validates signed token, expiry and private object binding');
console.log('\nStatic checks only: live Supabase/Auth/RLS, Stripe, Resend, R2, Cloudflare Pages and browser behavior require separate integration tests.');
process.exitCode = failures ? 1 : 0;
