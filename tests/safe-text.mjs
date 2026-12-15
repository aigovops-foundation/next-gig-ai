#!/usr/bin/env node
// Next Gig AI — safe-text test for the single-file app (ADR 0012).
// Every value a member stores is untrusted. This fills every text field of a full sample member
// (jobs, contacts, profile, kit, coffee, reflect, story, library, buddies) with HTML and script
// payloads, then opens every view. It passes only if no payload becomes an element or runs, and the
// payload text is still shown as plain text.
// Run: cd tests && npm ci && node safe-text.mjs   (set CHROME_PATH to use an installed Chrome)
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const server = createServer((req, res) => {
  let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  if (p === '' || p.endsWith('/')) p += 'index.html';
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { res.statusCode = 404; return res.end(); }
  res.setHeader('content-type', extname(f) === '.html' ? 'text/html' : /^\.m?js$/.test(extname(f)) ? 'text/javascript' : 'application/octet-stream');
  res.end(readFileSync(f));
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
let fail = 0;
const check = (cond, yes, no) => { console.log(cond ? '  ✓ ' + yes : '  ✗ ' + no); if (!cond) fail++; };

// Payloads that break out of text, attributes (both quote styles) and URLs.
const P = `"'><img src=x data-pwn=1 onerror="window.__pwn=1"><svg data-pwn=1 onload="window.__pwn=2"></svg>`;
const URLP = 'javascript:window.__pwn=3';
// Keys whose values are picked from fixed lists; the app drops anything else, so leave them valid.
const KEEP = ['stage', 'id', 'use', 'how', 'v', 'status', 'kind', 'mode', 'lvl', 'level', 'state', 'd', 'date', 'next', 'applied', 'at'];

const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
page.on('dialog', (d) => d.dismiss());
await page.goto(BASE);
await page.waitForTimeout(300);
const counts = await page.evaluate(({ P, URLP, KEEP }) => {
  let n = 0;
  const walk = (x, k) => {
    if (typeof x === 'string') { if (KEEP.includes(k) || /^\d{4}-\d\d-\d\d$/.test(x)) return x; n++; return /^https?:/.test(x) || /url|link|href/i.test(k || '') ? URLP : x + P; }
    if (Array.isArray(x)) return x.map((v) => walk(v, k));
    if (x && typeof x === 'object') { const o = {}; for (const [kk, v] of Object.entries(x)) o[kk] = walk(v, kk); return o; }
    return x;
  };
  const s = walk(demoState());
  s.sample = false;
  for (const k of Object.keys(localStorage)) localStorage.removeItem(k);
  localStorage.setItem('aigovops-nextgig-v1', JSON.stringify(s));
  localStorage.setItem('aigovops-nextgig-lib-v1', JSON.stringify([{ id: 'a1', name: 'cv' + P, text: 'text' + P, ok: true, d: '2026-12-01' }]));
  return { strings: n };
}, { P, URLP, KEEP });
const appDir = join(ROOT, 'src/app');
counts.views = [...new Set(readdirSync(appDir).filter((f) => f.endsWith('.js')).flatMap((f) => [...readFileSync(join(appDir, f), 'utf8').matchAll(/^\s*V\.([a-z]+)\s*=/gm)].map((m) => m[1])))];
check(counts.strings > 50, `planted payloads in ${counts.strings} stored text fields`, `only ${counts.strings} fields were planted`);
await page.reload();
await page.waitForTimeout(400);
const skip = page.locator('[data-a="vfskip"]');
if (await skip.count()) await skip.first().click().catch(() => {});
let bad = [];
let shown = 0;
for (const v of counts.views) {
  await page.evaluate((h) => { location.hash = h; }, v);
  await page.waitForTimeout(120);
  const r = await page.evaluate(() => ({
    els: document.querySelectorAll('[data-pwn]').length,
    js: [...document.querySelectorAll('a[href]')].filter((a) => /^javascript:/i.test(a.getAttribute('href')) && !a.hasAttribute('data-af')).length,
    pwn: window.__pwn || 0,
    text: document.body.innerText.includes('<img src=x data-pwn=1'),
  }));
  if (r.els || r.js || r.pwn) bad.push(`${v}: ${r.els} injected element(s), ${r.js} javascript: link(s), script ran=${r.pwn}`);
  if (r.text) shown++;
}
check(!bad.length, `no payload became an element, link or script in any of ${counts.views.length} views`, 'unsafe rendering: ' + bad.join('; '));
check(shown >= 5, `the payloads are shown as plain text (seen in ${shown} views)`, `payload text appeared in only ${shown} views: the test may not be exercising rendering`);
check(!errors.length, 'no page errors', 'page errors: ' + errors.join(' | ').slice(0, 400));
await browser.close();
server.close();
console.log(fail ? `\n  ${fail} safe-text check(s) failed\n` : '\n  all safe-text checks passed\n');
process.exit(fail ? 1 : 0);
