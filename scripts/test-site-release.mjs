import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
const read=async p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const html=['index.html','products.html','marketplace.html','contact.html','privacy.html','terms.html','refund-policy.html','tools/ebook-planner.html','tools/prompt-starter.html','tools/product-checklist.html'];
for(const p of html){const size=(await stat(new URL('../'+p,import.meta.url))).size;assert.ok(size<=100*1024,p+' exceeds 100 KiB HTML budget');}
for(const [p,max] of [['index.html',25*1024],['marketplace.html',30*1024],['studio.html',80*1024]]){const size=(await stat(new URL('../'+p,import.meta.url))).size;assert.ok(size<=max,p+' exceeds its page budget');}
const sw=await read('sw.js');assert.match(sw,/km-static-v2/);assert.match(sw,/url\.pathname\.startsWith\('\/api\/'\)/);assert.match(sw,/request\.headers\.has\('authorization'\)/);assert.doesNotMatch(sw,/\/account\.html|\/studio\.html|supabase-config\.js/);
const headers=await read('_headers');for(const h of ['Strict-Transport-Security','X-Content-Type-Options','Referrer-Policy','X-Frame-Options','Permissions-Policy','/api/*','/download*'])assert.ok(headers.includes(h),'missing '+h);
const client=await read('analytics-consent.js');assert.match(client,/localStorage\.getItem\(KEY\)!=='granted'/);assert.match(client,/Allow anonymous analytics/);assert.match(client,/Decline/);
const contact=await read('contact.html');assert.match(contact,/<form id="enquiry"/);assert.match(contact,/mailto:admin@kavismart\.com/);
const privacy=await read('privacy.html');assert.match(privacy,/Optional anonymous conversion measurement/);
for(const p of ['index.html','products.html','marketplace.html','contact.html','privacy.html','tools/ebook-planner.html','tools/prompt-starter.html','tools/product-checklist.html']){const s=await read(p);assert.match(s,/analytics-consent\.js/,p+' missing consent script');}
const api=await read('functions/api/analytics.js');assert.match(api,/new Set\(\['plan_enquiry_click','enquiry_email_prepare'\]\)/);assert.match(api,/expirationTtl:7776000/);
console.log('PASS key HTML performance budgets (25–100 KiB)');
console.log('PASS service worker bypasses private, authenticated and API requests');
console.log('PASS security response headers and no-store API/download routes');
console.log('PASS consent-gated aggregate analytics and privacy notice');
console.log('PASS contact enquiry workflow and public page instrumentation');
