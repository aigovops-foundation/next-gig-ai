#!/usr/bin/env node
// Next Gig AI — the 16 walkthrough steps and the "Find it for me" connectors, synthetic data only.
// Runs next-gig.html, the exact file published as the claude.ai artifact. Checks that:
//  1. At desktop and phone width, every step ticks, stays ticked after a reload, shows its Fo line,
//     and links to a page that opens, with no page errors, sideways scrolling or outside requests.
//  2. With a stand-in for the claude.ai runtime, Search Gmail and Search Google Drive list what the
//     connector returns, say so when nothing is found or the connector fails, and "Use this" opens
//     the review without saving.
//  3. Searching and importing only ever call read-only connector tools, and never Wajo.
// It can't sign in to claude.ai, so it says nothing about a real Gmail, Drive or Wajo connection.
// Run: cd tests && npm ci && npx playwright install chromium && node walkthrough.mjs
import { chromium } from 'playwright';
import { serveApp } from './browser-app.mjs';

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const { server, base } = await serveApp();
const APP = base + 'next-gig.html';
const KEY = 'aigovops-nextgig-v1';
const STEPS = 16;
const READ_ONLY = new Set(['Gmail/search_threads', 'Gmail/get_message', 'Google Drive/search_files', 'Google Drive/read_file_content']);
let fail = 0;
const check = (cond, yes, no) => { if (!cond) fail++; console.log(cond ? '  ✓ ' + yes : '  ✗ ' + no); };

async function test(name, viewport, fn, init) {
  console.log(name);
  const ctx = await browser.newContext({ viewport });
  if (init) await ctx.addInitScript(init.script, init.arg);
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  const errors = [], outside = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => { if (!r.url().startsWith(base) && !/^(data|blob):/.test(r.url())) outside.push(r.url()); });
  try {
    await fn(page);
    check(!errors.length, 'no page errors', 'page errors: ' + errors.join(' | '));
    check(!outside.length, 'nothing sent to another site', 'contacted ' + [...new Set(outside)].join(', '));
  } catch (e) { check(false, '', `${name}: ${e.message.split('\n')[0]}`); }
  finally { await ctx.close(); }
}
const unfold = async (page) => { if (!(await page.locator('#frmore').evaluate((d) => d.open))) await page.click('#frmore > summary'); };

for (const [label, viewport] of [['desktop', { width: 1280, height: 900 }], ['phone', { width: 390, height: 844 }]])
  await test(`Walkthrough steps, ${label}`, viewport, async (page) => {
    await page.goto(APP + '#journey');
    await unfold(page);
    const boxes = page.locator('main [data-jr]');
    const ids = await boxes.evaluateAll((els) => els.map((el) => el.dataset.jr));
    check(ids.length === STEPS && new Set(ids).size === STEPS, `${STEPS} steps, each with its own id`, `found steps: ${ids.join(', ')}`);
    const fo = await page.locator('main .phase').evaluateAll((els) => els.filter((el) => /^Fo: \S/m.test(el.innerText)).length);
    check(fo === STEPS, 'every step has a Fo: line', `${fo} of ${STEPS} steps have a Fo: line`);
    for (const id of ids) await page.locator(`main [data-jr="${id}"]`).check();
    check(await page.locator('#frmore').evaluate((d) => d.open), 'the list stays open while you tick', 'ticking a step folds the list away');
    await page.waitForFunction(([k, n]) => Object.values(JSON.parse(localStorage.getItem(k) || '{}').journey || {}).filter(Boolean).length === n, [KEY, ids.length]);
    await page.reload();
    await unfold(page);
    const kept = await boxes.evaluateAll((els) => els.filter((el) => el.checked).length);
    check(kept === STEPS, 'every step stays ticked after a reload', `${kept} of ${STEPS} steps stayed ticked`);
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scrolling', 'the page scrolls sideways');
    const links = await page.locator('main .phase p:first-of-type > a[href^="#"]').evaluateAll((els) => els.map((a) => [a.getAttribute('href'), a.textContent.trim()]));
    const broken = links.length === STEPS ? [] : [`${links.length} links for ${STEPS} steps`];
    for (const [href, text] of links) {
      // Load my story lives folded inside Get started, so its own page is the one marked current.
      const want = href === '#load' ? 'start' : href.slice(1);
      if (text === 'Open') broken.push(`${href} names no page`);
      await page.goto('about:blank');
      await page.goto(APP + href);
      const at = await page.locator('main h2').first().innerText().catch(() => '');
      const known = await page.evaluate((v) => !!document.querySelector(`#nav a[href="#${v}"], #more a[href="#${v}"]`), want);
      if (!at || !known) broken.push(href);
    }
    check(!broken.length, 'every step links to a page that opens', 'broken step links: ' + broken.join(', '));
  });

const RESUME = 'Riley Sample\nProgram Manager, Example Corp, 2018 to 2026\nRan a 12 person delivery team and cut release time by 30 percent.\nSkills: planning, SQL, stakeholder updates.\n';
// A stand-in for the claude.ai runtime. Answers follow the connectors' published shapes.
const runtime = ({ mode, resume }) => {
  window.__calls = [];
  const answers = {
    'Gmail/search_threads': { threads: [{ id: 't1', messages: [{ id: 'm1', subject: 'Resume for Riley Sample', sender: 'riley@example.com', date: '2026-12-01T10:00:00Z' }] }] },
    'Gmail/get_message': { id: 'm1', plaintextBody: resume },
    'Google Drive/search_files': { files: [{ id: 'f1', title: '<img src=x onerror=window.__xss=1>Riley resume', modifiedTime: '2026-12-02T10:00:00Z' }] },
    'Google Drive/read_file_content': { fileContent: resume },
  };
  const mcp = { async callTool(server, tool) {
    const id = server + '/' + tool;
    window.__calls.push(id);
    if (mode === 'error') throw { code: 'needs_auth' };
    return { payload: mode === 'empty' ? {} : answers[id] };
  } };
  window.claude = { use: async (name) => (name === 'mcp' ? mcp : null) };
};
const calls = (page) => page.evaluate(() => window.__calls);
const search = async (page, where) => {
  await page.goto(APP + '#load');
  await unfold(page);
  check(!(await calls(page)).length, `${where}: nothing is searched until you ask`, `${where} was called before the button`);
  await page.click(`[data-a="find"][data-w="${where}"]`);
};
const panel = (page) => page.locator('section.panel', { has: page.locator('[data-a="find"]') }).first();

for (const where of ['Gmail', 'Google Drive']) {
  const size = { width: 390, height: 844 };
  await test(`${where}: a resume is found`, size, async (page) => {
    await search(page, where);
    await page.click('[data-a="importfound"]');
    await page.waitForSelector('[data-a="applyparse"]');
    check(true, 'Use this opens the review', '');
    check(!(await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}').profile?.name, KEY)), 'nothing is saved before Looks right', 'the profile was saved without review');
    check(!(await page.evaluate(() => window.__xss)), 'file names are shown as text', 'a file name ran as HTML');
    const made = await calls(page);
    check(made.length > 1 && made.every((c) => READ_ONLY.has(c) && c.startsWith(where + '/')), 'only read-only tools were called', 'tools called: ' + made.join(', '));
  }, { script: runtime, arg: { mode: 'found', resume: RESUME } });
  await test(`${where}: nothing found`, size, async (page) => {
    await search(page, where);
    await panel(page).getByText('Nothing found. Try uploading instead.').waitFor();
    check(true, 'says nothing was found', '');
  }, { script: runtime, arg: { mode: 'empty', resume: RESUME } });
  await test(`${where}: not connected`, size, async (page) => {
    await search(page, where);
    await panel(page).getByText(`Could not search ${where} (needs_auth)`).waitFor();
    check(true, 'says the search failed and what to check', '');
  }, { script: runtime, arg: { mode: 'error', resume: RESUME } });
}

await browser.close();
server.close();
console.log(fail ? `\n${fail} walkthrough or connector check(s) failed` : '\nAll walkthrough and connector checks passed');
process.exit(fail ? 1 : 0);
