#!/usr/bin/env node
// Next Gig AI — tests for "My data file", the passphrase-locked file that holds all of a member's data.
// Checks, in headless Chromium with synthetic data only:
//  1. The saved file is encrypted: the member's data never appears in it in plain text, and saving it
//     sends nothing anywhere.
//  2. Opening it on a fresh browser restores everything; with "keep a copy" off, nothing is written to
//     browser storage or the account, even after more edits, and Close and forget leaves nothing behind.
//  3. A wrong passphrase, a changed body or a changed header loads nothing and changes nothing.
//  4. A validly encrypted file with hostile contents (markup in ids and names, bad links, odd types) is
//     sanitized: no script runs, and bad links are dropped.
//  5. Signed in, a file-only session never writes to the account; with "keep a copy" on, writes stay
//     under the member's own data/users/<id>/ path.
//  6. The sample walkthrough blocks saving and opening data files.
// Run: cd tests && npm ci && npx playwright install chromium && node datafile.mjs
// Set CHROME_PATH to use an installed Chrome instead of Playwright's download.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join, dirname, extname, normalize } from 'node:path';
import { tmpdir } from 'node:os';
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
const check = (cond, yes, no) => (cond ? ok(yes) : bad(no));

// A unique string planted in the member's data. If it ever shows up in a request, data left the page.
const MARK = 'Zq7Private' + Date.now().toString(36);
// Names that exist only in the made-up sample person's data.
const SAMPLE = /Northwind AI|Priya Shah|Grace Kim|Jordan resume \(sample\)/;

// Stand-in for the claude.ai runtime: window.claude.use('user'|'db') for one signed-in person.
// Every db path the page touches is recorded in window.__dbLog; documents live in window.__dbStore.
function fakeClaude(uid) {
  return `(() => {
    const store = {}; const log = window.__dbLog = []; window.__dbStore = store;
    const snap = (id, v) => ({ id, exists: v !== undefined, metadata: { fromCache: false }, data: () => v });
    const doc = (path) => ({
      async get() { log.push(['get', path]); return snap(path.split('/').pop(), store[path]); },
      async set(v) { log.push(['set', path, JSON.stringify(v)]); store[path] = v; },
      async delete() { log.push(['delete', path]); delete store[path]; },
    });
    const collection = (path) => ({
      doc: (k) => doc(path + '/' + k),
      async get() { log.push(['list', path]); return { docs: Object.keys(store).filter((k) => k.startsWith(path + '/')).map((k) => snap(k.slice(path.length + 1), store[k])) }; },
    });
    const user = { async id() { return ${JSON.stringify(uid)}; }, async me() { return { name: ${JSON.stringify(uid)} + ' Tester', email: ${JSON.stringify(uid)} + '@example.com' }; } };
    window.claude = { use: async (n) => (n === 'user' ? user : n === 'db' ? { collection, doc } : null) };
  })();`;
}

async function fresh(ctx) {
  const page = await (ctx || (await browser.newContext({ viewport: { width: 390, height: 844 } }))).newPage();
  page.errors = []; page.outbound = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(BASE) && !/^(data|blob):/.test(u)) page.outbound.push({ url: u, method: r.method(), body: r.postData() || '' });
  });
  return page;
}
async function test(name, fn, ctx) {
  const page = await fresh(ctx);
  try { await fn(page); if (page.errors.length) bad(`${name}: page errors: ${page.errors.join(' | ')}`); }
  catch (e) { bad(`${name}: ${e.message.split('\n')[0]}`); }
  finally { if (!ctx) await page.context().close(); }
}
const mainText = (page) => page.evaluate(() => document.querySelector('main').innerText);
const stored = (page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith('aigovops-nextgig')).map((k) => [k, localStorage.getItem(k)])));
async function addJob(page, company) {
  await page.evaluate(() => { location.hash = 'pipeline'; });
  await page.click('[data-a="addjob"]');
  await page.fill('#f-company', company);
  await page.fill('#f-role', 'AI Governance Lead');
  await page.click('#frm button[type="submit"]');
}
const go = (page, h) => page.evaluate((x) => { location.hash = x; }, h).then(() => page.waitForTimeout(150));


const PASS = 'correct horse battery staple';
const enc = new TextEncoder();
const b64 = (u) => Buffer.from(u).toString('base64');
// Builds a validly locked data file in Node, the same way the app does, so hostile contents can be tested.
async function seal(payload, pass = PASS, iter = 600000) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const h = { nextgig: 'next-gig-data-file', v: 1, kdf: 'PBKDF2-SHA256/AES-256-GCM', iter, salt: b64(salt), iv: b64(iv) };
  const km = await crypto.subtle.importKey('raw', enc.encode(pass.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const aad = enc.encode(['next-gig-data-file', h.v, h.kdf, h.iter, h.salt, h.iv].join('|'));
  h.ct = b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad }, key, enc.encode(JSON.stringify(payload))));
  return JSON.stringify(h);
}
const TMP = mkdtempSync(join(tmpdir(), 'ng-file-'));
const put = (name, text) => { const f = join(TMP, name); writeFileSync(f, text); return f; };

async function saveFile(page, pass = PASS) {
  await go(page, 'data');
  await page.click('button[data-a="vfsave"]');
  await page.fill('#vf-p1', pass);
  await page.fill('#vf-p2', pass);
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('#vfs button[type="submit"]')]);
  const f = join(TMP, 'saved-' + Date.now() + '.nextgig');
  await dl.saveAs(f);
  return f;
}
async function openFile(page, file, pass = PASS, keep = false) {
  await go(page, 'data');
  await page.click('button[data-a="vfopen"]');
  await page.setInputFiles('#vf-f', file);
  await page.fill('#vf-p', pass);
  if (keep) await page.check('#vf-keep');
  await page.click('#vfo button[type="submit"]');
  await page.waitForFunction(() => { const e = document.getElementById('vf-err'); return !document.getElementById('dlg').open || (e && e.textContent && !/Unlocking/.test(e.textContent)); }, null, { timeout: 30000 });
  return page.evaluate(() => (document.getElementById('dlg').open ? document.getElementById('vf-err').textContent : ''));
}
const pipelineText = async (page) => { await go(page, 'pipeline'); return mainText(page); };

let saved;
console.log('\n  [save: one locked file, sent nowhere]');
await test('save', async (page) => {
  await page.goto(BASE);
  await addJob(page, MARK + ' Health');
  await page.waitForTimeout(200);
  saved = await saveFile(page);
  const text = readFileSync(saved, 'utf8');
  const h = JSON.parse(text);
  check(h.nextgig === 'next-gig-data-file' && h.iter === 600000 && typeof h.ct === 'string', 'the file has the locked format (PBKDF2 600,000 rounds, AES-GCM)', 'unexpected file format');
  check(!text.includes(MARK) && !text.includes('AI Governance Lead'), 'the member’s data is not readable in the file', 'member data is readable in the saved file');
  const leak = page.outbound.filter((r) => (r.url + r.body).includes(MARK) || r.method !== 'GET');
  check(!leak.length, 'saving sends nothing off the page', `sent ${leak.map((r) => r.method + ' ' + r.url).join(', ')}`);
});

console.log('\n  [open on a fresh browser: file only, nothing kept]');
await test('open file-only', async (page) => {
  await page.goto(BASE);
  const err = await openFile(page, saved, 'not the passphrase');
  check(/Wrong passphrase/.test(err), 'a wrong passphrase is refused', `wrong passphrase gave: ${err || 'no error'}`);
  await page.keyboard.press('Escape');
  check(!(await pipelineText(page)).includes(MARK), 'nothing loads after a wrong passphrase', 'data loaded after a wrong passphrase');
  const err2 = await openFile(page, saved);
  check(!err2, 'the right passphrase opens the file', `open failed: ${err2}`);
  check((await pipelineText(page)).includes(MARK), 'the job is back after opening the file', 'job missing after opening the file');
  await addJob(page, MARK + ' Second');
  await page.waitForTimeout(700);
  check(!JSON.stringify(await stored(page)).includes(MARK), 'file-only: nothing is written to browser storage, even after edits', 'file data was written to browser storage');
  check(/Unsaved changes/.test(await mainText(page)), 'unsaved changes are flagged', 'no unsaved-changes notice');
  await page.click('button[data-a="vfclose"]');
  await Promise.all([page.waitForEvent('load'), page.click('button[data-a="vfclose"]')]);
  await page.waitForTimeout(300);
  check(!(await pipelineText(page)).includes(MARK) && !JSON.stringify(await stored(page)).includes(MARK), 'Close and forget leaves nothing on the page or in storage', 'data left behind after Close and forget');
  const leak = page.outbound.filter((r) => (r.url + r.body).includes(MARK) || r.method !== 'GET');
  check(!leak.length, 'opening and editing sends nothing off the page', `sent ${leak.map((r) => r.method + ' ' + r.url).join(', ')}`);
});

console.log('\n  [changed or damaged files load nothing]');
await test('tampering', async (page) => {
  await page.goto(BASE);
  await addJob(page, 'Keep Me Co');
  const h = JSON.parse(readFileSync(saved, 'utf8'));
  const flip = (t) => { const b = Buffer.from(t, 'base64'); b[b.length - 20] ^= 1; return b.toString('base64'); };
  const cases = [
    ['changed body', put('body.nextgig', JSON.stringify({ ...h, ct: flip(h.ct) })), /Wrong passphrase, or the file was changed/],
    ['changed header (rounds)', put('iter.nextgig', JSON.stringify({ ...h, iter: 600001 })), /Wrong passphrase, or the file was changed/],
    ['absurd rounds', put('huge.nextgig', JSON.stringify({ ...h, iter: 999999999 })), /damaged or from a newer version/],
    ['not a data file', put('plain.nextgig', '{"v":1,"jobs":[]}'), /not a Next Gig data file/],
    ['not JSON', put('junk.nextgig', '<script>window.__x=1</script>'), /not a Next Gig data file/],
  ];
  for (const [name, f, re] of cases) {
    const err = await openFile(page, f);
    check(re.test(err), `${name}: refused`, `${name}: gave "${err}"`);
    await page.keyboard.press('Escape');
  }
  const t = await pipelineText(page);
  check(t.includes('Keep Me Co') && !t.includes(MARK), 'the data on the page is unchanged after every refusal', 'data changed after a refused file');
  check(!(await page.evaluate(() => window.__x)), 'no script ran', 'a script ran');
});

console.log('\n  [hostile contents are sanitized]');
await test('hostile', async (page) => {
  const evil = '<img src=x onerror="window.__x=1">';
  const f = put('evil.nextgig', await seal({
    app: 'next-gig', v: 1,
    state: { jobs: [{ id: '"><img src=x onerror="window.__x=2">', company: evil, role: evil, stage: 'Applied' }, 'nope', null], contacts: { a: 1 }, profile: { name: evil }, kit: { phone: evil, salary: 12, bogus: 'x' }, reflect: { values: [evil, 'Pay'] } },
    lib: [{ id: '../../x', name: evil, text: evil, ok: true }, 7],
    bud: { ph: [{ n: evil, u: 'javascript:alert(1)', h: 'x'.repeat(500) }, { n: '' }], li: 'nope', at: 'later' },
  }));
  await page.goto(BASE);
  const err = await openFile(page, f);
  check(!err, 'a validly locked file with odd contents opens', `refused: ${err}`);
  for (const v of ['today', 'pipeline', 'network', 'buddies', 'interview', 'tools', 'reflect', 'profile', 'data']) await go(page, v);
  await page.waitForTimeout(300);
  check(!(await page.evaluate(() => window.__x)), 'no script from the file ran in any view', 'a script from the file ran');
  check(!(await page.evaluate(() => document.querySelectorAll('main img[onerror]').length)), 'no markup from the file was inserted', 'markup from the file was inserted');
  await go(page, 'buddies');
  check(!(await page.evaluate(() => [...document.querySelectorAll('main a')].some((a) => /^javascript:/i.test(a.getAttribute('href') || '')))), 'a javascript: link from the file is dropped', 'a javascript: link was kept');
});

console.log('\n  [signed in: file-only never touches the account]');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(fakeClaude('alice'));
  await test('signed in, file only', async (page) => {
    await page.goto(BASE);
    await page.waitForFunction(() => /Signed in/.test(document.getElementById('acct').textContent), null, { timeout: 15000 });
    const err = await openFile(page, saved);
    check(!err, 'the file opens while signed in', `open failed: ${err}`);
    await addJob(page, MARK + ' Third');
    await page.waitForTimeout(900);
    const log = await page.evaluate(() => window.__dbLog);
    check(!log.some(([k, , v]) => k === 'set' && String(v).includes(MARK)), 'nothing from the file is written to the account', 'file data was written to the account');
  }, ctx);
  await ctx.close();
}
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(fakeClaude('bob'));
  await test('signed in, keep a copy', async (page) => {
    await page.goto(BASE);
    await page.waitForFunction(() => /Signed in/.test(document.getElementById('acct').textContent), null, { timeout: 15000 });
    const err = await openFile(page, saved, PASS, true);
    check(!err, 'the file opens with "keep a copy" on', `open failed: ${err}`);
    await page.waitForTimeout(900);
    const log = await page.evaluate(() => window.__dbLog);
    const foreign = log.filter(([, p]) => !p.startsWith('data/users/bob/') && p !== 'data/users/bob');
    check(log.some(([k, p, v]) => k === 'set' && p === 'data/users/bob/state' && String(v).includes(MARK)), 'the copy is saved to bob’s own state', 'copy not saved to bob’s state');
    check(!foreign.length, 'every write is under data/users/bob/', `touched ${foreign.map((x) => x[1]).join(', ')}`);
  }, ctx);
  await ctx.close();
}


console.log('\n  [your saved copy here is safe around a file visit]');
await test('stored copy', async (page) => {
  await page.goto(BASE);
  await addJob(page, 'Stored Co');
  await page.waitForTimeout(200);
  const err = await openFile(page, saved);
  check(!err, 'the file opens over an existing browser copy', `open failed: ${err}`);
  await page.evaluate(() => { window.__tail = 1; });
  await page.click('button[data-a="vfclose"]');
  await Promise.all([page.waitForEvent('load'), page.click('button[data-a="vfclose"]')]);
  await page.waitForTimeout(300);
  check(!(await page.evaluate(() => window.__tail)), 'Close and forget reloads the page, so nothing held in the tab survives', 'the tab kept its memory after Close and forget');
  const t = await pipelineText(page);
  check(t.includes('Stored Co') && !t.includes(MARK), 'after closing, the browser’s own saved copy is back, unchanged', 'the saved copy was not restored after closing');
  await addJob(page, 'After Close Co');
  await page.waitForTimeout(200);
  const st = JSON.stringify(await stored(page));
  check(st.includes('Stored Co') && st.includes('After Close Co'), 'a later edit adds to the saved copy instead of overwriting it', 'the saved copy was overwritten after closing');
});

console.log('\n  [keep a copy, then keep nothing here]');
await test('keep then forget', async (page) => {
  await page.goto(BASE);
  const err = await openFile(page, saved, PASS, true);
  check(!err, 'the file opens with "keep a copy" on', `open failed: ${err}`);
  check(JSON.stringify(await stored(page)).includes(MARK), 'the copy is kept in this browser', 'no copy kept in this browser');
  await addJob(page, 'Newer Edit Co');
  await page.waitForTimeout(200);
  check(/Unsaved changes/.test(await mainText(page)), 'an edit after keeping a copy marks the file out of date', 'the file was not marked out of date');
  await page.click('button[data-a="vfonly"]');
  await page.click('button[data-a="vfonly"]');
  await page.waitForTimeout(300);
  check(JSON.stringify(await stored(page)).includes('Newer Edit Co'), '"Keep nothing here" refuses while the file is out of date', 'the browser copy was removed while the file was out of date');
});

console.log('\n  [sample walkthrough]');
await test('walkthrough', async (page) => {
  await page.goto(BASE + '#data');
  await page.click('button[data-a="demostart"]');
  await go(page, 'data');
  await page.click('button[data-a="vfsave"]');
  check(!(await page.evaluate(() => document.getElementById('dlg').open)), 'saving a data file is blocked in the walkthrough', 'the save dialog opened in the walkthrough');
  await page.click('button[data-a="vfopen"]');
  check(!(await page.evaluate(() => document.getElementById('dlg').open)), 'opening a data file is blocked in the walkthrough', 'the open dialog opened in the walkthrough');
});

await browser.close();
server.close();
console.log(fail ? `\n  ${fail} data file check(s) failed\n` : '\n  all data file checks passed\n');
process.exit(fail ? 1 : 0);
