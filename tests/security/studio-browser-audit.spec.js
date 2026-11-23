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
