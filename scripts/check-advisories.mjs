#!/usr/bin/env node
// Next Gig AI — advisory check for the libraries inlined in index.html.
// Hash pinning (check-app.mjs) proves the bytes are the ones we chose; this script asks the OSV
// database (https://osv.dev) whether the chosen versions have known vulnerabilities.
// Every entry in scripts/vendor-lock.json with an "npm" package name is checked.
// Run: node scripts/check-advisories.mjs   (exit 1 on any advisory or if OSV can't be reached)
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const lock = JSON.parse(readFileSync(join(ROOT, 'scripts/vendor-lock.json'), 'utf8'));
const seen = new Map();
for (const [file, e] of Object.entries(lock)) {
  if (file === 'fonts' || !e.npm) continue;
  seen.set(`${e.npm}@${e.version}`, { name: e.npm, version: e.version });
}
const pkgs = [...seen.values()];
if (!pkgs.length) { console.log('  ✗ no npm packages listed in scripts/vendor-lock.json'); process.exit(1); }

let res;
try {
  res = await fetch('https://api.osv.dev/v1/querybatch', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ queries: pkgs.map((p) => ({ package: { name: p.name, ecosystem: 'npm' }, version: p.version })) }),
  });
} catch (e) { console.log('  ✗ could not reach api.osv.dev: ' + e.message); process.exit(1); }
if (!res.ok) { console.log(`  ✗ api.osv.dev answered ${res.status}`); process.exit(1); }
const { results } = await res.json();
let fail = 0;
pkgs.forEach((p, i) => {
  const vulns = (results[i] && results[i].vulns) || [];
  if (!vulns.length) console.log(`  ✓ ${p.name} ${p.version}: no known advisories`);
  else { fail++; console.log(`  ✗ ${p.name} ${p.version}: ${vulns.map((v) => 'https://osv.dev/vulnerability/' + v.id).join(' ')}`); }
});
console.log(fail ? `\n  ${fail} package(s) with advisories. Upgrade them (see THIRD_PARTY_LICENSES.md).\n` : '\n  no known advisories\n');
process.exit(fail ? 1 : 0);
