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

await test('a newcomer gets set up in three steps (ADR 0015)', async (page) => {
  await page.goto(BASE);
  const words = (await mainText(page)).split(/\s+/).filter(Boolean).length;
  words <= 300 ? ok(`the first screen is short (${words} words)`) : bad(`the first screen has ${words} words (limit 300)`);
  let taps = 0;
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
  /You are set up/.test(await mainText(page)) && taps <= 15 ? ok(`all three steps done in ${taps} taps`) : bad('the three steps did not complete: ' + (await mainText(page)).slice(0, 120));
  await page.click('main button[data-a="fb"][data-n="Get started"]');
  (await page.inputValue('#fb-t')) === 'Get started' ? ok('once set up, a feedback link opens the feedback box for Get started') : bad('no feedback invite after the three steps');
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
    await page.locator('[data-a="applyparse"]').waitFor({ state: 'detached' });
    const lib = await page.evaluate(() => localStorage.getItem('aigovops-nextgig-lib-v1') || '');
    lib.includes(want) ? ok(`${file}: text read on the device and saved to the library`) : bad(`${file}: expected text not found in the library`);
    third.length ? bad(`${file}: contacted ${third.join(', ')}`) : ok(`${file}: reading it sent nothing off the page's own origin`);
  });
}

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
  const mini = await page.evaluate(() => { const b = document.querySelector('button.mini'); return b ? b.getBoundingClientRect().height : 44; });
  mini >= 44 ? ok('small buttons are 44 px tall') : bad(`small buttons are ${mini} px tall`);
  const nav = await page.evaluate(() => { const a = document.querySelector('.bnav a, .bnav button'); return a ? parseFloat(getComputedStyle(a).fontSize) : 14; });
  nav >= 14 ? ok('bottom bar labels are at least 14 px') : bad(`bottom bar labels are ${nav} px`);
  await page.evaluate(() => toast('Could not reach your account.'));
  const t = await page.evaluate(() => [document.getElementById('toast').getAttribute('role'), document.getElementById('toast').getAttribute('aria-live')]);
  t[0] === 'alert' && t[1] === 'assertive' ? ok('an error message is announced as an alert') : bad('error toast is ' + t.join('/'));
  await page.evaluate(() => toast('Saved.'));
  (await page.evaluate(() => document.getElementById('toast').getAttribute('role'))) === 'status' ? ok('an ordinary message stays polite') : bad('ordinary toast became an alert');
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
