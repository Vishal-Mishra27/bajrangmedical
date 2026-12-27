import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const PLACEHOLDER = /\{\{[A-Z0-9_]+\}\}/g;

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const failures = [];

// 1. Built assets must never ship unresolved placeholders.
// server/dist/config/content.js is the development preview fallback; production
// content comes from server/config/shop.json and is checked below.
const builtFiles = [...walk(join(root, 'client/dist')), ...walk(join(root, 'server/dist'))].filter(
  (f) => /\.(js|mjs|cjs|css|html|json|svg|txt)$/.test(f) && !f.endsWith(join('config', 'content.js')),
);
for (const file of builtFiles) {
  const matches = readFileSync(file, 'utf8').match(PLACEHOLDER);
  if (matches) failures.push(`${file.replace(root + '\\', '')}: ${[...new Set(matches)].join(', ')}`);
}

// 2. A production build requires the owner's real business details.
if (process.env.NODE_ENV === 'production') {
  const contentFile = join(root, 'server/config/shop.json');
  if (!existsSync(contentFile)) {
    failures.push('server/config/shop.json missing: fill all {{PLACEHOLDER}} values from docs/CONTENT.md before a production build');
  } else {
    const matches = readFileSync(contentFile, 'utf8').match(PLACEHOLDER);
    if (matches) {
      failures.push(`server/config/shop.json has unfilled placeholders: ${[...new Set(matches)].join(', ')}`);
    }
  }
}

if (failures.length) {
  console.error('Build blocked by unresolved content placeholders:\n' + failures.map((f) => ' - ' + f).join('\n'));
  process.exit(1);
}

console.log(process.env.NODE_ENV === 'production'
  ? 'Placeholder check passed: production content is complete.'
  : 'Placeholder check passed: no placeholders in built assets (development preview content is server-side).');
