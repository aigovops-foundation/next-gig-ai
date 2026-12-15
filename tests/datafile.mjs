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
//  7. A first visit offers to create the data file: it needs a matching passphrase and a ticked
//     "can't be recovered" box, "Only in my data file" leaves nothing in the browser, the passphrase
//     is never stored, and Skip hides the offer for good.
//  8. Pick your tools: right after creating the file, the member picks services, sees what each asks,
//     chooses saved answers or copy-and-paste per service, and can override an answer for one service.
//     Choices travel in the locked file, nothing lands in browser storage, and bad entries are dropped.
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
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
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
const go = (page, h) => page.evaluate((x) => { location.hash = x; }, h).then(() => page.waitForTimeout(150)).then(() => h === 'start' && page.evaluate(() => { const d = document.getElementById('frmore'); if (d) d.open = true; }));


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
  await page.check('#vf-ack');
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

console.log('\n  [a file with other supported rounds still opens after saving again]');
await test('rounds kept on re-save', async (page) => {
  const f = put('rounds.nextgig', await seal({ app: 'next-gig', v: 1, state: { jobs: [{ id: 'r1', company: 'Rounds Co', role: 'Analyst', stage: 'Applied' }] }, lib: [], bud: {} }, PASS, 200000));
  await page.goto(BASE);
  const err = await openFile(page, f);
  check(!err, 'a file locked with 200,000 rounds opens', `refused: ${err}`);
  await addJob(page, 'Resaved Co');
  await go(page, 'data');
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('button[data-a="vfsave"]')]);
  const again = join(TMP, 'rounds-again.nextgig');
  await dl.saveAs(again);
  check(JSON.parse(readFileSync(again, 'utf8')).iter === 200000, 'saving again keeps the file\'s rounds in its header', 'the header rounds changed on save');
  const ctx = await browser.newContext();
  const p2 = await ctx.newPage();
  await p2.goto(BASE);
  const err2 = await openFile(p2, again);
  check(!err2 && /Resaved Co/.test(await pipelineText(p2)), 'the re-saved file opens with the new change', `re-saved file did not open: ${err2}`);
  await ctx.close();
});

console.log('\n  [an old buddy list in a data file is deleted on open (#58)]');
await test('expired buddies in file', async (page) => {
  await page.goto(BASE);
  const f = put('oldbud.nextgig', await seal({ app: 'next-gig', v: 1, state: { jobs: [] }, lib: [], bud: { ph: [{ n: 'Old Buddy', h: '', c: '', t: '', u: '' }], li: [], at: Date.now() - 31 * 864e5 } }));
  check((await openFile(page, f)) === '', 'the file opens', 'the file did not open');
  await go(page, 'buddies');
  const t = await mainText(page);
  check(!t.includes('Old Buddy') && /Your buddy lists were deleted/.test(t) && !/Your buddy lists delete themselves on/.test(t), 'a list past 30 days is dropped with a notice, not a warning about a past date', 'an expired list from a file was shown or warned about');
});

console.log('\n  [passphrase strength hint and suggestion (#60)]');
await test('passphrase hint', async (page) => {
  await page.goto(BASE);
  await go(page, 'data');
  await page.click('button[data-a="vfsave"]');
  await page.fill('#vf-p1', 'password12345');
  check(/^Weak/.test(await page.textContent('#vf-str')), 'a common passphrase is called weak', 'a common passphrase was not flagged');
  await page.fill('#vf-p1', 'velvet harbor tulip comet');
  check(/^Strong/.test(await page.textContent('#vf-str')), 'four unrelated words are called strong', 'four words were not called strong');
  await page.click('#vf-sug');
  const [a, b] = [await page.inputValue('#vf-p1'), await page.inputValue('#vf-p2')];
  check(a === b && /^[a-z]+(-[a-z]+){4}$/.test(a) && (await page.textContent('#vf-sugout')).includes(a), 'Suggest fills both boxes with five random words and shows them to write down', `unexpected suggestion: ${a}`);
  const second = (await page.click('#vf-sug'), await page.inputValue('#vf-p1'));
  check(second !== a, 'each suggestion is different', 'the same suggestion came twice');
  await page.type('#vf-p2', 'x');
  check((await page.textContent('#vf-sugout')) === '', 'editing a box clears the shown suggestion', 'a stale suggestion stayed on screen after an edit');
  await page.click('#vf-sug');
  await page.click('#vf-x');
  await page.click('button[data-a="vfsave"]');
  check((await page.textContent('#vf-sugout')) === '' && (await page.inputValue('#vf-p1')) === '', 'closing the dialog clears the suggestion', 'the suggestion survived closing the dialog');
  await page.fill('#vf-p1', '\u{1F600}'.repeat(24));
  check(/^Weak/.test(await page.textContent('#vf-str')), 'a repeated emoji is called weak', 'a repeated emoji was not flagged');
  await page.fill('#vf-p1', 'abcdabcdabcdabcd');
  check(/^Weak/.test(await page.textContent('#vf-str')), 'a repeated short pattern is called weak', 'a repeated pattern was not flagged');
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
await test('older file warns before replacing (#49 review)', async (page) => {
  await page.goto(BASE);
  await addJob(page, 'Newer Browser Co');
  await page.waitForTimeout(200);
  const err = await openFile(page, saved, PASS, true);
  check(/may be newer than this file/.test(err), 'opening a file with "keep a copy" over different browser data warns first', `no warning: ${err}`);
  check(/Newer Browser Co/.test(await page.evaluate(() => localStorage.getItem('aigovops-nextgig-v1') || '')), 'nothing is replaced until the member presses Open again', 'browser data was replaced without a second press');
  await page.click('#vfo button[type="submit"]');
  await page.waitForFunction(() => !document.getElementById('dlg').open, null, { timeout: 30000 });
  check(!/Newer Browser Co/.test(await page.evaluate(() => localStorage.getItem('aigovops-nextgig-v1') || '')), 'a second press replaces it, as the member chose', 'the second press did not open the file');
});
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
  const st = (await stored(page))['aigovops-nextgig-v1'] || '';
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

console.log('\n  [first visit: offer to create the data file]');
await test('first visit offer', async (page) => {
  await page.goto(BASE);
  await go(page, 'start');
  check(await page.locator('button[data-a="vfnew"]').count() === 1, 'a first visit offers to create a data file', 'no data file offer on a first visit');
  check(await page.locator('button[data-a="vfskip"]').count() === 1, 'the offer can be skipped', 'no Skip button on the offer');
  await page.click('button[data-a="vfnew"]');
  const t = await page.evaluate(() => document.getElementById('dlg').innerText);
  check(/never stores it and never sends it anywhere/.test(t) && /cannot be recovered or reset/.test(t), 'the dialog says the passphrase is never stored or sent and cannot be recovered', 'the passphrase warning is missing');
  await page.fill('#vf-p1', PASS);
  await page.fill('#vf-p2', PASS + 'x');
  await page.check('#vf-ack');
  await page.click('#vfs button[type="submit"]');
  check(/do not match/.test(await page.textContent('#vf-err')), 'mismatched passphrases are refused', 'mismatched passphrases were accepted');
  await page.fill('#vf-p2', PASS);
  await page.uncheck('#vf-ack');
  await page.click('#vfs button[type="submit"]');
  check(await page.evaluate(() => document.getElementById('dlg').open), 'creating needs the "can\'t be recovered" box ticked', 'the file was created without the acknowledgement');
  await page.check('#vf-ack');
  check(await page.isChecked('input[name="vf-where"][value="keep"]'), 'keeping a browser copy is the default, so a phone closing the page loses nothing (#49)', 'keeping a browser copy is not the default');
  await page.check('input[name="vf-where"][value="file"]');
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('#vfs button[type="submit"]')]);
  check(/\.nextgig$/.test(dl.suggestedFilename()), 'a locked .nextgig file is downloaded', 'no .nextgig download');
  const f = join(TMP, 'first-' + Date.now() + '.nextgig');
  await dl.saveAs(f);
  check(!readFileSync(f, 'utf8').includes(PASS), 'the passphrase is not in the file', 'the passphrase is in the file');
  await addJob(page, MARK + ' First Co');
  await page.waitForTimeout(300);
  check(Object.keys(await stored(page)).length === 0, '"Only in my data file" keeps nothing in browser storage, even after edits', 'data was written to browser storage');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.evaluate(() => { window.__t = Date.now; Date.now = () => window.__t() + 6000; Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); Date.now = window.__t; });
  check(/Unsaved changes/.test(await page.textContent('#toast')), 'coming back to the page with unsaved file-only changes shows a reminder (#49)', 'no unsaved-changes reminder when the page came back');
  const all = await page.evaluate(() => JSON.stringify({ l: { ...localStorage }, s: { ...sessionStorage } }));
  check(!all.includes(PASS), 'the passphrase is in neither localStorage nor sessionStorage', 'the passphrase was stored in the browser');
  check(!page.outbound.some((r) => r.url.includes(PASS) || r.body.includes(PASS) || r.body.includes(MARK)), 'creating the file sends nothing anywhere', 'a request carried the passphrase or data');
  await go(page, 'start');
  check(await page.locator('button[data-a="vfnew"]').count() === 0, 'the offer is gone once a file is in use', 'the offer still shows with a file open');
});
await test('skip offer', async (page) => {
  await page.goto(BASE);
  await go(page, 'start');
  await page.click('button[data-a="vfskip"]');
  await page.waitForTimeout(150);
  check(await page.locator('button[data-a="vfnew"]').count() === 0, 'Skip hides the offer', 'the offer still shows after Skip');
  await page.reload();
  await go(page, 'start');
  check(await page.locator('button[data-a="vfnew"]').count() === 0, 'Skip is remembered on this device', 'the offer came back after reload');
  check(/Coming back\?/.test(await mainText(page)), 'the "Coming back?" card still offers to open a file', 'no way to open a file after Skip');
});
await test('offer hidden with only sign-up answers', async (page) => {
  await page.addInitScript(() => localStorage.setItem('aigovops-nextgig-v1', JSON.stringify({ kit: { phone: '+1 555 0100' } })));
  await page.goto(BASE);
  await go(page, 'start');
  check(await page.locator('button[data-a="vfnew"]').count() === 0, 'the offer is not shown when only sign-up answers exist, so they can\'t be cleared', 'the offer showed over saved sign-up answers');
});
await test('offer shown to a new signed-in member', async (page) => {
  await page.addInitScript(fakeClaude('newbie'));
  await page.goto(BASE);
  await page.waitForTimeout(500);
  await go(page, 'start');
  check(await page.locator('button[data-a="vfnew"]').count() === 1, 'a new signed-in member, whose name comes from their login, still gets the offer', 'the offer was hidden for a new signed-in member');
});
await test('offer hidden with data or in walkthrough', async (page) => {
  await page.goto(BASE);
  await addJob(page, 'Existing Data Co');
  await go(page, 'start');
  check(await page.locator('button[data-a="vfnew"]').count() === 0, 'the offer is not shown when there is already data', 'the offer showed over existing data');
  await page.click('button[data-a="demostart"]');
  await go(page, 'start');
  check(await page.locator('button[data-a="vfnew"]').count() === 0, 'the offer is not shown in the walkthrough', 'the offer showed in the walkthrough');
});

console.log('\n  [pick your tools]');
let picked;
await test('pick your tools', async (page) => {
  await page.goto(BASE);
  await go(page, 'start');
  await page.click('button[data-a="vfnew"]');
  await page.fill('#vf-p1', PASS);
  await page.fill('#vf-p2', PASS);
  await page.check('#vf-ack');
  await page.check('input[name="vf-where"][value="file"]');
  const [dl0] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('#vfs button[type="submit"]')]);
  await dl0.cancel();
  await page.waitForTimeout(200);
  check((await page.evaluate(() => location.hash)) === '#setup' && /Pick your tools/.test(await mainText(page)), 'creating the file goes straight to Pick your tools', 'Pick your tools did not open after creating the file');
  const t = await mainText(page);
  check(/Asks at sign-up:/.test(t) && /never asks for it and never keeps it/.test(t), 'each service shows what it asks, and passwords are never kept', 'the questions or the password note are missing');
  await page.check('input[data-tuse="Simplify"][value="yes"]');
  await page.check('input[data-tuse="Mercor"][value="yes"]');
  await page.check('input[data-tuse="Final Round AI"][value="yes"]');
  await page.check('input[data-tuse="Teal"][value="no"]');
  await page.check('input[data-thow="Final Round AI"][value="paste"]');
  check(await page.locator('input[data-pf="email"]').count() === 1, 'answers to reuse list the email that Simplify asks for', 'no reusable email field');
  await page.fill('input[data-pf="email"]', 'me@example.com');
  await page.locator('input[data-pf="email"]').dispatchEvent('input');
  check(await page.locator('[data-tov][data-k="email"]').count() === 0, 'email can\'t be changed per service: it is always the member\'s own', 'a per-service email field exists');
  await page.fill('input[data-pf="linkedin"]', 'https://www.linkedin.com/in/me');
  await page.locator('input[data-pf="linkedin"]').dispatchEvent('input');
  await page.click('details:has(input[data-tov="Mercor"]) summary');
  await page.fill('input[data-tov="Mercor"][data-k="linkedin"]', 'https://www.linkedin.com/in/me-contract');
  await page.locator('input[data-tov="Mercor"][data-k="linkedin"]').dispatchEvent('change');
  await go(page, 'tools');
  await page.click('button[data-a="suguide"][data-n="Mercor"]');
  let g = await page.evaluate(() => document.querySelector('button[data-a="suguide"][data-n=""]').closest('.out').innerText);
  check(g.includes('me-contract') && g.includes('me@example.com'), 'Mercor\'s guided sign-up uses its own LinkedIn answer and the member\'s own email', 'the per-service answer was not used');
  await page.click('button[data-a="suguide"][data-n="Simplify"]');
  g = await page.evaluate(() => document.querySelector('button[data-a="suguide"][data-n=""]').closest('.out').innerText);
  check(g.includes('me@example.com'), 'a service with saved answers shows the reused email', 'the reused email is missing');
  await page.click('button[data-a="suguide"][data-n="Final Round AI"]');
  g = await mainText(page);
  check(!(await page.evaluate(() => document.querySelector('button[data-a="suguide"][data-n=""]').closest('.out').innerText)).includes('me@example.com'), 'a copy-and-paste guide does not show the saved email', 'a copy-and-paste guide showed the saved email');
  check(/You chose copy and paste for Final Round AI/.test(g) && (await page.locator('button[data-a="sucopy"][data-n="Final Round AI"]').count()) === 0, 'a copy-and-paste service shows its questions without saved answers', 'saved answers were shown for a copy-and-paste service');
  await go(page, 'setup');
  await page.check('input[data-tuse="Wajo (Fo)"][value="yes"]');
  const fo = await page.evaluate(() => foRequest());
  check(!/wajo_invite|code=/.test(fo) && fo.includes('https://wajo.ai'), 'the request for Fo never carries the referral link', 'the request for Fo carries the referral link');
  check(/Stop and ask me before/.test(fo) && fo.includes('Mercor: ') && fo.includes('me-contract') && /answer this one myself/.test(fo) && !/Teal/.test(fo), 'the request for Fo lists only chosen services, their answers and when to stop', 'the request for Fo is wrong: ' + fo.slice(0, 200));
  check(Object.keys(await stored(page)).length === 0, 'with "Only in my data file", picks and answers stay out of browser storage', 'picks or answers were written to browser storage');
  check(!page.outbound.some((r) => r.body.includes('me-contract')), 'no pick or answer is sent anywhere', 'a request carried a saved answer');
  await page.evaluate(() => { const orig = window.saveTextFile; window.saveTextFile = async (n, d) => { await new Promise((r) => setTimeout(r, 300)); return orig(n, d); }; });
  await go(page, 'data');
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('button[data-a="vfsave"]').then(async () => { await go(page, 'setup'); await page.check('input[data-tuse="Teal"][value="yes"]'); })]);
  await page.waitForTimeout(400);
  await go(page, 'data');
  check(/Unsaved changes/.test(await mainText(page)), 'a change made while the file is saving keeps the file marked unsaved', 'a change during saving was marked as saved');
  await go(page, 'setup');
  await page.check('input[data-tuse="Teal"][value="no"]');
  await go(page, 'data');
  const [dl2] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('button[data-a="vfsave"]')]);
  await dl.cancel();
  const dlx = dl2;
  picked = join(TMP, 'picked-' + Date.now() + '.nextgig');
  await dlx.saveAs(picked);
});
await test('picks travel in the file', async (page) => {
  await page.goto(BASE);
  const err = await openFile(page, picked);
  check(!err, 'the file with picks opens', `open failed: ${err}`);
  await go(page, 'setup');
  check(await page.isChecked('input[data-tuse="Simplify"][value="yes"]') && await page.isChecked('input[data-thow="Final Round AI"][value="paste"]') && await page.isChecked('input[data-tuse="Teal"][value="no"]'), 'service picks come back from the locked file', 'service picks were lost');
  check(await page.inputValue('input[data-tov="Mercor"][data-k="linkedin"]') === 'https://www.linkedin.com/in/me-contract', 'the per-service answer comes back from the locked file', 'the per-service answer was lost');
  const r = await page.evaluate(() => { const x = fix(JSON.parse('{"tooluse":{"__proto__":{"use":"yes"},"Not a tool":{"use":"yes"},"Simplify":{"use":"maybe","how":"x","ov":{"email":"a@example.com","city":"x","evil":"<img src=x onerror=alert(1)>","phone":7,"location":"Austin"}}}}')); return JSON.stringify(x.tooluse); });
  check(r === '{"Simplify":{"use":"","how":"saved","ov":{"location":"Austin"}}}', 'unknown services, bad values, unknown answer keys and per-service emails are dropped', 'bad tool picks survived: ' + r);
});

console.log('\n  [fill sign-up answers from a resume]');
await test('resume fill', async (page) => {
  const cv = put('resume.txt', 'Jordan Testperson\nAustin, TX\n+1 (512) 555-0199 | jordan@example.com\nlinkedin.com/in/jordantest | github.com/jordantest\nSenior engineering manager, 14 years. Led a 40-person platform team and cut costs 30%.\n');
  await page.goto(BASE + '#setup');
  await page.setInputFiles('#app input.rfile, main input.rfile', cv);
  await page.waitForSelector('#review', { timeout: 15000 });
  const v = await page.evaluate(() => ({ ph: (document.getElementById('sv-phone') || {}).value, city: (document.getElementById('sv-city') || {}).value, links: (document.getElementById('sv-links') || {}).value, full: (document.getElementById('sv-fullName') || {}).value }));
  const w = await page.evaluate(() => { const i = document.getElementById('sv-phone'); return i ? i.getBoundingClientRect().width : 0; });
  check(w > 150, 'the sign-up answers in the review are full-width text boxes', 'a sign-up answer box is too small to use: ' + w + 'px');
  check(v.ph === '+1 (512) 555-0199' && v.city === 'Austin, TX' && v.links === 'https://github.com/jordantest' && v.full === 'Jordan Testperson', 'the resume fills name, phone, location and links for review', 'the resume answers were not found: ' + JSON.stringify(v));
  check(/doesn’t say your work authorization/.test(await mainText(page)), 'the review says which answers a resume can\'t give', 'no note about answers a resume lacks');
  await page.uncheck('[data-sk="city"]');
  await page.fill('#sv-phone', '+1 (512) 555-0199');
  await go(page, 'start');
  await go(page, 'setup');
  check(!(await page.isChecked('[data-sk="city"]')), 'unticking survives moving between Load my story and Pick your tools', 'an unticked answer was re-ticked after moving pages');
  const h = await page.evaluate(() => heur('Jordan Testperson, Austin, TX 78701\n512 555 0199 · jordan@example.com\n'));
  check(h.fullName === 'Jordan Testperson' && h.city === 'Austin, TX' && h.phone === '512 555 0199', 'a header line with name and city, and a ZIP before a phone, are read correctly', 'header parse wrong: ' + JSON.stringify(h));
  await page.click('button[data-a="applyparse"]');
  await page.waitForTimeout(200);
  check((await page.evaluate(() => location.hash)) === '#setup', 'applying keeps the member on Pick your tools', 'applying left Pick your tools');
  await go(page, 'tools');
  check(await page.inputValue('[data-kit="phone"]') === '+1 (512) 555-0199' && await page.inputValue('[data-kit="fullname"]') === 'Jordan Testperson' && await page.inputValue('[data-kit="links"]') === 'https://github.com/jordantest', 'ticked answers are saved as sign-up answers', 'ticked answers were not saved');
  const st = JSON.stringify(await stored(page));
  check(st.includes('555-0199') && !/city\\*":\\*"Austin/.test(st), 'an unticked answer is not saved', 'an unticked answer was saved');
  check(!page.outbound.some((r) => r.body.includes('555-0199') || r.url.includes('555-0199')), 'reading the resume sends nothing anywhere here', 'resume data left the page');
});
console.log('\n  [one-click autofill bookmark]');
await test('autofill', async (page) => {
  await page.goto(BASE + '#setup');
  await page.check('input[data-tuse="Mercor"][value="yes"]');
  await page.fill('input[data-pf="email"]', 'me@example.com');
  await page.locator('input[data-pf="email"]').dispatchEvent('input');
  await page.fill('input[data-pf="linkedin"]', 'https://www.linkedin.com/in/me');
  await page.locator('input[data-pf="linkedin"]').dispatchEvent('input');
  if (await page.locator('[data-kit="fullname"]').count()) { await page.fill('[data-kit="fullname"]', 'Jordan Q Test'); await page.locator('[data-kit="fullname"]').dispatchEvent('change'); }
  if (await page.locator('[data-kit="phone"]').count()) { await page.fill('[data-kit="phone"]', '+1 512 555 0100'); await page.locator('[data-kit="phone"]').dispatchEvent('change'); }
  const href = await page.getAttribute('a[data-af]', 'href');
  check(href && href.startsWith('javascript:') && !href.includes('me%40example.com') && !href.includes('linkedin.com%2Fin%2Fme'), 'the bookmark holds only the filler, never the member\'s answers', 'the bookmark is missing or carries answers');
  const payload = await page.evaluate(() => afPayload('Mercor'));
  check(payload.startsWith('NEXTGIG-AUTOFILL v1\n') && payload.includes('me@example.com'), 'Copy autofill answers builds the answers for that service', 'the autofill answers are wrong: ' + payload.slice(0, 80));
  const form = await page.context().newPage();
  form.outbound = [];
  form.on('request', (r) => { if (!r.url().startsWith(BASE)) form.outbound.push(r.url()); });
  await form.goto(BASE + 'tests/fixtures/signup-form.html');
  check(JSON.parse(payload.split('\n')[1]).site === 'mercor.com', 'the answers name the service\'s own site', 'no site in the answers');
  const bm = decodeURIComponent(href.slice('javascript:'.length));
  await form.evaluate((p) => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { readText: async () => p } }); window.alert = (m) => { window.__msg = m; }; window.confirm = (m) => { window.__ask = m; return false; }; }, payload);
  await form.evaluate(bm);
  await form.waitForFunction(() => window.__ask, null, { timeout: 5000 });
  await form.waitForTimeout(200);
  check(/these answers are for mercor\.com/.test(await form.evaluate(() => window.__ask)) && await form.evaluate(() => document.querySelector('[name=user_email]').value) === '', 'on another site it asks first, and fills nothing if you say no', 'it filled a page from another site without asking');
  await form.evaluate((p) => { Object.defineProperty(navigator, 'clipboard', { value: { readText: async () => { throw new Error('blocked'); } } }); window.prompt = () => p; window.confirm = () => true; }, payload.replace('\n', ''));
  await form.evaluate(bm);
  await form.waitForFunction(() => window.__msg, null, { timeout: 5000 });
  const r = await form.evaluate(() => ({ n: document.querySelector('[name=name]').value, f: document.querySelector('[name=firstName]').value, l: document.querySelector('[name=lastName]').value, e: document.querySelector('[name=user_email]').value, li: document.querySelector('[name=li]').value, pw: document.querySelector('[name=pw]').value, city: document.querySelector('[name=city]').value, terms: document.querySelector('[name=terms]').checked, sub: window.__submitted, msg: window.__msg }));
  check(r.e === 'me@example.com' && r.li === 'https://www.linkedin.com/in/me', 'the bookmark fills matching fields from the copied answers', 'fields were not filled: ' + JSON.stringify(r));
  check(r.e === 'me@example.com', 'answers pasted on one line (Firefox drops the line break) still fill', 'a one-line paste was rejected');
  if (payload.includes('Jordan Q Test')) check(r.n === 'Jordan Q Test', 'a field labelled just "Name" gets the full name', 'the Name field was skipped');
  await page.click('a[data-af]');
  check(await page.evaluate(() => document.querySelector('[data-kit="fullname"], input[data-pf="email"]') !== null && !document.querySelector('[style*="d6336c"]')), 'clicking the bookmark button inside Next Gig only explains how to use it', 'the filler ran on Next Gig itself');
  if (payload.includes('Jordan Q Test')) check(r.f === 'Jordan Q' && r.l === 'Test', 'first and last name fields get the matching part of the full name', 'name split wrong: ' + r.f + '|' + r.l);
  check(r.pw === '' && !r.terms && r.city === 'Prefilled City' && !r.sub, 'it never fills passwords, ticks terms, overwrites a field or submits', 'the bookmark touched a password, terms, a filled field or submitted');
  check(/Nothing was submitted/.test(r.msg) && form.outbound.length === 0, 'it says what it did and sends nothing anywhere', 'no summary, or the bookmark made a request');
  const noSite = 'NEXTGIG-AUTOFILL v1\n' + JSON.stringify({ ...JSON.parse(payload.split('\n')[1]), site: undefined, svc: 'Example Board' });
  await form.reload();
  await form.evaluate((p) => { window.__cleared = false; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { readText: async () => p, writeText: async (t) => { if (t === '') window.__cleared = true; } } }); window.alert = (m) => { window.__msg = m; }; window.confirm = (m) => { window.__ask = m; return true; }; }, noSite);
  await form.evaluate(bm);
  await form.waitForFunction(() => window.__msg, null, { timeout: 5000 });
  check(/Example Board/.test(await form.evaluate(() => window.__ask || '')), 'a service with no known website still asks before filling (#54)', 'it filled a page for a service with no website without asking');
  check(await form.evaluate(() => window.__cleared) && /clipboard was cleared/.test(await form.evaluate(() => window.__msg)), 'the bookmark clears the clipboard after filling (#54)', 'the clipboard was not cleared');
  await form.close();
});
console.log('\n  [update the pipeline from email]');
await test('mail tracking', async (page) => {
  await page.addInitScript(() => {
    window.__mcp = [];
    const threads = [
      { subject: 'Interview availability for AI Governance Lead', snippet: 'We would like to schedule time with you', messages: [{ sender: 'Acme Recruiting <talent@acme.com>', date: '2026-12-09' }] },
      { subject: 'Thank you for applying to Globex', snippet: 'We have received your application', messages: [{ sender: 'Globex Careers <no-reply@globex.io>', date: '2026-12-08' }] },
      { subject: 'Your application to Initech', snippet: 'Unfortunately we will not be moving forward', messages: [{ sender: 'Initech Hiring Team <no-reply@greenhouse.io>', date: '2026-12-07' }] },
      { subject: 'lunch?', snippet: 'are you free', messages: [{ sender: 'Jane <jane@gmail.com>', date: '2026-12-06' }] },
      { subject: 'Next steps: Data Steward role', snippet: 'Please share your availability for an interview', messages: [{ sender: 'Umbrella Talent <jobs@umbrella.com>', date: '2026-12-05' }] },
      { subject: 'Your application', snippet: 'Please share your availability for an interview', messages: [{ sender: 'Umbrella Talent <jobs@umbrella.com>', date: '2026-12-04' }] },
      { subject: 'Hooli: we received your application', snippet: 'Thank you for applying', messages: [{ sender: 'Hooli Careers <careers@hooli.com>', date: '2026-12-03' }] },
    ];
    window.claude = { use: async (n) => (n === 'mcp' ? { callTool: async (server, tool, input) => { window.__mcp.push([server, tool, input]); return { payload: { threads } }; } } : null) };
  });
  await page.goto(BASE);
  await addJob(page, 'Acme');
  for (const [co, role] of [['Umbrella', 'Data Steward'], ['Umbrella', 'Policy Analyst'], ['Hooli', 'AI Governance Lead']]) {
    await page.evaluate(() => { location.hash = 'pipeline'; });
    await page.click('[data-a="addjob"]');
    await page.fill('#f-company', co);
    await page.fill('#f-role', role);
    await page.click('#frm button[type="submit"]');
  }
  await page.evaluate(() => { location.hash = 'pipeline'; });
  await page.waitForTimeout(200);
  await page.click('button[data-a="mailscan"]');
  await page.waitForTimeout(200);
  check(await page.evaluate(() => window.__mcp.length) === 0, 'nothing is read from Gmail until the member ticks OK', 'Gmail was searched without the OK');
  await page.check('#mail-ok');
  await page.click('button[data-a="mailscan"]');
  await page.waitForSelector('[data-mail]', { timeout: 5000 });
  const call = await page.evaluate(() => window.__mcp[0]);
  check(call[0] === 'Gmail' && call[1] === 'search_threads' && /newer_than:30d/.test(call[2].query) && /-category:promotions/.test(call[2].query) && !/ OR offer OR /.test(call[2].query), 'it runs one bounded Gmail search (last 30 days, skipping Promotions, no bare "offer")', 'unexpected Gmail call: ' + JSON.stringify(call));
  const t = await mainText(page);
  check(/Acme: Saved → Interview/.test(t) && /Add Globex at Applied/.test(t) && !/Initech/.test(t) && !/lunch/.test(t), 'it suggests a stage change for a known role and a new role from an application email, and skips the rest', 'wrong suggestions: ' + t.split('\n').filter((l) => /Acme|Globex|Initech|lunch/.test(l)).join(' / '));
  check(/Umbrella \(Data Steward\): Saved → Interview/.test(t) && !/Policy Analyst\)/.test(t) && /1 email came from an employer where you track more than one role/.test(t), 'with two roles at one employer it picks the role the email names, and leaves unclear ones to you', 'wrong role for a shared employer: ' + t.split('\n').filter((l) => /Umbrella|more than one/.test(l)).join(' / '));
  const hooli = await page.evaluate(() => [...document.querySelectorAll('[data-mail]')].find((x) => /Hooli/.test(x.closest('label').innerText)).dataset.mail);
  await page.uncheck(`[data-mail="${hooli}"]`);
  await page.evaluate(() => [...document.querySelectorAll('button[data-a="move"][data-d="1"]')].find((b) => /Acme/.test(b.closest('.card, li, article, div').parentElement.innerText) && !/Umbrella|Hooli|Globex/.test(b.closest('.card, li, article, div').parentElement.innerText)).click());
  await page.waitForTimeout(150);
  check(!(await page.isChecked(`[data-mail="${hooli}"]`)), 'an unticked suggestion stays unticked after the page redraws', 'an unticked suggestion was ticked again');
  await page.click('button[data-a="mailapply"]');
  await page.waitForTimeout(200);
  const jobsNow = await page.evaluate(() => JSON.parse(localStorage.getItem('aigovops-nextgig-v1')).jobs);
  const js = jobsNow.map((j) => j.company + ':' + j.stage).join('|');
  check(/Acme:Applied/.test(js) && /Hooli:Saved/.test(js), 'a role you moved since the search is left as you set it, and unticked changes are not applied', 'stale or unticked changes were applied: ' + js);
  check(!/Next steps|Thank you for applying|Interview availability|we received/.test(JSON.stringify(jobsNow)), 'email subjects are not copied into saved notes or roles (so they never reach Claude)', 'an email subject was saved');
  const pt = await pipelineText(page);
  check(/Globex/.test(pt) && await page.evaluate(() => JSON.parse(localStorage.getItem('aigovops-nextgig-v1')).jobs.some((j) => j.company === 'Umbrella' && j.role === 'Data Steward' && j.stage === 'Interview')), 'applying moves the named role to Interview and adds Globex', 'the pipeline was not updated');
  check(!(await page.evaluate(() => localStorage.getItem('aigovops-nextgig-v1'))).includes('schedule time with you'), 'email previews are not saved', 'an email preview was saved');
  await page.check('#mail-ok');
  await page.click('button[data-a="mailscan"]');
  await page.waitForSelector('[data-mail]', { timeout: 5000 }).catch(() => {});
  await go(page, 'data');
  const del = page.locator('button[data-a="clear"]');
  if (await del.count()) { await del.first().click(); await del.first().click(); await page.waitForTimeout(300); }
  await go(page, 'pipeline');
  check(await page.locator('[data-mail]').count() === 0, 'deleting your data also forgets the email search results', 'email results survived a delete');
});
console.log('\n  [send feedback]');
await test('feedback', async (page) => {
  await page.goto(BASE);
  await addJob(page, MARK + ' Secret Co');
  await page.evaluate(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return null; }; });
  await page.click('footer button[data-a="fb"]');
  check(await page.evaluate(() => document.getElementById('dlg').open), 'Send feedback is in the footer of every page', 'no feedback box from the footer');
  await page.click('#fbf button[type="submit"]');
  check(await page.evaluate(() => document.getElementById('dlg').open && window.__opened.length === 0), 'empty feedback is not opened', 'empty feedback was opened');
  await page.selectOption('#fb-k', 'A sign-up question changed');
  await page.fill('#fb-t', 'Teal');
  await page.fill('#fb-w', 'The form now asks for a job title too.');
  await page.click('#fbf button[type="submit"]');
  const u = await page.evaluate(() => window.__opened[0] || '');
  check(u.startsWith('https://github.com/aigovops-foundation/next-gig-ai/issues/new?template=member-feedback.yml') && decodeURIComponent(u).includes('&what=A sign-up question changed\n\nThe form now asks for a job title too.') && /title=Teal/.test(u) && /&tool=Teal&/.test(u) && !/labels=|&body=/.test(u), 'it opens a pre-filled member-feedback issue for the member to submit', 'wrong issue link: ' + u.slice(0, 160));
  await page.evaluate(() => { window.__opened = []; });
  await page.click('footer button[data-a="fb"]');
  await page.fill('#fb-t', 'Teal');
  await page.fill('#fb-w', 'Works without GitHub.');
  await page.click('#fb-m');
  const m = await page.evaluate(() => window.__opened[0] || '');
  check(m.startsWith('mailto:security@aigovops-foundation.com?subject=') && decodeURIComponent(m).includes('Works without GitHub.') && !decodeURIComponent(m).includes(MARK), 'Email it opens a mail to the Foundation inbox with only the typed text (#53)', `unexpected mail link: ${m.slice(0, 120)}`);
  check(await page.evaluate(() => document.getElementById('dlg').open) && (await page.inputValue('#fb-w')) === 'Works without GitHub.' && /press Copy/.test(await page.textContent('#fb-err')), 'after Email it the text stays in the box, with a Copy hint if no email app opened', 'the feedback text was lost after Email it');
  await page.click('#fb-x');
  await page.click('footer button[data-a="fb"]');
  await page.fill('#fb-w', 'x'.repeat(2000).replace(/x/g, 'é'));
  await page.evaluate(() => { window.__opened = []; });
  await page.click('#fbf button[type="submit"]');
  check(await page.evaluate(() => document.getElementById('dlg').open && window.__opened.length === 0 && /too long/.test(document.getElementById('fb-err').textContent)), 'feedback too long for a link stays open and suggests Copy', 'a too-long link was opened');
  await page.click('#fb-x');
  check(!decodeURIComponent(u).includes(MARK) && page.outbound.length === 0, 'the issue carries none of the member\'s data, and the app sends nothing itself', 'member data or a request left the app');
  await go(page, 'tools');
  await page.click('button[data-a="suguide"][data-n="Simplify"]');
  await page.click('button[data-a="fb"][data-n="Simplify"]');
  check(await page.inputValue('#fb-t') === 'Simplify' && await page.inputValue('#fb-k') === 'A sign-up question changed', '"This question changed?" on a guided sign-up pre-fills the tool and kind', 'the guided sign-up feedback was not pre-filled');
});
console.log('\n  [end-to-end plan for Fo, with pauses]');
await test('fo playbook', async (page) => {
  await page.addInitScript(() => { window.__clip = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (x) => { window.__clip.push(x); }, readText: async () => '' } }); });
  await page.goto(BASE);
  await addJob(page, 'Acme');
  await addJob(page, 'Hooli');
  await addJob(page, 'Umbrella');
  await go(page, 'setup');
  check(await page.locator('section[aria-label="Run your whole search with Fo"] .tag').count() === 7, 'Pick your tools shows the Fo plan with a pause after each of its 7 stages', 'the Fo plan panel is missing');
  await page.click('button[data-a="foplay"]');
  await page.waitForTimeout(200);
  const plan = await page.evaluate(() => window.__clip[0] || '');
  check(/PAUSES: at the end of every stage, STOP/.test(plan) && (plan.match(/Then pause\./g) || []).length === 7 && /ALWAYS ASK FIRST.*password.*terms.*code.*pay.*submit.*send/.test(plan), 'the plan makes Fo stop after every stage and ask before passwords, terms, codes, payment, submits and sends', 'the plan is missing its pauses or stop rules');
  check(/Do not set up anything recurring or scheduled/.test(plan) && /stop after the last stage/.test(plan), 'the plan is bounded: nothing recurring, and Fo stops after the last stage', 'the plan does not forbid schedules');
  check(/- Acme, AI Governance Lead, Saved/.test(plan) && /NEXTGIG-UPDATE v1/.test(plan) && /SERVICES:\nNone picked yet/.test(plan) && page.outbound.length === 0, 'it lists the roles you track and asks for update lines, and copies only to the clipboard', 'the plan content is wrong or something was sent');
  await go(page, 'pipeline');
  await page.click('details summary:has-text("Paste an update from Fo")');
  await page.fill('#fo-up', 'Here you go:\nNEXTGIG-UPDATE v1 {"jobs":[{"company":"Acme","role":"AI Governance Lead","stage":"interview","note":"Panel on Tuesday"},{"company":"Initech","role":"Risk Lead","stage":"Applied","note":""},{"company":"<img src=x onerror=window.__x=1>","role":"x","stage":"Applied"},{"company":"Bad","stage":"Hired"},{"company":"Hooli","role":"Data Steward","stage":"Applied"},{"company":"Umbrella","role":"AI Governance Lead","stage":"Saved","note":"Recruiter call Friday"}]}');
  await page.click('button[data-a="foimport"]');
  await page.waitForSelector('[data-mail]', { timeout: 3000 });
  const t = await mainText(page);
  check(/Acme \(AI Governance Lead\): Saved → Interview/.test(t) && /Add Initech – Risk Lead at Applied/.test(t) && !/Bad/.test(t) && await page.evaluate(() => !window.__x), 'a pasted Fo update becomes changes to check, with bad stages dropped and text shown safely', 'wrong Fo suggestions: ' + t.split('\n').filter((l) => /Acme|Initech|Bad/.test(l)).join(' / '));
  check(/Add Hooli – Data Steward at Applied/.test(t) && !/Hooli \(AI Governance Lead\): Saved/.test(t), 'a different role at a known employer is added as a new role, not applied to the old one', 'Fo moved the wrong role: ' + t.split('\n').filter((l) => /Hooli/.test(l)).join(' / '));
  check(/Umbrella \(AI Governance Lead\): note from Fo/.test(t), 'a note with no stage change is offered as a note', 'a Fo note without a stage change was dropped');
  const before = await page.evaluate(() => localStorage.getItem('aigovops-nextgig-v1'));
  check(!/Initech/.test(before), 'nothing from Fo is saved until you apply it', 'a Fo change was saved before applying');
  await page.click('button[data-a="mailapply"]');
  await page.waitForTimeout(200);
  const jobs = await page.evaluate(() => JSON.parse(localStorage.getItem('aigovops-nextgig-v1')).jobs);
  check(jobs.some((j) => j.company === 'Acme' && j.stage === 'Interview' && /update from Fo: Panel on Tuesday/.test(j.notes)) && jobs.some((j) => j.company === 'Initech' && j.role === 'Risk Lead' && j.source === 'Fo') && jobs.some((j) => j.company === 'Hooli' && j.role === 'Data Steward') && jobs.some((j) => j.company === 'Hooli' && j.stage === 'Saved') && jobs.some((j) => j.company === 'Umbrella' && j.stage === 'Saved' && /note from Fo: Recruiter call Friday/.test(j.notes)), 'applying moves Acme and adds Initech with its role, marked as from Fo', 'the Fo update was not applied: ' + JSON.stringify(jobs).slice(0, 200));
});
console.log('\n  [Wajo offer on the first screen]');
await test('wajo offer', async (page) => {
  await page.goto(BASE);
  check(!/Let Fo do your sign-ups/.test(await mainText(page)), 'Get started leads with the three steps, not the Fo offer (ADR 0015)', 'the Fo offer is still on the first screen');
  await go(page, 'setup');
  const h = await page.evaluate(() => { const x = document.querySelector('main section'); return x ? x.getAttribute('aria-label') + '|' + x.innerText : ''; });
  check(h.startsWith('Let Fo do your sign-ups|'), 'the Fo offer is the first thing on Pick your tools', 'the Fo offer is not first: ' + h.slice(0, 60));
  const ref = await page.evaluate(() => { const a = [...document.querySelectorAll('main section a')].find((x) => /wajo_invite=/.test(x.href)); return a ? a.closest('section').innerText : ''; });
  if (ref) check(/Disclosure: this is Bob Rapp’s referral link/.test(ref) && /Join without a referral/.test(ref), 'the referral link has its disclosure and a no-referral link beside it', 'the referral link is missing its disclosure or plain link');
  else check(await page.locator('main a[href="https://wajo.ai"]').count() > 0, 'after the offer ends, only a plain Wajo link shows', 'no Wajo link');
  const fp = await page.evaluate(() => { const a = document.querySelector('main section a[href="https://wajo.ai/f/7f35d52f55714fa3da83a9e33949d9e2"]'); return a ? { flash: getComputedStyle(a.closest('.foflash')).animationName, note: document.getElementById(a.getAttribute('aria-describedby')).innerText } : null; });
  check(fp && fp.flash === 'foglow' && /holds every form submission/.test(fp.note) && /shares your documents with Wajo/.test(fp.note), 'the ready-made Fo prompt is highlighted at the top, with what it does and what it shares', 'the Fo prompt link, highlight or note is missing');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  check(await page.evaluate(() => getComputedStyle(document.querySelector('.foflash')).animationName) === 'none', 'the flashing stops for people who ask for reduced motion', 'the flashing ignores reduced motion');
  await go(page, 'start');
  await page.click('button[data-a="demostart"]');
  await go(page, 'setup');
  check(!/Let Fo do your sign-ups/.test(await mainText(page)), 'the Fo offer is hidden in the walkthrough', 'the Fo offer shows in the walkthrough');
});

await browser.close();
server.close();
console.log(fail ? `\n  ${fail} data file check(s) failed\n` : '\n  all data file checks passed\n');
process.exit(fail ? 1 : 0);
