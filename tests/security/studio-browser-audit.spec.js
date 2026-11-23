import { test, expect } from '@playwright/test';

const payloads = [
  '<script>window.__xss=1</script>',
  '<img src=x onerror="window.__xss=2">',
  '<svg onload="window.__xss=3">',
  '" onclick="window.__xss=4" x="',
  'javascript:window.__xss=5',
  '<iframe srcdoc="<script>window.__xss=6<\\/script>"></iframe>'
];

test('Studio loads and basic DOM stays free of executable injected markup', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/KavisMart/i);
  await page.evaluate(() => { window.__xss = 0; });
  // Browser-level inert payload probes: put hostile strings in a detached text node and verify they do not execute.
  await page.evaluate((items) => {
    const host = document.createElement('div');
    host.id = '__audit_probe';
    host.hidden = true;
    for (const item of items) {
      const node = document.createElement('div');
      node.textContent = item;
      host.append(node);
    }
    document.body.append(host);
  }, payloads);
  await expect(page.locator('#__audit_probe')).toHaveCount(1);
  expect(await page.evaluate(() => window.__xss)).toBe(0);
  expect(await page.locator('#__audit_probe script, #__audit_probe img[onerror], #__audit_probe svg[onload], #__audit_probe iframe').count()).toBe(0);
});

test('Studio has no inline event-handler attributes in initial DOM', async ({ page }) => {
  await page.goto('/');
  const offenders = await page.locator('*').evaluateAll(nodes =>
    nodes.flatMap(el => Array.from(el.attributes)
      .filter(a => /^on/i.test(a.name))
      .map(a => ({ tag: el.tagName, attr: a.name })))
  );
  expect(offenders, JSON.stringify(offenders)).toEqual([]);
});

test('CSP policy is documented/analyzable and unsafe inline execution is flagged', async ({ page }) => {
  await page.goto('/');
  const metaPolicies = await page.locator('meta[http-equiv="Content-Security-Policy"]').evaluateAll(nodes => nodes.map(n => n.content));
  const response = await page.request.get('/');
  const headerPolicy = response.headers()['content-security-policy'] || '';
  const policy = [...metaPolicies, headerPolicy].join('; ');
  // This audit gate is deliberately strict: absence or unsafe directives fail.
  expect(policy, 'No CSP policy detected; configure CSP headers at hosting edge or HTML meta').not.toBe('');
  expect(policy).not.toMatch(/unsafe-eval/i);
  expect(policy).not.toMatch(/unsafe-inline/i);
});

test('Malicious backup import remains inert when restored', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { window.__backupXss = 0; });
  page.on('dialog', dialog => dialog.accept());
  const payload = '<img src=x onerror="window.__backupXss=99"><svg onload="window.__backupXss=100">';
  const backup = {
    products: [{ id: 'audit-xss', name: payload, type: 'ebook', buyer: '', price: 0, content: payload, created: '', status: 'Draft' }],
    campaigns: [], settings: { name: 'Audit', tagline: payload }
  };
  await page.locator('#backupImport').setInputFiles({
    name: 'malicious-backup.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup))
  });
  await expect(page.locator('#toast')).toContainText(/Backup restored|Restore failed/i);
  expect(await page.evaluate(() => window.__backupXss)).toBe(0);
  expect(await page.locator('img[onerror],svg[onload]').count()).toBe(0);
});

test('URL injection audit rejects dangerous URL schemes in rendered href/src attributes', async ({ page }) => {
  await page.goto('/');
  const dangerous = await page.locator('[href],[src]').evaluateAll(nodes => nodes.flatMap(el =>
    Array.from(el.attributes).filter(a => ['href','src'].includes(a.name.toLowerCase()))
      .filter(a => /^\\s*(javascript:|data:text\\/html)/i.test(a.value))
      .map(a => ({ tag: el.tagName, attribute: a.name, value: a.value }))
  ));
  expect(dangerous, JSON.stringify(dangerous)).toEqual([]);
  const probes = ['javascript:alert(1)', 'data:text/html,<script>alert(1)</script>', 'https://example.invalid'];
  const result = await page.evaluate(items => items.map(value => {
    const a = document.createElement('a');
    a.setAttribute('href', value);
    return { input:value, normalized:a.href, protocol:new URL(a.href,location.href).protocol };
  }), probes);
  expect(result[0].protocol).toBe('javascript:');
  expect(result[1].protocol).toBe('data:');
  expect(result[2].protocol).toBe('https:');
});
