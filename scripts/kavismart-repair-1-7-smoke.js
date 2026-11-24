const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
let passed = 0, failed = 0;
function check(name, fn) {
  try { fn(); passed++; console.log('PASS ' + name); }
  catch (error) { failed++; console.error('FAIL ' + name + ': ' + error.message); }
}
function read(p) { return fs.readFileSync(path.join(root, p), 'utf8'); }
function exists(p) { if (!fs.existsSync(path.join(root, p))) throw new Error('missing ' + p); }
check('Studio entry and account pages', () => { exists('apps/studio/index.html'); exists('apps/studio/account.html'); });
check('Marketplace entry and account pages', () => { exists('apps/market/index.html'); exists('apps/market/account.html'); });
check('Studio PWA assets', () => { exists('apps/studio/manifest.webmanifest'); exists('apps/studio/sw.js'); });
check('Marketplace PWA assets', () => { exists('apps/market/manifest.webmanifest'); exists('apps/market/sw.js'); });
check('Studio account uses host-local root and Marketplace hostname', () => {
  const s=read('apps/studio/account.html');
  if (!s.includes('href="/"') || !s.includes('https://market.kavismart.com/')) throw new Error('incorrect Studio account navigation');
  if (s.includes('href="/studio.html"') || s.includes('href="/marketplace.html"')) throw new Error('stale root-relative route remains');
});
check('Marketplace account uses host-local root and Studio hostname', () => {
  const s=read('apps/market/account.html');
  if (!s.includes('href="/"') || !s.includes('https://studio.kavismart.com/')) throw new Error('incorrect Marketplace account navigation');
  if (s.includes('href="/studio.html"') || s.includes('href="/marketplace.html"')) throw new Error('stale root-relative route remains');
});
check('Marketplace navigation targets deployed roots', () => {
  const s=read('apps/market/index.html');
  if (!s.includes('href="/"') || !s.includes('https://studio.kavismart.com/')) throw new Error('expected host-aware links missing');
  if (s.includes('href="/studio.html"') || s.includes('href="/marketplace.html"')) throw new Error('stale route remains');
});
check('Public Supabase configuration matches across apps', () => {
  const a=read('apps/studio/supabase-config.js'), b=read('apps/market/supabase-config.js');
  if (a!==b) throw new Error('Studio and Marketplace config differs');
  if (/service_role|sb_secret_/i.test(a)) throw new Error('server secret marker found in browser config');
});
check('Studio service worker registration is HTTPS-only and visible on error', () => {
  const s=read('apps/studio/index.html');
  if (!s.includes("location.protocol==='https:'") || !s.includes('KavisMart offline support unavailable')) throw new Error('registration guard/error message missing');
});
check('Read-only SQL diagnostic and operator runbook exist', () => {
  exists('supabase/diagnostics/production-readonly-audit.sql');
  exists('docs/PRODUCTION-REPAIR-1-7-VERIFICATION.md');
  const sql=read('supabase/diagnostics/production-readonly-audit.sql');
  if (/\b(insert|update|delete|alter|drop|create|grant|revoke)\s+/i.test(sql.replace(/--[^\n]*/g,''))) throw new Error('diagnostic SQL contains a mutation statement');
});
console.log('\nResults: ' + passed + ' passed, ' + failed + ' failed');
process.exitCode = failed ? 1 : 0;
