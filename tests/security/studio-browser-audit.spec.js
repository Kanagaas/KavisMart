import { test, expect } from '@playwright/test';

test('Library renders hostile backup values as text, not executable markup', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { window.__backupXss = 0; });
  page.on('dialog', d => d.accept());
  const hostile = '<img src=x onerror="window.__backupXss=99"><svg onload="window.__backupXss=100">';
  const backup = { products:[{id:'audit-xss',name:hostile,type:'ebook',buyer:hostile,price:0,content:hostile,created:'',status:hostile}], campaigns:[], settings:{name:'Audit',tagline:hostile} };
  await page.locator('#backupImport').setInputFiles({name:'malicious-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
  await expect(page.locator('#toast')).toContainText('Backup restored');
  await expect(page.locator('#libraryTable')).toContainText(hostile);
  expect(await page.evaluate(() => window.__backupXss)).toBe(0);
  expect(await page.locator('#libraryTable img[onerror], #libraryTable svg[onload]').count()).toBe(0);
});

test('Initial DOM contains no inline event-handler attributes', async ({ page }) => {
  await page.goto('/');
  const offenders = await page.locator('*').evaluateAll(nodes => nodes.flatMap(el => Array.from(el.attributes).filter(a => /^on/i.test(a.name)).map(a => ({tag:el.tagName,attr:a.name}))));
  expect(offenders, JSON.stringify(offenders)).toEqual([]);
});

test('Rendered href/src URLs do not contain dangerous schemes', async ({ page }) => {
  await page.goto('/');
  const dangerous = await page.locator('[href],[src]').evaluateAll(nodes => nodes.flatMap(el => Array.from(el.attributes).filter(a => ['href','src'].includes(a.name.toLowerCase())).filter(a => /^\s*(javascript:|data:text\/html)/i.test(a.value)).map(a => ({tag:el.tagName,attribute:a.name,value:a.value}))));
  expect(dangerous, JSON.stringify(dangerous)).toEqual([]);
});

test('CSP: policy is present and avoids unsafe execution directives', async ({ page }) => {
  await page.goto('/');
  const meta = await page.locator('meta[http-equiv="Content-Security-Policy"]').evaluateAll(ns=>ns.map(n=>n.content));
  const response = await page.request.get('/');
  const header = response.headers()['content-security-policy'] || '';
  const policy=[...meta,header].join('; ');
  expect(policy,'CSP not yet configured; this test is expected to fail until remediation is deployed').not.toBe('');
  expect(policy).not.toMatch(/unsafe-eval/i);
  expect(policy).not.toMatch(/unsafe-inline/i);
});
