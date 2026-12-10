#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const checks = [
  'index.html','supabase/functions/ai-generate/index.ts','scripts/test-admin-api.mjs','supabase-config.js','SUBDOMAIN-DEPLOYMENT.md','SITE-REPAIR-AUDIT-2026-12-01.md',
  'apps/studio/index.html','apps/studio/account.html',
  'apps/market/index.html','apps/market/account.html',
  'AUTOMATION/COMMAND_CENTER.md','PRODUCTION-AUDIT.md',
  'products.html','store-v4.css','store-v4.js','order-success.html','terms.html','privacy.html','refund-policy.html',
  'functions/api/checkout.js','functions/api/stripe-webhook.js','functions/api/automation-admin.js','functions/download.js',
  'supabase/migrations/202611250001_digital_orders.sql','supabase/migrations/202612010001_consolidate_duplicate_owner_policies.sql','supabase/migrations/202612100001_ai_credit_refunds.sql','supabase/tests/ai_credit_refund_regression.sql','apps/studio/credits.html','DIGITAL-STORE-SETUP.md'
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
for (const file of ['functions/api/checkout.js','functions/api/stripe-webhook.js','functions/api/automation-admin.js','functions/download.js','store-v4.js']) {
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

const aiFunction = fs.existsSync('index.ts') ? fs.readFileSync('index.ts','utf8') : '';
for (const [label,ok] of [
  ['AI endpoint reserves credits before model request',aiFunction.indexOf('supabase.rpc("consume_credits"') >= 0 && aiFunction.indexOf('consume_credits') < aiFunction.indexOf('https://api.openai.com/v1/responses')],
  ['AI endpoint refunds failed provider requests',aiFunction.includes('supabase.rpc("refund_credits"')],
  ['AI endpoint restricts CORS to configured KavisMart origins',aiFunction.includes('https://studio.kavismart.com') && aiFunction.includes('ALLOWED_ORIGINS.has(origin)')],
  ['AI endpoint returns credit usage metadata',aiFunction.includes('credits_used: creditCost') && aiFunction.includes('credits_remaining: balance')]
]) { console.log((ok?'PASS':'FAIL')+' '+label); if(!ok) failures++; }


const aiEdgeFunction = fs.existsSync('supabase/functions/ai-generate/index.ts') ? fs.readFileSync('supabase/functions/ai-generate/index.ts','utf8') : '';
for (const [label,ok] of [
  ['Supabase CLI AI function entrypoint includes atomic debit and refund',aiEdgeFunction.includes('consume_credits') && aiEdgeFunction.includes('refund_credits') && aiEdgeFunction.includes('SUPABASE_SERVICE_ROLE_KEY') && aiEdgeFunction.includes('await admin.rpc(\"refund_credits\"')]
]) { console.log((ok?'PASS':'FAIL')+' '+label); if(!ok) failures++; }

const razorpayCreate = fs.existsSync('supabase/functions/kas-create-razorpay-subscription/index.ts') ? fs.readFileSync('supabase/functions/kas-create-razorpay-subscription/index.ts','utf8') : '';
for (const [label,ok] of [
  ['Razorpay preview checkout requires test API key',razorpayCreate.includes('keyId.startsWith("rzp_test_")')],
  ['Studio account links to credits dashboard',fs.existsSync('apps/studio/account.html') && fs.readFileSync('apps/studio/account.html','utf8').includes('./credits.html')],
  ['Credits dashboard is marked noindex',fs.existsSync('apps/studio/credits.html') && fs.readFileSync('apps/studio/credits.html','utf8').includes('name="robots" content="noindex,nofollow"')],
  ['Credits dashboard uses owner-filtered credit queries',fs.existsSync('apps/studio/credits.html') && ['user_credits','credit_transactions','subscriptions'].every(name=>fs.readFileSync('apps/studio/credits.html','utf8').includes(name)) && (fs.readFileSync('apps/studio/credits.html','utf8').match(/\.eq\("user_id",userId\)/g)||[]).length===3]
]) { console.log((ok?'PASS':'FAIL')+' '+label); if(!ok) failures++; }

const creditsPage = fs.existsSync('apps/studio/credits.html') ? fs.readFileSync('apps/studio/credits.html','utf8') : '';
const creditsScript = creditsPage.match(/<script type="module">([\s\S]*?)<\/script>/);
if (creditsScript) {
  const result = spawnSync(process.execPath,['--input-type=module','--check'],{input:creditsScript[1],encoding:'utf8'});
  const ok=result.status===0;
  console.log((ok?'PASS':'FAIL')+' Credits dashboard module JavaScript syntax');
  if(!ok){console.error(result.stderr||result.stdout);failures++;}
} else { console.log('FAIL Credits dashboard module script exists'); failures++; }


const studioApp = fs.existsSync('apps/studio/index.html') ? fs.readFileSync('apps/studio/index.html','utf8') : '';
for (const [label,ok] of [
  ['Studio loads its Supabase browser configuration',studioApp.includes('<script src="/supabase-config.js"></script>')],
  ['Studio invokes authenticated AI Edge Function',studioApp.includes("cloudClient.functions.invoke('ai-generate'")],
  ['Studio invokes the matching ai-generate function slug',studioApp.includes("functions.invoke('ai-generate'")],
  ['Studio loads owner-scoped live AI credit balance',studioApp.includes("from('user_credits').select('credits')") && studioApp.includes('await loadCreditBalance()')],
  ['Studio no longer labels AI metering as demo-only',!studioApp.includes('Server metering not enabled yet') && studioApp.includes('Sign in to load live balance')]
]) { console.log((ok?'PASS':'FAIL')+' '+label); if(!ok) failures++; }

console.log('\nStatic and mocked endpoint checks only: does not verify live Stripe, Resend, Supabase, R2, RLS or browser behavior.');
process.exitCode=failures?1:0;
