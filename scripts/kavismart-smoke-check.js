#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const checks = [
  'index.html','scripts/test-admin-api.mjs','supabase-config.js','SUBDOMAIN-DEPLOYMENT.md','SITE-REPAIR-AUDIT-2026-12-01.md',
  'apps/studio/index.html','apps/studio/account.html',
  'apps/market/index.html','apps/market/account.html',
  'AUTOMATION/COMMAND_CENTER.md','PRODUCTION-AUDIT.md',
  'products.html','store-v4.css','store-v4.js','order-success.html','terms.html','privacy.html','refund-policy.html',
  'functions/api/checkout.js','functions/api/stripe-webhook.js','functions/api/automation-admin.js','functions/api/me.js','functions/download.js',
  'supabase/migrations/202611250001_digital_orders.sql','supabase/migrations/202612010001_consolidate_duplicate_owner_policies.sql','DIGITAL-STORE-SETUP.md'
];
let failures=0;
const homepage=fs.existsSync('index.html')?fs.readFileSync('index.html','utf8'):'';
for(const [label,ok] of [
  ['homepage has responsive viewport',/name="viewport"/i.test(homepage)],
  ['homepage has canonical URL',/rel="canonical"[^>]*https:\/\/kavismart\.com\//i.test(homepage)],
  ['homepage links privacy policy',/href="\/privacy\.html"/i.test(homepage)],
  ['homepage links terms',/href="\/terms\.html"/i.test(homepage)],
  ['homepage has accessible navigation controls',/aria-expanded="false"/i.test(homepage)&&/aria-controls="links"/i.test(homepage)]
]){console.log((ok?'PASS':'FAIL')+' '+label);if(!ok)failures++;}
const responsive=fs.existsSync('responsive.css')?fs.readFileSync('responsive.css','utf8'):'';
for(const [label,ok] of [
  ['homepage loads responsive stylesheet',homepage.includes('href="/responsive.css"')],
  ['homepage provides keyboard skip link',homepage.includes('class="skip-link" href="#main-content"')&&homepage.includes('id="main-content"')],
  ['responsive stylesheet has 480px breakpoint',responsive.includes('@media(max-width:480px)')],
  ['responsive stylesheet has 360px breakpoint',responsive.includes('@media(max-width:360px)')],
  ['responsive grid columns prevent min-content overflow',responsive.includes('minmax(0,1fr)')],
  ['responsive controls retain touch-friendly target sizing',responsive.includes('.btn{min-height:48px}')&&responsive.includes('.filter{min-height:44px}')]
]){console.log((ok?'PASS':'FAIL')+' '+label);if(!ok)failures++;}
const privacy=fs.existsSync('privacy.html')?fs.readFileSync('privacy.html','utf8'):'';
for(const [label,ok] of [
  ['privacy page has title',/<title>Privacy Policy \| KavisMart<\/title>/i.test(privacy)],
  ['privacy page provides contact address',/admin@kavismart\.com/i.test(privacy)],
  ['privacy page links back to homepage',/href="\/">/i.test(privacy)]
]){console.log((ok?'PASS':'FAIL')+' '+label);if(!ok)failures++;}
for(const item of checks){const exists=fs.existsSync(path.resolve(process.cwd(),item));console.log((exists?'PASS':'FAIL')+' '+item);if(!exists)failures++;}
const config=fs.existsSync('supabase-config.js')?fs.readFileSync('supabase-config.js','utf8'):'';
if(config){const suspicious=/service[_-]?role|secret[_-]?key|sk-[A-Za-z0-9]{20,}/i.test(config);console.log((suspicious?'FAIL':'PASS')+' browser configuration secret-pattern scan');if(suspicious)failures++;console.log((/url:\s*"https:\/\//.test(config)?'PASS':'WARN')+' Supabase URL configured');console.log((/anonKey:\s*"sb_publishable_|anonKey:\s*"eyJ/.test(config)?'PASS':'WARN')+' publishable/anon key pattern');}
for (const file of ['functions/api/checkout.js','functions/api/stripe-webhook.js','functions/api/automation-admin.js','functions/api/me.js','functions/download.js','store-v4.js']) {
  const source=fs.readFileSync(file,'utf8');
  const result=spawnSync(process.execPath,['--input-type=module','--check'],{input:source,encoding:'utf8'});
  const ok=result.status===0;
  console.log((ok?'PASS':'FAIL')+' JavaScript syntax '+file);
  if(!ok){console.error(result.stderr||result.stdout);failures++;}
}

const policyMigration = fs.existsSync('supabase/migrations/202612010001_consolidate_duplicate_owner_policies.sql') ? fs.readFileSync('supabase/migrations/202612010001_consolidate_duplicate_owner_policies.sql','utf8') : '';
for (const name of ['Users can view own profile','Users can update own profile','projects_delete_own','projects_insert_own','projects_select_own','projects_update_own']) {
  const ok = policyMigration.includes('drop policy if exists "' + name + '"');
  console.log((ok?'PASS':'FAIL')+' duplicate owner policy removed: '+name);
  if (!ok) failures++;
}
for (const [label,ok] of [
  ['anonymous subscription access revoked',policyMigration.includes('revoke all privileges on table public.kas_subscriptions from anon')],
  ['subscription writes restricted to server-side webhook',policyMigration.includes('revoke insert, update, delete, truncate, references, trigger on table public.kas_subscriptions from authenticated')],
  ['published command and plan reads retained for anon',policyMigration.includes('grant select on table public.kas_commands to anon') && policyMigration.includes('grant select on table public.kas_plans to anon')]
]) { console.log((ok?'PASS':'FAIL')+' '+label); if (!ok) failures++; }
const adminApi = fs.existsSync('functions/api/automation-admin.js') ? fs.readFileSync('functions/api/automation-admin.js','utf8') : '';
for (const [label,ok] of [
  ['admin API validates session through Supabase Auth',adminApi.includes('/auth/v1/user')],
  ['admin API requires trusted app_metadata role',adminApi.includes('user?.app_metadata?.role !== "admin"')],
  ['admin API keeps service-role access server-side',adminApi.includes('env.SUPABASE_SERVICE_ROLE_KEY') && !adminApi.includes('sb_secret_')],
  ['admin API limits CORS to automation subdomain',adminApi.includes('https://automation.kavismart.com')]
]) { console.log((ok?'PASS':'FAIL')+' '+label); if(!ok) failures++; }

const browserConfigs = ['supabase-config.js','apps/studio/supabase-config.js','apps/market/supabase-config.js'];
for (const file of browserConfigs) {
  if (!fs.existsSync(file)) continue;
  const source = fs.readFileSync(file, 'utf8');
  const hasPrivateCredential = /service[_-]?role["']?\s*[:=]\s*["'][^"']+|sb_secret_[A-Za-z0-9_-]+|sk-[A-Za-z0-9]{20,}/i.test(source);
  console.log((hasPrivateCredential ? 'FAIL' : 'PASS') + ' no private credential literal in ' + file);
  if (hasPrivateCredential) failures++;
  const hasPublishableKey = /sb_publishable_|anonKey\s*:/i.test(source);
  console.log((hasPublishableKey ? 'PASS' : 'WARN') + ' browser-safe Supabase key declaration in ' + file);
}
const headersFile = fs.existsSync('_headers') ? fs.readFileSync('_headers','utf8') : '';
for (const [label,pattern] of [
  ['X-Content-Type-Options nosniff',/X-Content-Type-Options:\s*nosniff/i],
  ['Referrer-Policy',/Referrer-Policy:\s*strict-origin-when-cross-origin/i],
  ['X-Frame-Options DENY',/X-Frame-Options:\s*DENY/i],
  ['Permissions-Policy',/Permissions-Policy:/i]
]) {
  const ok=pattern.test(headersFile);
  console.log((ok?'PASS':'FAIL')+' security header: '+label);
  if(!ok) failures++;
}
const adminTest=spawnSync(process.execPath,['scripts/test-admin-api.mjs'],{encoding:'utf8'});
console.log((adminTest.status===0?'PASS':'FAIL')+' admin API authorization integration tests');
if(adminTest.stdout) console.log(adminTest.stdout.trim());
if(adminTest.status!==0){console.error(adminTest.stderr||adminTest.stdout);failures++;}

for (const file of ['tools/ebook-planner.html','tools/prompt-starter.html','tools/product-checklist.html']) {
  const source=fs.readFileSync(file,'utf8');
  const scripts=source.split('<script>').slice(1).map(block=>block.split('</script>')[0]);
  const hasForm=/id="(?:planner|builder|tasks)"/.test(source);
  const hasLocalFunction=/addEventListener|localStorage/.test(source);
  console.log((scripts.length>0&&hasForm&&hasLocalFunction?'PASS':'FAIL')+' free tool interaction markup '+file);
  if(!scripts.length||!hasForm||!hasLocalFunction) failures++;
  for(let i=0;i<scripts.length;i++){
    const result=spawnSync(process.execPath,['--check'],{input:scripts[i],encoding:'utf8'});
    const ok=result.status===0;
    console.log((ok?'PASS':'FAIL')+' inline JavaScript syntax '+file+' #'+(i+1));
    if(!ok){console.error(result.stderr||result.stdout);failures++;}
  }
}

console.log('\nStatic and mocked endpoint checks only: does not verify live Stripe, Resend, Supabase, R2, RLS or browser behavior.');
process.exitCode=failures?1:0;
