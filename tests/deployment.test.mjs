import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const dist = resolve(import.meta.dirname, '../dist');
const required = [
  'index.html', 'studio.html', 'account.html', 'marketplace.html',
  'supabase-config.js', 'manifest.webmanifest', 'sw.js', '_headers'
];

test('all required static deployment assets exist', async () => {
  for (const file of required) {
    const item = await stat(join(dist, file));
    assert.ok(item.isFile(), file + ' must be a file');
    assert.ok(item.size > 0, file + ' must not be empty');
  }
});

test('main application pages contain valid HTML shell', async () => {
  for (const file of ['index.html', 'studio.html', 'account.html', 'marketplace.html']) {
    const html = await readFile(join(dist, file), 'utf8');
    assert.match(html, /<!doctype html>/i, file);
    assert.match(html, /<html\b/i, file);
    assert.match(html, /<\/html>/i, file);
  }
});

test('Studio and account can reference local Supabase config', async () => {
  for (const file of ['studio.html', 'account.html']) {
    const html = await readFile(join(dist, file), 'utf8');
    assert.match(html, /src=["']\/supabase-config\.js["']/i);
  }
});

test('browser configuration contains no privileged Supabase service role key', async () => {
  const js = await readFile(join(dist, 'supabase-config.js'), 'utf8');
  // Comments may mention prohibited key names as warnings; validate
  // executable configuration assignments instead of scanning comments.
  const executable = js.replace(/^\\s*\\/\\/.*$/gm, '');
  assert.doesNotMatch(executable, /\\bservice_role\\b|sb_secret_/i);
  assert.match(executable, /KAVISMART_SUPABASE/);
  assert.match(executable, /anonKey\\s*:\\s*['"]sb_publishable_/);
});

test('PWA start page is present in build', async () => {
  const manifest = JSON.parse(await readFile(join(dist, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.start_url, '/studio.html');
  assert.ok(required.includes(manifest.start_url.slice(1)));
});

test('security headers are retained', async () => {
  const headers = await readFile(join(dist, '_headers'), 'utf8');
  assert.match(headers, /X-Content-Type-Options:/i);
  assert.match(headers, /X-Frame-Options:/i);
});
