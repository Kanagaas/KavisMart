// Run with: node --test tests/studio-source.test.mjs
// Static regression checks; they do not require credentials or network access.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('Creator Studio and account pages exist with responsive viewport', () => {
  for (const file of ['studio.html', 'account.html']) {
    const html = source(file);
    assert.match(html, /<meta\s+name="viewport"/i, file);
    assert.match(html, /<main\b|class="main"/i, file);
  }
});
test('Account page uses a public Supabase client, not a service-role key', () => {
  const account = source('account.html');
  const config = source('supabase-config.js');
  assert.match(account, /createClient/);
  assert.match(config, /sb_publishable_/);
  assert.doesNotMatch(config, /service_role|sb_secret_/i);
});
test('Account form has labeled email and password fields', () => {
  const html = source('account.html');
  assert.match(html, /<label\s+for="email">/);
  assert.match(html, /<label\s+for="password">/);
  assert.match(html, /type="password"/);
});
test('Creator Studio contains a mobile navigation control', () => {
  const html = source('studio.html');
  assert.match(html, /id="sidebar"/);
  assert.match(html, /@media\(max-width:620px\)/);
});
test('No obvious private credentials embedded in tracked configuration', () => {
  const config = source('supabase-config.js');
  assert.doesNotMatch(config, /sk-proj-|sk_live_|whsec_|sb_secret_|service_role/i);
});
