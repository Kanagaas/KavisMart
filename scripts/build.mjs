import { mkdir, copyFile, readFile, writeFile, rm } from 'node:fs/promises';
import { resolve, join } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const out = join(root, 'dist');
const assets = [
  'index.html', 'studio.html', 'account.html', 'marketplace.html',
  'supabase-config.js', 'manifest.webmanifest', 'sw.js', '_headers'
];
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const file of assets) {
  const content = await readFile(join(root, file));
  await copyFile(join(root, file), join(out, file));
  console.log('Copied', file, '(' + content.length + ' bytes)');
}
const homepage = await readFile(join(out, 'index.html'), 'utf8');
if (!homepage.includes('<html') || !homepage.includes('</html>')) {
  throw new Error('Homepage does not appear to contain complete HTML');
}
console.log('KavisMart static build ready:', out);
