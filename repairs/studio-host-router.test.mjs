import test from 'node:test';
import assert from 'node:assert/strict';
import router from './studio-host-router.mjs';

function harness() {
  const urls = [];
  const env = { ASSETS: { fetch: async request => {
    urls.push(new URL(request.url).toString());
    return new Response('asset ok', { status: 200 });
  }}};
  return { env, urls };
}

test('Studio root serves existing studio.html asset', async () => {
  const h = harness();
  const response = await router.fetch(new Request('https://studio.kavismart.com/'), h.env);
  assert.equal(response.status, 200);
  assert.equal(h.urls[0], 'https://studio.kavismart.com/studio.html');
});
test('Studio index.html maps to existing Studio', async () => {
  const h = harness();
  await router.fetch(new Request('https://studio.kavismart.com/index.html'), h.env);
  assert.equal(h.urls[0], 'https://studio.kavismart.com/studio.html');
});
test('Account, scripts and assets retain their paths', async () => {
  const h = harness();
  for (const path of ['/account.html', '/supabase-config.js', '/studio.html']) {
    await router.fetch(new Request('https://studio.kavismart.com'+path), h.env);
  }
  assert.deepEqual(h.urls.map(x => new URL(x).pathname), ['/account.html','/supabase-config.js','/studio.html']);
});
test('Main website and marketplace are not rewritten', async () => {
  const h = harness();
  await router.fetch(new Request('https://kavismart.com/'), h.env);
  await router.fetch(new Request('https://market.kavismart.com/'), h.env);
  assert.deepEqual(h.urls.map(x => new URL(x).pathname), ['/','/']);
});
test('Missing assets binding fails closed', async () => {
  const response = await router.fetch(new Request('https://studio.kavismart.com/'), {});
  assert.equal(response.status, 503);
});
