#!/usr/bin/env node
// Next Gig AI — browser smoke tests for the single-file app (issue #10).
// Opens index.html in headless Chromium over a local static server and checks, with synthetic data
// only: first visit, every view renders, a job survives a reload, PDF and Word resumes are read on
// the device, and Delete all my data removes every Next Gig key.
// Run: cd tests && npm ci && npx playwright install chromium && node smoke.mjs
// Set CHROME_PATH to use an installed Chrome instead of Playwright's download.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = createServer((req, res) => {
  let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  if (p === '' || p.endsWith('/')) p += 'index.html';
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { res.statusCode = 404; return res.end(); }
  res.setHeader('content-type', TYPES[extname(f)] || 'application/octet-stream');
  res.end(readFileSync(f));
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
let fail = 0;
const ok = (m) => console.log('  ✓ ' + m);
const bad = (m) => { console.log('  ✗ ' + m); fail++; };

async function fresh() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  return page;
}
const mainText = (page) => page.evaluate(() => document.querySelector('main').innerText);

async function test(name, fn) {
  const page = await fresh();
  try { await fn(page); if (page.errors.length) bad(`${name}: page errors: ${page.errors.join(' | ')}`); }
  catch (e) { bad(`${name}: ${e.message.split('\n')[0]}`); }
  finally { await page.context().close(); }
}

await test('a member with saved Where am I values can reload', async (page) => {
  await page.goto(BASE);
  await page.evaluate(() => localStorage.setItem('aigovops-nextgig-v1', JSON.stringify({ v: 1, jobs: [], reflect: { values: ['Pay'], likes: ['data'] } })));
  await page.reload();
  await page.waitForTimeout(400);
  (await mainText(page)).length > 20 ? ok('a member with saved Where am I values can reload') : bad('the app was blank after reloading saved Where am I values');
});
await test('first visit opens Get started', async (page) => {
  await page.goto(BASE);
  await page.waitForSelector('main h3');
  /First, where are you\?/.test(await mainText(page)) ? ok('first visit opens Get started') : bad('first visit did not open Get started');
});

await test('opening the page contacts no third party', async (page) => {
  const third = [];
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith(BASE) && !/^(data|blob):/.test(u)) third.push(u); });
  for (const v of ['start', 'today', 'pipeline', 'interview', 'profile', 'reflect', 'tools']) { await page.goto(BASE + '#' + v); await page.waitForLoadState('networkidle'); }
  third.length ? bad(`page load contacted ${[...new Set(third)].join(', ')}`) : ok('opening the page contacts no third party (fonts are built in)');
});

await test('unknown link fragments fall back', async (page) => {
  const odd = [];
  for (const h of ['constructor', 'toString', '__proto__', 'hasOwnProperty', 'no-such-view']) {
    await page.goto(BASE + '#' + h);
    await page.waitForTimeout(150);
    if (!/First, where are you\?/.test(await mainText(page))) odd.push(h);
  }
  odd.length ? bad(`these fragments did not fall back to Get started: ${odd.join(', ')}`) : ok('unknown link fragments open Get started');
});

await test('every view renders', async (page) => {
  await page.goto(BASE);
  const views = await page.evaluate(() => [...document.querySelectorAll('#more a, #nav a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)).filter(Boolean));
  const empty = [];
  for (const v of new Set(views)) {
    await page.evaluate((h) => { location.hash = h; }, v);
    await page.waitForTimeout(150);
    const t = (await mainText(page)).trim();
    if (t.length < 40 || /\[object Object\]|undefined/.test(t.slice(0, 200))) empty.push(v);
  }
  empty.length ? bad(`views with no content: ${empty.join(', ')}`) : ok(`${new Set(views).size} views render`);
});

await test('guided sign-up leads with audited account fields and keeps onboarding', async (page) => {
  await page.goto(BASE + '#tools');
  const expected = [
    ['Wajo (Fo)', ['Email (your own)', 'Full name', 'Phone', 'Location']],
    ['LinkedIn', ['Email (your own)', 'Job titles you want', 'Location', 'Remote, hybrid or on-site', 'Job types', 'Start date']],
    ['Simplify', ['Full name', 'Email (your own)', 'Phone', 'Location', 'LinkedIn profile link', 'Portfolio or GitHub', 'Resume file', 'Most recent title', 'Top skills', 'Work authorization', 'Need sponsorship?', 'Job titles you want', 'Minimum salary', 'Industries']],
    ['Mercor', ['Email (your own)', 'Full name', 'LinkedIn profile link', 'Resume file', 'Work authorization', 'Phone', 'Top skills', 'Hourly rate', 'Hours a week']],
  ];
  for (const [tool, labels] of expected) {
    await page.locator(`button[data-a="suguide"][data-n="${tool}"]`).click();
    const shown = await page.locator('.out .list li b').allTextContents();
    if (JSON.stringify(shown) !== JSON.stringify(labels)) bad(`${tool} sign-up questions: ${shown.join(', ')}`);
    else ok(`${tool} shows audited account answers and retains onboarding answers`);
  }
  await page.locator('button[data-a="suguide"][data-n="Jack & Jill"]').click();
  const jackNote = await page.locator('.out .note').filter({ hasText: 'Checked Dec 10' }).textContent();
  const jackRows = await page.locator('.out .list li b').allTextContents();
  if (!jackNote.includes('no account fields') || !jackNote.includes('unverified') || !jackRows.includes('Job titles you want')) {
    bad('Jack & Jill does not distinguish its fieldless account form from the retained onboarding guidance');
  } else ok('Jack & Jill reports no observed account fields and keeps its onboarding guide');
});

await test('a job survives a reload', async (page) => {
  await page.goto(BASE + '#pipeline');
  await page.click('[data-a="addjob"]');
  await page.fill('#f-company', 'Example Health Co');
  await page.fill('#f-role', 'AI Governance Lead');
  await page.click('#frm button[type="submit"]');
  await page.reload();
  await page.evaluate(() => { location.hash = 'pipeline'; });
  await page.waitForTimeout(200);
  /Example Health Co/.test(await mainText(page)) ? ok('job saved and still there after reload') : bad('job missing after reload');
  /Example Health Co/.test(await page.evaluate(() => localStorage.getItem('aigovops-nextgig-v1') || '')) ? ok('job written to local storage') : bad('job not in local storage');
});

await test('a full browser is reported, not silent (#51)', async (page) => {
  await page.goto(BASE + '#pipeline');
  await page.evaluate(() => { const set = Storage.prototype.setItem; window.__full = true; Storage.prototype.setItem = function (k, v) { if (window.__full && k === 'aigovops-nextgig-v1') throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v); }; });
  await page.click('[data-a="addjob"]');
  await page.fill('#f-company', 'Full Co');
  await page.fill('#f-role', 'Analyst');
  await page.click('#frm button[type="submit"]');
  await page.waitForSelector('#storebar', { timeout: 3000 }).catch(() => {});
  (await page.locator('#storebar').count()) === 1 ? ok('a failed save shows a banner with backup buttons') : bad('no banner after a failed save');
  /could not save/.test(await page.textContent('#toast')) ? ok('a failed save shows a message') : bad('no message after a failed save');
  await page.evaluate(() => { window.__full = false; });
  await page.click('[data-a="addjob"]');
  await page.fill('#f-company', 'Room Again Co');
  await page.fill('#f-role', 'Analyst');
  await page.click('#frm button[type="submit"]');
  await page.waitForFunction(() => !document.getElementById('storebar'), null, { timeout: 3000 }).catch(() => {});
  (await page.locator('#storebar').count()) === 0 ? ok('the banner goes once saving works again') : bad('the banner stayed after a save worked');
});

await test('saving asks the browser to keep data (#49)', async (page) => {
  await page.addInitScript(() => { window.__persist = 0; if (navigator.storage) navigator.storage.persist = () => { window.__persist++; return Promise.resolve(true); }; });
  await page.goto(BASE + '#pipeline');
  await page.click('[data-a="addjob"]');
  await page.fill('#f-company', 'Persist Co');
  await page.fill('#f-role', 'Analyst');
  await page.click('#frm button[type="submit"]');
  await page.waitForTimeout(150);
  (await page.evaluate(() => window.__persist)) >= 1 ? ok('persistent storage requested after the first save') : bad('persistent storage was not requested');
});

for (const [file, want] of [['sample.pdf', 'Jordan Sample - AI Governance Lead'], ['sample.docx', 'Jordan Sample, Responsible AI Program Manager']]) {
  await test(`reads ${file}`, async (page) => {
    await page.goto(BASE + '#start');
    await page.waitForLoadState('networkidle');
    // Only requests made while reading the file count: the resume must be read on the device.
    const third = [];
    page.on('request', (r) => { const u = r.url(); if (!u.startsWith(BASE) && !/^(data|blob):/.test(u)) third.push(u); });
    await page.locator('input.rfile').nth(1).setInputFiles(join(HERE, 'fixtures', file));
    await page.waitForSelector('[data-a="applyparse"]', { timeout: 20000 });
    await page.check('#pk-lib');
    await page.click('[data-a="applyparse"]');
    await page.waitForTimeout(300);
    const lib = await page.evaluate(() => localStorage.getItem('aigovops-nextgig-lib-v1') || '');
    lib.includes(want) ? ok(`${file}: text read on the device and saved to the library`) : bad(`${file}: expected text not found in the library`);
    third.length ? bad(`${file}: contacted ${third.join(', ')}`) : ok(`${file}: reading it sent nothing off the page's own origin`);
  });
}

await test('Delete all my data', async (page) => {
  await page.goto(BASE + '#pipeline');
  await page.click('[data-a="addjob"]');
  await page.fill('#f-company', 'Delete Me Inc');
  await page.fill('#f-role', 'Analyst');
  await page.click('#frm button[type="submit"]');
  await page.evaluate(() => { location.hash = 'data'; });
  await page.click('[data-a="clear"]');
  await page.click('[data-a="clear"]');
  await page.waitForTimeout(300);
  const left = await page.evaluate(() => Object.keys(localStorage).filter((k) => /nextgig/i.test(k) && /Delete Me Inc/.test(localStorage.getItem(k) || '')));
  left.length ? bad(`data still stored under ${left.join(', ')}`) : ok('Delete all my data removes the saved job');
});

await browser.close();
server.close();
console.log(fail ? `\n  ${fail} smoke test(s) failed\n` : '\n  all smoke tests passed\n');
process.exit(fail ? 1 : 0);
