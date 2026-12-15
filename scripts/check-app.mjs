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
// The GitHub Pages build (ADR 0017) loads the readers from vendor/ instead, pinned by SRI hashes.
const sriMap = html.match(/window\.NG_SRI=(\{[^}]*\})/);
const pins = sriMap ? JSON.parse(sriMap[1]) : {};
for (const [name, pin] of Object.entries(pins)) {
  const want = lock[name];
  const f = join(ROOT, 'vendor', name);
  if (!want) { bad(`pinned ${name} is not in scripts/vendor-lock.json`); continue; }
  if (!existsSync(f)) { bad(`vendor/${name} is missing`); continue; }
  const bytes = readFileSync(f);
  const sha = createHash('sha256').update(bytes).digest('hex');
  const s384 = 'sha384-' + createHash('sha384').update(bytes).digest('base64');
  if (sha !== want.sha256) bad(`vendor/${name} sha256 ${sha} != lock ${want.sha256}`);
  else if (pin !== s384) bad(`vendor/${name}: page pins ${pin}, file is ${s384}`);
  else good(`vendor/${name} (${want.name} ${want.version}) matches lock and its SRI pin`);
}
for (const name of Object.keys(lock)) if (name !== 'fonts' && !(name in inl) && !(name in pins)) bad(`lock lists ${name} but the page neither inlines nor pins it`);

// Fonts inlined as data: URIs in @font-face must match the "fonts" section of the lock, by name.
const fontLock = lock.fonts || {};
const fontSeen = new Set();
for (const m of html.matchAll(/\/\* font: ([\w.-]+) \*\/src:url\(data:font\/woff2;base64,([A-Za-z0-9+/=]+)\)/g)) {
  const want = fontLock[m[1]];
  const got = createHash('sha256').update(Buffer.from(m[2], 'base64')).digest('hex');
  fontSeen.add(m[1]);
  if (!want) bad(`inlined font ${m[1]} is not in scripts/vendor-lock.json "fonts"`);
  else if (want.sha256 !== got) bad(`inlined font ${m[1]} sha256 ${got} != lock ${want.sha256}`);
  else good(`inlined font ${m[1]} matches lock`);
}
const fontData = (html.match(/url\(data:font\//g) || []).length;
if (fontData !== fontSeen.size) bad(`${fontData} inlined fonts but ${fontSeen.size} carry a /* font: name */ tag checked against the lock`);
for (const name of Object.keys(fontLock)) if (!fontSeen.has(name)) bad(`lock lists font ${name} but the page does not inline it`);

// Opening the page must not contact third parties (fonts, analytics, CDNs) before the member acts;
// PRIVACY.md promises it (issue #7). A regex guard over the common forms, not a full parser:
// <link> to another origin (any quoting, protocol-relative too), CSS @import in url() or string
// form, and any CSS url() to another origin (which covers @font-face src).
const ext = String.raw`(?:https?:)?\/\/`;
let thirdParty = 0;
for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
  const href = (m[0].match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i) || []).slice(1).find(Boolean) || '';
  if (new RegExp('^' + ext, 'i').test(href) && /\brel\s*=\s*["']?[^"'>]*\b(stylesheet|preconnect|preload|dns-prefetch|prefetch|modulepreload)\b/i.test(m[0])) { bad(`line ${lineOf(html, m.index)}: page load fetches ${href}`); thirdParty++; }
}
for (const m of html.matchAll(new RegExp(String.raw`@import\s+(?:url\(\s*)?["']?` + ext, 'gi'))) { bad(`line ${lineOf(html, m.index)}: CSS @import from another origin`); thirdParty++; }
for (const m of html.matchAll(new RegExp(String.raw`url\(\s*["']?` + ext + String.raw`[^)]*\)`, 'gi'))) {
  // Only CSS url() inside <style> blocks or style attributes loads on open; skip JavaScript strings.
  const before = html.lastIndexOf('<style', m.index), closed = html.lastIndexOf('</style>', m.index);
  if (before > closed) { bad(`line ${lineOf(html, m.index)}: CSS loads ${m[0].slice(0, 80)}`); thirdParty++; }
}
if (!thirdParty) good('no third-party stylesheet, font or CSS loads');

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

// Routes come from location.hash, which anyone can set. Looking one up as V[h] alone matches
// inherited members such as #constructor or #toString (issue #12), so require an own-property check.
/view=V\[h\]\?/.test(html) ? bad('route lookup V[h] needs an own-property check (hasOwnProperty.call)') : good('route lookup checks own properties');

console.log('\n  [repo standards]');
for (const f of ['README.md', 'LICENSE', 'LICENSE-DOCS', 'NOTICE', 'CONTRIBUTING.md', 'CODE_OF_CONDUCT.md',
  'SECURITY.md', 'SUPPORT.md', 'PRIVACY.md', 'THIRD_PARTY_LICENSES.md', 'GOVERNANCE.md', 'MAINTAINERS.md', 'CHANGELOG.md', '.github/CODEOWNERS']) {
  existsSync(join(ROOT, f)) ? good(f) : bad('missing ' + f);
}

console.log(fail ? `\n  ${fail} problem(s)\n` : '\n  all checks passed\n');
process.exit(fail ? 1 : 0);
