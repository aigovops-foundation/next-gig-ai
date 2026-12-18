#!/usr/bin/env node
// Next Gig AI — one-tap Fo tests (ADR 0019), synthetic data only.
// A stand-in for the claude.ai runtime answers the Wajo connector's ask_fo, get_fo_reply,
// get_fo_conversation and start_fo_call. Checks that:
//  1. Outside Claude the Fo buttons are absent and the copy button stays.
//  2. Send the plan sends foPlaybook() in a new conversation, with the DAILY CHECK line only when ticked.
//  3. Tell Fo "go" continues that conversation; the conversation id never shows on the page.
//  4. Get Fo's latest update finds the last NEXTGIG-UPDATE line and opens it for review in Pipeline,
//     saving nothing until the member applies it.
//  5. Talk it through shows only an https call link.
//  6. A no-account listing (EarnIn careers) shows its note and link and stays out of sign-up requests.
// Run: cd tests && npm ci && npx playwright install chromium && node fo.mjs
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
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
const CID = 'conv-Zq7secret';

function fakeClaude() {
  return `(() => {
    const store = {}; const calls = window.__fo = [];
    const snap = (id, v) => ({ id, exists: v !== undefined, metadata: { fromCache: false }, data: () => v });
    const doc = (path) => ({ async get() { return snap(path.split('/').pop(), store[path]); }, async set(v) { store[path] = v; }, async delete() { delete store[path]; } });
    const collection = (path) => ({ doc: (k) => doc(path + '/' + k), async get() { return { docs: [] }; } });
    const user = { async id() { return 'fo-tester'; }, async me() { return { name: 'Fo Tester', email: 'fo@example.com' }; } };
    const mcp = { async callTool(server, tool, input) {
      calls.push([server, tool, input]);
      if (tool === 'ask_fo') return { payload: { status: 'complete', conversationId: ${JSON.stringify(CID)}, response: input.message === 'go' ? 'Stage 3 is next.' : 'Got the plan. Stage 1 done; reply go.' } };
      if (tool === 'get_fo_reply') return { payload: { status: 'complete', response: 'done' } };
      if (tool === 'get_fo_conversation' && window.__onlyPlan) return { payload: { turns: [
        { role: 'user', text: 'Next Gig end-to-end plan\\nNEXTGIG-UPDATE v1 {"jobs":[{"company":"Usercorp","role":"","stage":"Saved","note":""}]}\\nNEXTGIG-UPDATE v1 {"jobs":[{"company":"","role":"","stage":"","note":""}]}' },
        { role: 'assistant', text: 'Stage 1 done. Reply go.\\nNEXTGIG-UPDATE v1 {"jobs":[{"company":"","role":"","stage":"","note":""}]}' } ] } };
      if (tool === 'get_fo_conversation') return { payload: { turns: [
        { role: 'assistant', text: 'Old.\\nNEXTGIG-UPDATE v1 {"jobs":[{"company":"Oldco","role":"PM","stage":"Saved","note":"old"}]}' },
        { role: 'user', text: 'go' },
        { role: 'assistant', text: 'Shortlist ready {see below}.\\nNEXTGIG-UPDATE v1 {"jobs":[{"company":"Contoso Labs","role":"AI Product Lead","stage":"Saved","note":"fits governance work"}]}\\nThanks {for} waiting.' } ] } };
      if (tool === 'start_fo_call') return { payload: window.__badCall ? { joinUrl: 'javascript:alert(1)', expiresAt: '2026-12-17T17:00:47Z' } : { joinUrl: 'https://wajo.example/call/abc123', expiresAt: '2026-12-17T17:00:47Z' } };
      throw { code: 'unavailable' };
    } };
    window.claude = { use: async (n) => (n === 'user' ? user : n === 'db' ? { collection, doc } : n === 'mcp' ? mcp : null) };
  })();`;
}
const foCalls = (page) => page.evaluate(() => window.__fo.map((c) => [c[1], c[2]]));
async function closeDlg(page) {
  const c = page.locator('#dlg[open] #fcancel');
  if (await c.count()) await c.click();
}

console.log('Fo one-tap (ADR 0019)');
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(BASE + '#start');
  await page.waitForSelector('#frmore');
  const start = await page.locator('main').textContent();
  check(start.includes('Your story, loaded by Fo') && start.includes('Let Fo load my story') && start.includes('A call with Fo'), 'start introduces Fo', 'Fo start copy missing');
  check(!start.includes('Opened from its claude.ai link'), 'old resume note is gone', 'old resume note remains');
  const phases = page.locator('.phase');
  check((await phases.count()) === 16 && (await phases.filter({ has: page.locator('b', { hasText: 'Fo:' }) }).count()) === 16, 'every journey step has a Fo line', 'a journey step lacks a Fo line');
  check(start.includes('Connect Fo') && !start.includes('Sign up for your tools'), 'journey connects Fo', 'old tools step remains');
  await page.click('#langtog');
  check((await page.locator('main').textContent()).includes('Tu historia, cargada por Fo'), 'Fo start copy translates to Spanish', 'Fo start copy not translated');
  await page.goto(BASE + '#guide');
  await page.waitForSelector('main h2');
  check((await page.locator('main').textContent()).includes('Una llamada con Fo'), 'Fo guide heading translates', 'Fo guide heading not translated');
  await page.click('#langtog');
  check((await page.locator('main').textContent()).includes('real phone call Fo places'), 'guide explains the Wajo call', 'Wajo call explanation missing');
  await page.goto(BASE + '#reflect');
  await page.waitForSelector('main h2');
  check((await page.locator('main').textContent()).includes('Fo does not receive it'), 'private check-in stays separate from Fo', 'check-in privacy boundary missing');
  await page.goto(BASE + '#data');
  await page.waitForSelector('main h2');
  check((await page.locator('main').textContent()).includes('does not sync them automatically'), 'data page explains tracker boundary', 'tracker boundary missing');
  await page.goto(BASE + '#autogig');
  await page.waitForSelector('main h2');
  check((await page.locator('main').textContent()).includes('Enforced, not promised'), 'safety rules have the Fo introduction', 'safety introduction missing');
  await ctx.close();
}
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(BASE + '#setup');
  await page.waitForSelector('[data-a="foplay"]');
  check((await page.locator('[data-a="fosend"]').count()) === 0, 'outside Claude, no Fo send buttons', 'Fo send buttons shown outside Claude');
  check((await page.locator('[data-a="foplay"]').count()) === 1, 'outside Claude, the copy button stays', 'copy button missing');
  await ctx.close();
}
{
  const ctx = await browser.newContext();
  await ctx.addInitScript(fakeClaude());
  const page = await ctx.newPage();
  await page.goto(BASE + '#setup');
  await page.waitForSelector('[data-a="fosend"]');
  ok('in Claude, the Fo buttons show');

  await page.click('[data-a="fosend"]');
  await page.waitForSelector('#dlg[open]');
  let c = await foCalls(page);
  let ask = c.find((x) => x[0] === 'ask_fo');
  check(ask && ask[1].newConversation === true && /Next Gig end-to-end plan/.test(ask[1].message), 'Send the plan sends the plan in a new conversation', 'plan not sent as a new conversation');
  check(ask && !/DAILY CHECK/.test(ask[1].message), 'no daily check unless ticked', 'daily check sent without the box ticked');
  await closeDlg(page);

  await page.check('#fo-daily');
  await page.click('[data-a="fosend"]');
  await page.waitForSelector('#dlg[open]');
  c = await foCalls(page);
  ask = c.filter((x) => x[0] === 'ask_fo').at(-1);
  check(ask && /DAILY CHECK/.test(ask[1].message) && /Never reply, apply or send/.test(ask[1].message), 'ticked: the plan asks for a read-only daily check', 'daily check line missing when ticked');
  await closeDlg(page);

  await page.click('[data-a="fogo"]');
  await page.waitForSelector('#dlg[open]');
  c = await foCalls(page);
  ask = c.filter((x) => x[0] === 'ask_fo').at(-1);
  check(ask && ask[1].message === 'go' && ask[1].conversationId === CID && !ask[1].newConversation, 'Tell Fo "go" continues the same conversation', 'go did not continue the conversation');
  await closeDlg(page);

  await page.evaluate(() => (window.__onlyPlan = true));
  await page.click('[data-a="foget"]');
  await page.waitForTimeout(500);
  check(!(await page.evaluate(() => location.hash === '#pipeline')), 'the sent plan and the blank example line are never read as an update', 'the plan template opened a Pipeline review');
  await page.evaluate(() => (window.__onlyPlan = false));
  const jobsBefore = await page.evaluate(() => JSON.stringify(window.__dbLog || null));
  await page.click('[data-a="foget"]');
  await page.waitForFunction(() => location.hash === '#pipeline');
  await page.waitForTimeout(300);
  const body = await page.locator('body').innerText();
  check(/Contoso Labs/.test(body) && !/Oldco/.test(body), 'Get Fo’s latest update opens the newest update line for review', 'latest update not shown for review');
  check((await page.locator('[data-a="mailapply"]').count()) === 1, 'nothing is saved until the member applies it', 'no apply step shown');
  const saved = await page.evaluate(() => localStorage.getItem('aigovops-nextgig-v1') || '') ;
  check(!/Contoso Labs/.test(saved), 'the update is not in saved state before Apply', 'update saved before Apply');
  check(!(await page.content()).includes(CID), 'the conversation id never appears on the page', 'conversation id shown on the page');
  await page.click('[data-a="mailapply"]');
  await page.waitForTimeout(300);
  await page.goto(BASE + '#setup');
  await page.waitForSelector('[data-a="foget"]');
  await page.click('[data-a="foget"]');
  await page.waitForTimeout(600);
  const again = await page.locator('[data-mail]').count();
  check(again === 0, 'an update already applied is not offered again', `an applied update was offered again (${again} items)`);
  void jobsBefore;

  await page.goto(BASE + '#setup');
  await page.waitForSelector('[data-a="focall"]');
  await page.click('[data-a="focall"]');
  await page.waitForSelector('#dlg[open]');
  const href = await page.locator('#dlg a.btn.pri').getAttribute('href');
  check(href === 'https://wajo.example/call/abc123', 'Talk it through shows the https call link', 'call link missing: ' + href);
  await closeDlg(page);
  await page.evaluate(() => (window.__badCall = true));
  await page.click('[data-a="focall"]');
  await page.waitForTimeout(400);
  check((await page.locator('#dlg[open] a[href^="javascript"]').count()) === 0, 'a non-https call link is refused', 'non-https call link shown');
  await ctx.close();
}

{
  // A listing with no account to create (EarnIn careers) shows its note and link, and is never
  // put in a sign-up request for Fo.
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(BASE + '#setup');
  await page.waitForSelector('[data-tuse="EarnIn careers"]');
  const row = page.locator('fieldset.tu', { has: page.locator('[data-tuse="EarnIn careers"]') });
  const rowText = await row.innerText();
  check(/No account needed/.test(rowText) && /Greenhouse/.test(rowText), 'EarnIn row shows its no-account note', 'EarnIn note missing: ' + rowText);
  check((await row.locator('a[href="https://www.earnin.com/careers"]').count()) === 1, 'EarnIn row links to its careers page', 'EarnIn link missing');
  await page.check('[data-tuse="EarnIn careers"][value="yes"]');
  await page.waitForTimeout(200);
  const req = await page.evaluate(() => foRequest());
  check(req === '', 'EarnIn alone makes no sign-up request for Fo', 'sign-up request names EarnIn: ' + req);
  const plan = await page.evaluate(() => foPlaybook());
  check(!/EarnIn/.test(plan.slice(plan.indexOf('SERVICES:'))), 'the Fo plan does not ask Fo to sign up for EarnIn', 'Fo plan lists EarnIn under services');
  await ctx.close();
}

await browser.close();
server.close();
if (fail) { console.log(`\n${fail} check(s) failed`); process.exit(1); }
console.log('\nAll Fo checks passed');
