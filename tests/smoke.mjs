#!/usr/bin/env node
// Next Gig AI — browser smoke tests for the single-file app (issue #10).
// Opens index.html in headless Chromium or iPhone WebKit and checks, with synthetic data
// only: first visit, every view renders, a job survives a reload, PDF and Word resumes are read on
// the device, and Delete all my data removes every Next Gig key.
// Run: cd tests && npm ci && npx playwright install chromium webkit
// Then: node smoke.mjs && node smoke.mjs --webkit
// Set CHROME_PATH to use an installed Chrome instead of Playwright's download.
import { chromium, devices, webkit } from 'playwright';
import { join } from 'node:path';
import { HERE, navigationViews, openView, serveApp } from './browser-app.mjs';

const iphone = process.argv.includes('--webkit');
const browser = iphone
  ? await webkit.launch()
  : await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const { server, base: BASE } = await serveApp();
console.log(iphone ? 'Smoke: WebKit (iPhone 13)' : 'Smoke: Chromium');
let fail = 0;
const ok = (m) => console.log('  ✓ ' + m);
const bad = (m) => { console.log('  ✗ ' + m); fail++; };

async function fresh() {
  const ctx = await browser.newContext(iphone ? devices['iPhone 13'] : { viewport: { width: 390, height: 844 } });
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
  await page.waitForSelector('main > *');
  (await mainText(page)).length > 20 ? ok('a member with saved Where am I values can reload') : bad('the app was blank after reloading saved Where am I values');
});
await test('first visit opens Get started', async (page) => {
  await page.goto(BASE);
  await page.waitForSelector('main h3');
  /Start in 10 minutes/.test(await mainText(page)) ? ok('first visit opens Get started') : bad('first visit did not open Get started');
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
    const previous = await page.$('main > *');
    await page.goto(BASE + '#' + h);
    if (previous) {
      await page.waitForFunction((element) => !element.isConnected, previous);
      await previous.dispose();
    }
    await page.locator('main > *').first().waitFor({ state: 'attached' });
    if (!/Start in 10 minutes/.test(await mainText(page))) odd.push(h);
  }
  odd.length ? bad(`these fragments did not fall back to Get started: ${odd.join(', ')}`) : ok('unknown link fragments open Get started');
});

await test('every view renders', async (page) => {
  await page.goto(BASE);
  const views = await navigationViews(page);
  const empty = [];
  for (const v of views) {
    await openView(page, v);
    const t = (await mainText(page)).trim();
    if (t.length < 40 || /\[object Object\]|undefined/.test(t.slice(0, 200))) empty.push(v);
  }
  empty.length ? bad(`views with no content: ${empty.join(', ')}`) : ok(`${views.length} views render`);
});

await test('How I built this (#built) shows the story alongside the five-day build log', async (page) => {
  await page.goto(BASE + '#built');
  await page.waitForSelector('main h2');
  const t = await mainText(page);
  const footer = await page.evaluate(() => document.querySelector('footer').innerText);
  const hasStory = /Never search alone: how Next Gig got built, and who keeps it running/.test(t)
    && /The press paragraph, ready to lift/.test(t)
    && /The invitation/.test(t);
  const hasExisting = /Five days, in order/.test(t) && /Cory Christmas/.test(t);
  const hasDisclaimer = /claude\.ai\/artifact\/PzsngAF1gBUDjMAAe1yE81/.test(footer)
    && /no outcome is guaranteed/i.test(footer);
  await page.locator('main button[data-a="fb"]', { hasText: 'tell the foundation' }).click();
  await page.waitForSelector('#dlg[open]');
  const dlgText = await page.textContent('#dlg');
  const hasFeedback = /Send feedback/i.test(dlgText || '');
  hasStory && hasExisting && hasDisclaimer && hasFeedback
    ? ok('#built shows the full story alongside the five-day build log, keeps the footer disclaimer, and opens feedback')
    : bad(`#built check failed (story=${hasStory}, existing=${hasExisting}, disclaimer=${hasDisclaimer}, feedback=${hasFeedback})`);
});

await test('Automate with Fo (#autogig) walks all seven stages and copies a brief', async (page) => {
  await page.goto(BASE + '#autogig');
  await page.waitForSelector('main h2');
  const t = await mainText(page);
  const stages = ['Find the gig', 'Position yourself', 'Apply', 'Track and follow up', 'Network and community', 'Interview to offer', 'Land and juggle'];
  const hasStages = stages.every((s) => t.includes(s));
  const hasGate = /The review page is the gate/.test(t) && /What Wajo Pro adds/.test(t) && /no outcome is guaranteed/i.test(t);
  const briefs = await page.locator('main button[data-a="agcopy"]').count();
  const footer = await page.evaluate(() => !!document.querySelector('footer a[href="#autogig"]'));
  // Every Copy button copies exactly the brief shown above it, the Pro one last included.
  await page.evaluate(() => {
    window.__copied = [];
    navigator.clipboard.writeText = async (x) => void window.__copied.push(x);
  });
  const copies = page.locator('main button[data-a="agcopy"]');
  for (let i = 0; i < briefs; i++) await copies.nth(i).click();
  const shown = await page.$$eval('main button[data-a="agcopy"]', (bs) => bs.map((b) => b.previousElementSibling.textContent));
  const copied = await page.evaluate(() => window.__copied);
  const copiesMatch = copied.length === briefs && copied.every((x, i) => x && x === shown[i]);
  // A stage jump moves keyboard focus to that stage's heading.
  await page.locator('main button[data-a="agjump"][data-i="6"]').click();
  const focused = await page.evaluate(() => document.activeElement && document.activeElement.closest('#ag-6') !== null);
  hasStages && hasGate && briefs >= 30 && footer && copiesMatch && focused
    ? ok(`#autogig shows all seven stages, the review-page gate, the Pro note and ${briefs} briefs that each copy exactly, and a stage jump moves focus`)
    : bad(`#autogig check failed (stages=${hasStages}, gate=${hasGate}, briefs=${briefs}, footer=${footer}, copies=${copiesMatch}, focus=${focused})`);
});

await test('What does it pay? (#pay) lists pay sources, says what each counts, and is all Spanish in Spanish', async (page) => {
  await page.goto(BASE + '#pay');
  await page.waitForSelector('main h2');
  const t = await mainText(page);
  const cards = await page.locator('main article').count();
  const labels = await page.locator('main article dt').count();
  const hasNew = /Levels\.fyi 2026 pay report/.test(t) && /lean toward large tech companies/.test(t);
  const inMore = await page.evaluate(() => !!document.querySelector('#more a[href="#pay"]'));
  const badLinks = await page.$$eval('main a[target="_blank"]', (as) => as.filter((a) => !a.href.startsWith('https://') || a.rel !== 'noopener').length);
  // Every line on this page is fixed text, so in Spanish none of the English lines may be left.
  const lines = () => page.$$eval('main', ([m]) => {
    const w = document.createTreeWalker(m, NodeFilter.SHOW_TEXT), out = [];
    while (w.nextNode()) { const x = w.currentNode.data.trim(); if (x) out.push(x); }
    return out;
  });
  const en = new Set(await lines());
  // A new member must land where the minimum can be typed, with nothing picked or saved first.
  await page.click('main a:has-text("Save your minimum in Tools")');
  await page.waitForSelector('main details [data-kit="salary"]', { state: 'attached' });
  await page.click('main summary:has-text("Sign-up answers")');
  const canSave = page.url().endsWith('#tools') && (await page.isEditable('main [data-kit="salary"]')) && (await page.isVisible('main [data-kit="salary"]'));
  await page.goto(BASE + '#pay');
  await page.evaluate(() => localStorage.setItem('aigovops-nextgig-lang', 'es'));
  await page.reload();
  await page.waitForFunction(() => /Cuánto pagan/.test(document.querySelector('main h2')?.textContent || ''));
  const left = (await lines()).filter((x) => en.has(x) && !['Australia', 'India'].includes(x));
  cards === 15 && labels === cards * 4 && hasNew && inMore && canSave && !badLinks && !left.length
    ? ok(`#pay lists ${cards} pay sources with what each counts, and all of it has Spanish`)
    : bad(`#pay check failed (cards=${cards}, labels=${labels}, new=${hasNew}, more=${inMore}, minimum=${canSave}, badLinks=${badLinks}, English left: ${left.join(' | ') || 'none'})`);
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
  await openView(page, 'pipeline');
  /Example Health Co/.test(await mainText(page)) ? ok('job saved and still there after reload') : bad('job missing after reload');
  /Example Health Co/.test(await page.evaluate(() => localStorage.getItem('aigovops-nextgig-v1') || '')) ? ok('job written to local storage') : bad('job not in local storage');
});

await test('features that need Claude say so outside Claude (#62)', async (page) => {
  await page.goto(BASE);
  const seen = [];
  for (const v of ['interview', 'load', 'today']) {
    await page.evaluate((h) => { location.hash = h; }, v);
    await page.waitForFunction((h) => document.querySelector('main') && document.querySelector('main').textContent.length > 40 && location.hash === '#' + h, v);
    if (await page.locator('.wbc', { hasText: 'Works best in Claude' }).count()) seen.push(v);
  }
  seen.length === 3 ? ok('Interview, Load my story and Today label their Claude-only features') : bad(`labels missing; found on: ${seen.join(', ') || 'none'}`);
});

await test('a newcomer gets set up in four steps (ADR 0015)', async (page) => {
  await page.goto(BASE);
  const words = (await mainText(page)).split(/\s+/).filter(Boolean).length;
  words <= 300 ? ok(`the first screen is short (${words} words)`) : bad(`the first screen has ${words} words (limit 300)`);
  /Where am I/.test(await mainText(page)) && /Check where I am/.test(await mainText(page))
    ? ok('first visit lists Where am I before Your story')
    : bad('Where am I is missing from the first-visit panel');
  let taps = 0;
  await page.locator('section[aria-label="Start in 10 minutes"] a[href="#reflect"]').click(); taps++;
  await page.waitForSelector('[data-a="rfval"]');
  await page.locator('[data-a="rfval"]').first().click(); taps++;
  await page.goto(BASE);
  await page.waitForSelector('input.rfile');
  await page.locator('input.rfile').first().setInputFiles(join(HERE, 'fixtures', 'sample.pdf')); taps++;
  await page.waitForSelector('[data-a="applyparse"]', { timeout: 20000 });
  await page.click('[data-a="applyparse"]'); taps++;
  await page.waitForSelector('[data-a="target"]', { timeout: 5000 });
  await page.locator('[data-a="target"]').first().click(); taps++;
  await page.click('[data-a="addjob"]'); taps++;
  await page.fill('#f-company', 'First Step Co'); taps++;
  await page.fill('#f-role', 'AI Governance Lead'); taps++;
  await page.fill('#f-next', new Date(Date.now() + 864e5).toISOString().slice(0, 10)); taps++;
  await page.click('#frm button[type="submit"]'); taps++;
  await page.getByText('You are set up').waitFor({ timeout: 5000 }).catch(() => {});
  /You are set up/.test(await mainText(page)) && taps <= 15 ? ok(`all four steps done in ${taps} taps`) : bad('the four steps did not complete: ' + (await mainText(page)).slice(0, 120));
  await page.click('main button[data-a="fb"][data-n="Get started"]');
  (await page.inputValue('#fb-t')) === 'Get started' ? ok('once set up, a feedback link opens the feedback box for Get started') : bad('no feedback invite after the four steps');
  await page.click('#fb-x');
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
  await page.addInitScript(() => {
    window.__persist = 0;
    Object.defineProperty(navigator, 'storage', {
      value: { persist: () => { window.__persist++; return Promise.resolve(true); } },
    });
  });
  await page.goto(BASE + '#pipeline');
  await page.click('[data-a="addjob"]');
  await page.fill('#f-company', 'Persist Co');
  await page.fill('#f-role', 'Analyst');
  await page.click('#frm button[type="submit"]');
  await page.waitForFunction(() => window.__persist >= 1);
  (await page.evaluate(() => window.__persist)) >= 1 ? ok('persistent storage requested after the first save') : bad('persistent storage was not requested');
});

// Both builds (ADR 0017): the Pages build loads pinned readers from vendor/, the single file has them inline.
for (const [build, path] of [['Pages build', ''], ['single file', 'next-gig.html']])
for (const [file, want] of [['sample.pdf', 'Jordan Sample - AI Governance Lead'], ['sample.docx', 'Jordan Sample, Responsible AI Program Manager']]) {
  await test(`reads ${file} (${build})`, async (page) => {
    const loads = [];
    page.on('request', (r) => { if (r.url().includes('/vendor/')) loads.push(r.url()); });
    await page.goto(BASE + path + '#start');
    await page.waitForLoadState('networkidle');
    // Only requests made while reading the file count: the resume must be read on the device.
    const third = [];
    page.on('request', (r) => { const u = r.url(); if (!u.startsWith(BASE) && !/^(data|blob):/.test(u)) third.push(u); });
    await page.locator('input.rfile').nth(1).setInputFiles(join(HERE, 'fixtures', file));
    await page.waitForSelector('[data-a="applyparse"]', { timeout: 20000 });
    await page.check('#pk-lib');
    await page.click('[data-a="applyparse"]');
    await page.locator('[data-a="applyparse"]').waitFor({ state: 'detached' });
    const lib = await page.evaluate(() => localStorage.getItem('aigovops-nextgig-lib-v1') || '');
    lib.includes(want) ? ok(`${file}: text read on the device and saved to the library`) : bad(`${file}: expected text not found in the library`);
    third.length ? bad(`${file}: contacted ${third.join(', ')}`) : ok(`${file}: reading it sent nothing off the page's own origin`);
    if (path) loads.length ? bad(`single file fetched ${loads.join(', ')}`) : ok('the single file reads it with its own inlined readers');
    else loads.length ? ok(`the Pages build fetched its pinned reader only when ${file} was imported`) : bad('the Pages build did not use vendor/');
  });
}

await test('the Pages build opens without the readers', async (page) => {
  const loads = [];
  page.on('request', (r) => { if (r.url().includes('/vendor/')) loads.push(r.url()); });
  await page.goto(BASE + '#today');
  await page.waitForLoadState('networkidle');
  const size = await page.evaluate(() => document.documentElement.outerHTML.length);
  !loads.length && size < 1e6 ? ok(`the Pages build opens at ${Math.round(size / 1024)} KB, with no reader loaded`) : bad(`Pages build loaded ${loads.length} reader files, ${size} chars`);
});

{
  const { createHash } = await import('node:crypto');
  const { readFileSync } = await import('node:fs');
  const sw = readFileSync(join(HERE, '..', 'sw.js'), 'utf8');
  const page = createHash('sha256').update(readFileSync(join(HERE, '..', 'index.html'))).digest('hex');
  sw.includes(`const PAGE_SHA256 = "${page}";`) && /cache: 'reload'/.test(sw) ? ok('the offline copy installs only the page it was built with, fetched past the HTTP cache') : bad('sw.js does not pin and freshly fetch its page');
}

if (!iphone) await test('opened from disk: the single file imports a PDF, the Pages build says to use it', async (page) => {
  const root = 'file://' + join(HERE, '..') + '/';
  await page.goto(root + 'next-gig.html#start');
  await page.locator('input.rfile').nth(1).setInputFiles(join(HERE, 'fixtures', 'sample.pdf'));
  (await page.waitForSelector('[data-a="applyparse"]', { timeout: 20000 }).then(() => true, () => false)) ? ok('next-gig.html opened from disk reads a PDF resume') : bad('next-gig.html from disk could not read a PDF');
  await page.goto(root + 'index.html#start');
  await page.waitForSelector('input.rfile');
  await page.locator('input.rfile').nth(1).setInputFiles(join(HERE, 'fixtures', 'sample.pdf'));
  await page.waitForFunction(() => /next-gig\.html/.test(document.getElementById('toast').textContent), null, { timeout: 10000 }).then(() => ok('the Pages build opened from disk points to next-gig.html for resume import'), () => bad('the Pages build from disk gave no route to the single file'));
});

if (!iphone) await test('the Pages build works offline and asks before updating (ADR 0017)', async (page) => {
  await page.goto(BASE + '#today');
  await page.evaluate(() => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('no service worker')), 15000))]).then(() => 1));
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 10000 });
  const other = await page.context().newPage();
  await other.goto(BASE + 'next-gig.html#today');
  (await other.evaluate(() => !window.NG_LITE && !!window.NG_LIBS)) ? ok('other pages on the site still come from the network, not the offline copy') : bad('the offline copy answered for another page');
  await other.close();
  await page.context().setOffline(true);
  await page.reload();
  await page.waitForSelector('main > *');
  ok('it opens again with the network off');
  // A reader used once online stays for offline use, kept under its own hash so updates that don't
  // change it keep it (Devin review on PR 92).
  await page.context().setOffline(false);
  await page.evaluate(() => { location.hash = 'start'; });
  await page.locator('input.rfile').nth(1).setInputFiles(join(HERE, 'fixtures', 'sample.pdf'));
  await page.waitForSelector('[data-a="applyparse"]', { timeout: 20000 });
  const readers = await page.evaluate(async () => (await (await caches.open('next-gig-readers')).keys()).map((r) => r.url));
  readers.length && readers.every((u) => /\/vendor\/[\w.-]+\?sha256=[0-9a-f]{64}$/.test(u)) ? ok('a reader used once is kept under its SHA-256') : bad('readers cached as: ' + readers.join(', '));
  await page.context().setOffline(true);
  await page.reload();
  await page.waitForSelector('main > *');
  await page.evaluate(() => { location.hash = 'start'; });
  await page.locator('input.rfile').nth(1).setInputFiles(join(HERE, 'fixtures', 'sample.pdf'));
  (await page.waitForSelector('[data-a="applyparse"]', { timeout: 20000 }).then(() => true, () => false)) ? ok('with the network off, a PDF resume still imports') : bad('offline PDF import failed');
  await page.context().setOffline(false);
  const cached = await page.evaluate(async () => { const out = []; for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) out.push(new URL(r.url).pathname); return out; });
  cached.every((u) => /^\/(|index\.html|manifest\.webmanifest|icons\/[\w.-]+|vendor\/[\w.-]+)$/.test(u)) ? ok('the offline copy holds only the app\'s own files') : bad('unexpected cached files: ' + cached.join(', '));
  // A waiting new version shows the Reload bar instead of swapping under the member.
  await page.evaluate(() => swUpdateBar({ postMessage() { window.__asked = true; } }));
  await page.click('#swup button.pri');
  (await page.evaluate(() => window.__asked)) ? ok('a new version waits until the member presses Reload') : bad('Reload did not ask the new version to take over');
});

await test('a blocked resume can be pasted as text instead (#61)', async (page) => {
  await page.goto(BASE + '#load');
  await page.waitForSelector('input.rfile');
  /\.doc\b/.test(await page.locator('input.rfile').first().getAttribute('accept')) ? ok('the resume picker lets an old .doc be chosen, so the paste option can be reached') : bad('the resume picker hides .doc files');
  const ole = Buffer.concat([Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]), Buffer.alloc(600)]);
  await page.locator('input.rfile').first().setInputFiles({ name: 'old-resume.doc', mimeType: 'application/msword', buffer: ole });
  await page.waitForSelector('#sb-paste', { timeout: 10000 }).catch(() => {});
  if (!(await page.locator('#sb-paste').count())) { bad('no paste option when an old .doc is blocked'); return; }
  ok('an old .doc is blocked and the dialog offers to paste the text');
  await page.fill('#sb-paste', 'Jordan Sample\nAI Governance Lead\njordan@example.com\nLed model risk reviews for a health system and wrote the AI use policy adopted by the board in 2025.');
  await page.click('#sb-use');
  await page.waitForSelector('[data-a="applyparse"]', { timeout: 20000 }).catch(() => {});
  (await page.locator('[data-a="applyparse"]').count()) ? ok('pasted text goes to the same review as an upload') : bad('pasted text did not reach the review');
});

await test('email tracking ignores newsletters and promotions (#57)', async (page) => {
  await page.goto(BASE);
  const cases = [
    ['Special offer: 40% off all courses this week', ''],
    ['Limited-time offer on premium job alerts. Unsubscribe anytime', ''],
    ['Top 10 interview tips for 2027 | Weekly newsletter', ''],
    ['Webinar: how to ace your next interview', ''],
    ['Thank you for applying to Example Health', 'Applied'],
    ['Interview availability for the AI Governance Lead role', 'Interview'],
    ['Your offer letter from Example Health', 'Offer'],
    ['Update on your application: we are not moving forward', 'Closed'],
    ['Phone screen with our recruiter', 'Screen'],
    ['Interview invitation: Account Manager', 'Interview', 'Please share your availability. Unsubscribe from recruiting emails.'],
    ['Interview invitation: Deals Desk Analyst', 'Interview'],
    ['Thank you for applying: Deals Desk Analyst', 'Applied', 'We received your application. Manage email preferences or unsubscribe.'],
    ['Your weekly digest', '', 'Top 5 interview tips and a special offer. Unsubscribe.'],
    ['Offer of employment: Senior Analyst', 'Offer'],
  ];
  const wrong = [];
  for (const [subject, want, snip] of cases) { const got = await page.evaluate(([a, b]) => mailStage(a, b), [subject, snip || '']); if (got !== want) wrong.push(`${subject} -> ${got || '(none)'}`); }
  wrong.length ? bad('misread: ' + wrong.join('; ')) : ok(`${cases.length} subject lines classified as expected`);
});

await test('buddy lists say when they expire (#58)', async (page) => {
  await page.goto(BASE);
  const put = (days) => page.evaluate((d) => localStorage.setItem('aigovops-nextgig-buddies-v1', JSON.stringify({ ph: [{ n: 'Sam Example', h: '', c: 'Example Co', t: '', u: '' }], li: [], at: Date.now() - d * 864e5 })), days);
  await put(28);
  await page.goto(BASE + '#buddies');
  await page.reload();
  await page.waitForSelector('main > *');
  /delete themselves on/.test(await mainText(page)) && /Your buddy lists delete themselves on/.test(await mainText(page)) ? ok('in the last three days, Buddy search warns before the lists go') : bad('no warning near expiry');
  await put(31);
  await page.reload();
  await page.waitForSelector('main > *');
  /Your buddy lists were deleted/.test(await mainText(page)) ? ok('after 30 days, Buddy search says the lists were deleted') : bad('lists vanished without a word');
  await page.goto(BASE + '#today');
  await page.reload();
  await page.goto(BASE + '#buddies');
  await page.waitForSelector('main > *');
  /Your buddy lists were deleted/.test(await mainText(page)) ? ok('the deleted notice is still there on a later visit to Buddy search') : bad('the deleted notice was lost after a reload elsewhere');
  const left = await page.evaluate(() => localStorage.getItem('aigovops-nextgig-buddies-v1-expired') || '');
  left === '1' ? ok('the expiry marker holds no contact data') : bad(`unexpected marker: ${left}`);
});

await test('destructive buttons confirm in a dialog (#59, #67)', async (page) => {
  await page.goto(BASE + '#pipeline');
  await page.click('[data-a="addjob"]');
  await page.fill('#f-company', 'Keep Me Co');
  await page.fill('#f-role', 'Analyst');
  await page.click('#frm button[type="submit"]');
  await page.evaluate(() => { location.hash = 'data'; });
  const btn = page.locator('button[data-a="wipelocal"]');
  await btn.waitFor();
  await btn.click();
  const d = await page.evaluate(() => { const c = document.getElementById('cdlg'); return { open: c.open, role: c.getAttribute('role'), title: document.getElementById('cdlgt')?.textContent || '', focus: document.activeElement?.id }; });
  d.open && d.role === 'alertdialog' && /Remove your data/.test(d.title) ? ok('Remove from this browser asks in an alert dialog that names what happens') : bad('no confirm dialog: ' + JSON.stringify(d));
  d.focus === 'cdlg-no' ? ok('focus starts on Cancel, so Enter does nothing harmful') : bad('focus started on ' + d.focus);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  const kept = /Keep Me Co/.test(await page.evaluate(() => localStorage.getItem('aigovops-nextgig-v1') || ''));
  kept && !(await page.evaluate(() => document.getElementById('cdlg').open)) ? ok('Escape closes it and removes nothing') : bad('Escape removed data or left the dialog open');
  await page.evaluate(() => { location.hash = 'pipeline'; });
  await page.locator('[data-a="editjob"], [data-edit], .job button').first().click().catch(() => {});
  if (await page.locator('#fdel').count()) {
    await page.click('#fdel');
    const nested = await page.evaluate(() => document.getElementById('cdlg').open && document.getElementById('dlg').open);
    nested ? ok('deleting a job asks in a dialog over the edit form') : bad('deleting a job did not ask');
    await page.click('#cdlg-ok');
    await page.waitForTimeout(200);
    !/Keep Me Co/.test(await page.evaluate(() => localStorage.getItem('aigovops-nextgig-v1') || '')) ? ok('pressing Delete in the dialog deletes the job') : bad('the job was not deleted');
  }
});

await test('phone tap targets and alerts (#67)', async (page) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto(BASE + '#start');
  await page.waitForSelector('main > *');
  const small = await page.evaluate(() => [...document.querySelectorAll('button, [role=button], input[type=checkbox], input[type=radio], select, .bnav a')]
    .filter((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width && r.height && s.visibility !== 'hidden' && !e.closest('dialog:not([open])') && (r.width < 24 || r.height < 24); })
    .map((e) => (e.getAttribute('aria-label') || e.textContent || e.name || e.tagName).trim().slice(0, 30)));
  !small.length ? ok('no button, checkbox or nav tab on Get started is under 24 px at 360 px wide') : bad(`${small.length} targets under 24 px: ${small.slice(0, 6).join(' | ')}`);
  const mini = await page.evaluate(() => { const b = [...document.querySelectorAll('button.mini')].find((x) => x.getClientRects().length); return b ? b.getBoundingClientRect().height : 44; });
  mini >= 44 ? ok('small buttons are 44 px tall') : bad(`small buttons are ${mini} px tall`);
  const nav = await page.evaluate(() => { const a = document.querySelector('.bnav a, .bnav button'); return a ? parseFloat(getComputedStyle(a).fontSize) : 14; });
  nav >= 14 ? ok('bottom bar labels are at least 14 px') : bad(`bottom bar labels are ${nav} px`);
  await page.evaluate(() => toast('Could not reach your account.'));
  const t = await page.evaluate(() => [document.getElementById('toast').getAttribute('role'), document.getElementById('toast').getAttribute('aria-live')]);
  t[0] === 'alert' && t[1] === 'assertive' ? ok('an error message is announced as an alert') : bad('error toast is ' + t.join('/'));
  await page.evaluate(() => { location.hash = 'data'; });
  await page.waitForSelector('#impt');
  await page.fill('#impt', 'not a backup');
  await page.click('[data-a="importtxt"]');
  (await page.evaluate(() => document.getElementById('toast').getAttribute('role'))) === 'alert' ? ok('a rejected backup is announced as an alert') : bad('a rejected backup was only a polite status');
  for (const m of ['That update could not be read. Ask Fo to repeat it.', 'No text found in scan.pdf. If it is a scanned image, upload a text version.']) {
    await page.evaluate((x) => toast(x), m);
    (await page.evaluate(() => document.getElementById('toast').getAttribute('role'))) === 'alert' ? ok('alert: ' + m.slice(0, 32)) : bad('not an alert: ' + m);
  }
  await page.evaluate(() => toast('Saved.'));
  (await page.evaluate(() => document.getElementById('toast').getAttribute('role'))) === 'status' ? ok('an ordinary message stays polite') : bad('ordinary toast became an alert');
});

await test('drafts only state what the member entered', async (page) => {
  await page.goto(BASE + '#profile');
  await page.waitForSelector('#gen .out');
  const read = () => page.evaluate(() => [...document.querySelectorAll('#gen .out')].map((e) => e.textContent).join('\n'));
  const empty = await read();
  await page.evaluate(() => localStorage.setItem('aigovops-nextgig-v1', JSON.stringify({ v: 1, jobs: [], profile: { former: 'Auditor', target: 'AI governance', years: '9', certs: 'IAPP AIGP (in progress), CRCM', wins: '- Cut review time by 57%' } })));
  await page.reload();
  await page.waitForSelector('#gen .out');
  const full = await read();
  const held = await page.evaluate(() => {
    const out = {};
    for (const c of ['PMP, in progress', 'PMP, currently studying', 'CIPP (expected 2027)', 'CRCM, AIGP in progress', 'PMP, in progress, CRCM']) {
      const i = document.querySelector('#pf-certs');
      i.value = c;
      i.dispatchEvent(new Event('input', { bubbles: true }));
      out[c] = (document.querySelector('#gen').textContent.match(/I hold ([^,]+)/) || [, ''])[1];
    }
    return Object.values(out).join('|');
  });
  held === '|||CRCM|CRCM' ? ok('a pending certification is never claimed as held') : bad('pending certification claimed: ' + held);
  const invented = /company-wide|along with many others|and earn |many years|experienced leader|I help teams/;
  !invented.test(empty + full) && /\[Say why in one true line/.test(empty) && /I am an auditor moving into AI governance work, with 9 years/.test(full) && /I hold CRCM/.test(full) && !/hold IAPP/.test(full) && /• Cut review/.test(full)
    ? ok('profile drafts use only entered facts and mark the gaps') : bad('profile drafts state something the member did not enter: ' + full);
});

await test('a resume read without Claude keeps the main facts', async (page) => {
  await page.goto(BASE);
  const h = await page.evaluate(() => heur(`Sam Testperson\nAustin, TX | sam@example.com\nSUMMARY\nCompliance manager with 9 years in financial services, moving on.\nEXPERIENCE\nCompliance Manager, Samplebank, Austin, TX\nMarch 2021 - October 2026\n- Led a team of 6\n- Cut review time from 21 days to 9 days\nRisk Analyst, Placeholder Union\nJune 2017 - February 2021\nSKILLS\nVendor risk, SQL\nCERTIFICATIONS\nCRCM, 2020`));
  h.former === 'Compliance Manager' && h.years === '9' && h.domain === 'financial services' && h.wins.length === 2 && h.certs === 'CRCM, 2020' && h.skills.join() === 'Vendor risk,SQL' && h.history.length === 2 && h.history[1].company === 'Placeholder Union'
    ? ok('title, years, results, skills and history are read on the device') : bad('resume facts missed: ' + JSON.stringify(h));
  const none = await page.evaluate(() => heur('Sam Testperson\nsam@example.com\nI like gardens.'));
  !none.former && !none.years && !none.wins.length && !none.history.length ? ok('facts that are not in the file stay empty') : bad('facts were guessed: ' + JSON.stringify(none));
});

await test('moving to Applied tells the truth about the follow-up date', async (page) => {
  await page.goto(BASE);
  const day = (n) => page.evaluate((n) => { const d = new Date(); d.setDate(d.getDate() + n); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, '0')).join('-'); }, n);
  const job = (id, next, nextNote) => ({ id, company: id, role: 'Lead', stage: 'Saved', next, nextNote });
  const jobs = [job('none', '', ''), job('apply', await day(0), 'Apply'), job('call', await day(0), 'Call Sam'), job('blank', await day(0), ''), job('later', await day(9), 'Apply')];
  await page.evaluate((jobs) => localStorage.setItem('aigovops-nextgig-v1', JSON.stringify({ v: 1, jobs })), jobs);
  await page.goto(BASE + '#pipeline');
  await page.reload();
  const got = {};
  for (const j of jobs) {
    await page.locator(`[data-a="move"][data-id="${j.id}"][data-d="1"]`).click();
    got[j.id] = [await page.textContent('#toast'), await page.evaluate((id) => JSON.parse(localStorage.getItem('aigovops-nextgig-v1')).jobs.find((x) => x.id === id).next, j.id)];
  }
  const five = await day(5);
  ['none', 'apply'].every((k) => got[k][1] === five && /5 days from now/.test(got[k][0])) && ['call', 'blank', 'later'].every((k) => got[k][1] === jobs.find((j) => j.id === k).next && /is kept/.test(got[k][0]))
    ? ok('the message matches the saved follow-up date') : bad('follow-up message and date differ: ' + JSON.stringify(got));
});

await test('answers can be added to the answer bank without Claude', async (page) => {
  await page.goto(BASE + '#interview');
  await page.fill('#bk-ai', 'Here you go:\n```json\n{"questions":[{"q":"Why us?","category":"Company","answer":"Because <b>x</b>.","sources":["CV"],"gaps":""}]}\n```');
  await page.click('[data-a="bankpaste"]');
  await page.click('[data-a="keepiv"]');
  await page.fill('#bk-ai', '**Q1: Tell me about you**\nA: I test things.\nQ2: Why now?\nA: It is time.');
  await page.click('[data-a="bankpaste"]');
  const cards = await page.locator('[data-a="keepiv"]').count();
  await page.fill('#bk-q', 'My own question');
  await page.fill('#bk-a', 'My own answer');
  await page.click('[data-a="bankadd"]');
  const t = await mainText(page);
  const big = (n) => JSON.stringify({ questions: Array.from({ length: 20 }, (_, i) => ({ q: `Set ${n} question ${i}`, answer: 'x' })) });
  for (const n of [1, 2, 3]) { await page.locator('#bk-ai').fill(big(n)); await page.click('[data-a="bankpaste"]'); }
  const kept = await page.locator('[data-a="keepiv"]').count();
  kept === 62 ? ok('pasting more replies never drops earlier drafts') : bad(`drafts were dropped: ${kept} of 62 left`);
  cards === 2 && /Answer bank \(2\)/.test(t) && /Because <b>x<\/b>\./.test(t) ? ok('a pasted reply and a typed answer both reach the answer bank') : bad(`answer bank: ${cards} cards`);
});

await test('Delete all my data', async (page) => {
  await page.goto(BASE + '#pipeline');
  await page.click('[data-a="addjob"]');
  await page.fill('#f-company', 'Delete Me Inc');
  await page.fill('#f-role', 'Analyst');
  await page.click('#frm button[type="submit"]');
  await page.evaluate(() => { location.hash = 'data'; });
  await page.click('[data-a="clear"]');
  await page.click('#cdlg-ok');
  await page.getByText('Deleted. Fresh start.', { exact: true }).waitFor();
  const left = await page.evaluate(() => Object.keys(localStorage).filter((k) => /nextgig/i.test(k) && /Delete Me Inc/.test(localStorage.getItem(k) || '')));
  left.length ? bad(`data still stored under ${left.join(', ')}`) : ok('Delete all my data removes the saved job');
});

await browser.close();
server.close();
console.log(fail ? `\n  ${fail} smoke test(s) failed\n` : '\n  all smoke tests passed\n');
process.exit(fail ? 1 : 0);
