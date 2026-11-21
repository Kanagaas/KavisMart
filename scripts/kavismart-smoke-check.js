#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const checks = [
  'index.html',
  'supabase-config.js',
  'SUBDOMAIN-DEPLOYMENT.md',
  'apps/studio',
  'apps/market',
  'AUTOMATION/COMMAND_CENTER.md'
];
let failed = 0;
for (const item of checks) {
  const exists = fs.existsSync(path.resolve(process.cwd(), item));
  console.log((exists ? 'PASS' : 'FAIL') + ' ' + item);
  if (!exists) failed++;
}
const config = fs.existsSync('supabase-config.js') ? fs.readFileSync('supabase-config.js','utf8') : '';
if (config) {
  const unsafe = /service_role|secret_key|sk-[A-Za-z0-9]/i.test(config);
  console.log((unsafe ? 'WARN' : 'PASS') + ' browser config secret-pattern scan');
  if (unsafe) failed++;
}
process.exitCode = failed ? 1 : 0;
