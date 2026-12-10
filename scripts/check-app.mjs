#!/usr/bin/env node
// Next Gig AI — CI check for the single-file app.
// 1) Page basics: lang, title, viewport, charset.
// 2) Supply chain: every third-party script is pinned and loaded with Subresource Integrity,
//    and every library inlined in the page matches the SHA-256 in scripts/vendor-lock.json.
// 3) Honesty: no "nothing is sent" claim; referral links are disclosed.
// 4) Hygiene: no secrets, no eval / new Function.
// 5) Repo: the Foundation's standard files are present.
// Run: node scripts/check-app.mjs [path/to/index.html]   (exit 1 on any failure)
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const file = process.argv[2] || join(ROOT, 'index.html');
let fail = 0;
const bad = (m) => { console.log('  ✗ ' + m); fail++; };
const good = (m) => console.log('  ✓ ' + m);
const lineOf = (s, i) => s.slice(0, i).split('\n').length;

if (!existsSync(file)) { bad(`missing ${file}`); process.exit(1); }
const html = readFileSync(file, 'utf8');

console.log('\n  [page basics]');
/<html[^>]*\blang="[a-z-]+"/i.test(html) ? good('html lang set') : bad('<html> needs a lang attribute');
/<title>[^<]+<\/title>/i.test(html) ? good('title set') : bad('missing <title>');
/<meta[^>]+name="viewport"/i.test(html) ? good('viewport set') : bad('missing viewport meta');
/<meta[^>]+charset=/i.test(html) ? good('charset set') : bad('missing charset meta');

console.log('\n  [supply chain]');
// Static <script src> tags from another origin need integrity + crossorigin.
const tags = [...html.matchAll(/<script\b[^>]*\bsrc="(https?:\/\/[^"]+)"[^>]*>/gi)];
for (const m of tags) {
  const t = m[0];
  if (!/\bintegrity="sha(256|384|512)-[A-Za-z0-9+/=]+"/.test(t)) bad(`line ${lineOf(html, m.index)}: no integrity on ${m[1]}`);
  else if (!/\bcrossorigin=/.test(t)) bad(`line ${lineOf(html, m.index)}: no crossorigin on ${m[1]}`);
  else good('SRI on ' + m[1]);
}
// Script URLs built in JavaScript (dynamic loaders) need an SRI hash nearby.
// A worker URL can't carry SRI; mark it with the comment `check-app: worker` on the same line.
const dyn = [...html.matchAll(/https:\/\/cdnjs\.cloudflare\.com\/[^"'`\s)]+\.js/g)];
for (const m of dyn) {
  const near = html.slice(Math.max(0, m.index - 600), m.index + 600);
  const line = html.slice(html.lastIndexOf('\n', m.index) + 1, html.indexOf('\n', m.index) >>> 0);
  if (/check-app:\s*worker/.test(line)) { good('worker (no SRI possible) ' + m[0]); continue; }
  if (!/sha(256|384|512)-[A-Za-z0-9+/=]{40,}/.test(near)) bad(`line ${lineOf(html, m.index)}: no SRI hash for ${m[0]}`);
  else good('SRI near ' + m[0]);
}
for (const m of html.matchAll(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/[^/]+\/([^/]+)\//g)) {
  if (!/^\d+\.\d+\.\d+/.test(m[1])) bad(`unpinned library version "${m[1]}"`);
}

// Libraries inlined as base64 (const IBS={...}) must match scripts/vendor-lock.json exactly.
const ibs = html.match(/IBS=(\{"[^}]*\})/);
const lock = JSON.parse(readFileSync(join(ROOT, 'scripts/vendor-lock.json'), 'utf8'));
const inl = ibs ? JSON.parse(ibs[1]) : {};
for (const [name, b64] of Object.entries(inl)) {
  const want = lock[name];
  const got = createHash('sha256').update(Buffer.from(b64, 'base64')).digest('hex');
  if (!want) bad(`inlined ${name} is not in scripts/vendor-lock.json`);
  else if (want.sha256 !== got) bad(`inlined ${name} sha256 ${got} != lock ${want.sha256}`);
  else good(`inlined ${want.name} ${want.version} matches lock`);
}
for (const name of Object.keys(lock)) if (!(name in inl)) bad(`lock lists ${name} but the page does not inline it`);

// Opening the page must not contact third parties (fonts, analytics, CDNs) before the member acts;
// PRIVACY.md promises it (issue #7). Stylesheets, preconnects and fonts must not come from another origin.
for (const m of html.matchAll(/<link\b[^>]*\bhref="(https?:\/\/[^"]+)"[^>]*>/gi)) {
  if (/\brel="(stylesheet|preconnect|preload|dns-prefetch|prefetch)"/i.test(m[0])) bad(`line ${lineOf(html, m.index)}: page load fetches ${m[1]}`);
}
/@import\s+url\(\s*["']?https?:/i.test(html) ? bad('CSS @import from another origin') : good('no third-party stylesheet or font loads');

console.log('\n  [honesty]');
/nothing is sent anywhere/i.test(html) ? bad('says "Nothing is sent anywhere"; say what is sent instead') : good('no "nothing is sent" claim');
for (const m of html.matchAll(/https?:\/\/[^"'\s]*[?&](code|ref|referral|invite|wajo_invite)=[^"'\s]*/gi)) {
  const near = html.slice(Math.max(0, m.index - 1500), m.index + 1500);
  /referral|affiliate|earns?\b|credit/i.test(near) ? good('referral link disclosed') : bad(`line ${lineOf(html, m.index)}: referral link with no disclosure nearby`);
}

console.log('\n  [hygiene]');
const secrets = [/sk-ant-[A-Za-z0-9_-]{10,}/, /\bAKIA[0-9A-Z]{16}\b/, /\bgh[pousr]_[A-Za-z0-9]{30,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\bAIza[0-9A-Za-z_-]{35}\b/, /\bxox[abpr]-[A-Za-z0-9-]{10,}/];
const hit = secrets.find((r) => r.test(html));
hit ? bad('possible secret matches ' + hit) : good('no secrets found');
/\beval\s*\(|new\s+Function\s*\(/.test(html) ? bad('uses eval or new Function') : good('no eval / new Function');

console.log('\n  [repo standards]');
for (const f of ['README.md', 'LICENSE', 'LICENSE-DOCS', 'NOTICE', 'CONTRIBUTING.md', 'CODE_OF_CONDUCT.md',
  'SECURITY.md', 'SUPPORT.md', 'PRIVACY.md', 'THIRD_PARTY_LICENSES.md', 'GOVERNANCE.md', 'MAINTAINERS.md', 'CHANGELOG.md', '.github/CODEOWNERS']) {
  existsSync(join(ROOT, f)) ? good(f) : bad('missing ' + f);
}

console.log(fail ? `\n  ${fail} problem(s)\n` : '\n  all checks passed\n');
process.exit(fail ? 1 : 0);
