import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../dist');
const htmlFiles = [];
const walk = (directory) => {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (entry.name.endsWith('.html')) htmlFiles.push(path);
  }
};
walk(root);
const failures = [];
const checked = new Set();
for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const raw = match[1];
    if (/^(?:[a-z]+:|\/\/|#)/i.test(raw)) continue;
    const path = raw.split('#')[0].split('?')[0];
    if (!path) continue;
    const decoded = decodeURIComponent(path);
    const target = resolve(root, `.${decoded.startsWith('/') ? decoded : `/${decoded}`}`);
    if (!target.startsWith(root)) { failures.push(`${file}: unsafe path ${raw}`); continue; }
    const candidates = decoded.endsWith('/') ? [join(target, 'index.html')] : [target, join(target, 'index.html'), `${target}.html`];
    checked.add(decoded);
    if (!candidates.some(existsSync)) failures.push(`${file.replace(root, 'dist')}: ${raw}`);
  }
}
if (failures.length) {
  console.error(`✘ ${failures.length} broken local reference(s):\n${[...new Set(failures)].join('\n')}`);
  process.exit(1);
}
console.log(`✔ ${htmlFiles.length} HTML pages checked; ${checked.size} local references resolve.`);
