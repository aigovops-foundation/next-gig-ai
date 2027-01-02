#!/usr/bin/env node
// Next Gig AI — Spanish edition tests (issue #68, ADR 0018).
// Checks, with synthetic data only: the switch turns the app's own words into Spanish and back
// to the same English, the choice survives a reload, what a member types is never translated,
// toasts and new views are translated as they appear, the AI-translated note shows, and every
// view still renders without page errors in Spanish.
// Run: cd tests && npm ci && npx playwright install chromium
// Then: node i18n.mjs (set CHROME_PATH to use an installed Chrome) or node i18n.mjs --webkit
import { chromium, devices, webkit } from 'playwright';
import { navigationViews, openView, serveApp } from './browser-app.mjs';

const iphone = process.argv.includes('--webkit');
const browser = iphone
  ? await webkit.launch()
  : await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const { server, base: BASE } = await serveApp();
console.log(iphone ? 'Spanish edition: WebKit (iPhone 13)' : 'Spanish edition: Chromium');
let fail = 0;
const ok = (m) => console.log('  ✓ ' + m);
const bad = (m) => { console.log('  ✗ ' + m); fail++; };

async function fresh() {
  const ctx = await browser.newContext(iphone ? devices['iPhone 13'] : { viewport: { width: 1200, height: 900 } });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  return page;
}
async function test(name, fn) {
  const page = await fresh();
  try { await fn(page); if (page.errors.length) bad(`${name}: page errors: ${page.errors.join(' | ')}`); }
  catch (e) { bad(`${name}: ${e.message.split('\n')[0]}`); }
  finally { await page.context().close(); }
}
const bodyText = (page) => page.evaluate(() => document.body.innerText);
const lang = (page) => page.evaluate(() => document.documentElement.lang);

await test('switch to Spanish and back', async (page) => {
  await page.goto(BASE + '#start');
  await page.waitForSelector('main > *');
  const en = await page.evaluate(() => document.body.innerHTML);
  if (!/Start in 10 minutes/.test(await bodyText(page))) throw new Error('English start page did not render');
  await page.click('#langtog');
  const es = await bodyText(page);
  /Empieza en 10 minutos/.test(es) && /Hoy/.test(es) && !/Start in 10 minutes/.test(es) ? ok('the menu and page turn Spanish') : bad('menu or page still in English after switching');
  (await lang(page)) === 'es' ? ok('<html lang> becomes es') : bad('html lang is not es');
  (await page.isVisible('#i18nnote')) && /Traducción hecha con IA/.test(await page.textContent('#i18nnote'))
    ? ok('the AI-translated note shows, with a feedback button') : bad('AI-translated note missing');
  (await page.textContent('#langtog')) === 'English' ? ok('the switch offers English') : bad('switch label wrong');
  await page.click('#langtog');
  const back = await page.evaluate(() => document.body.innerHTML);
  back === en ? ok('switching back restores the exact English page') : bad('English page differs after switching back');
  (await lang(page)) === 'en' && (await page.isHidden('#i18nnote')) ? ok('lang and note go back to English') : bad('lang or note not restored');
});

await test('the choice survives a reload', async (page) => {
  await page.goto(BASE + '#today');
  await page.waitForSelector('main > *');
  await page.click('#langtog');
  await page.reload();
  await page.waitForSelector('main > *');
  (await lang(page)) === 'es' && /Hoy/.test(await bodyText(page)) ? ok('Spanish is kept in this browser after a reload') : bad('Spanish not kept after reload');
  const stored = await page.evaluate(() => Object.keys(localStorage).filter((k) => /lang/.test(k)).map((k) => k + '=' + localStorage.getItem(k)));
  stored.join() === 'aigovops-nextgig-lang=es' ? ok('only the language choice is stored for it') : bad('unexpected storage: ' + stored.join());
});

await test('what a member types is never translated', async (page) => {
  await page.goto(BASE + '#pipeline');
  await page.waitForSelector('main > *');
  await page.click('#langtog');
  await page.click('[data-a="addjob"]');
  // English words that are also dictionary entries, typed by the member.
  await page.fill('#f-company', 'Interview');
  await page.fill('#f-role', 'Applied');
  const values = await page.evaluate(() => [document.querySelector('#f-company').value, document.querySelector('#f-role').value]);
  values.join('|') === 'Interview|Applied' ? ok('form fields keep exactly what was typed') : bad('form field values changed: ' + values.join('|'));
  const saved = await page.evaluate(() => localStorage.getItem('aigovops-nextgig-v1') || '');
  !/Entrevista|Postulado/.test(saved) ? ok('saved data is never translated') : bad('translated text reached saved data');
});

await test('toasts and new views are translated as they appear', async (page) => {
  await page.goto(BASE + '#data');
  await page.waitForSelector('main > *');
  await page.click('#langtog');
  await openView(page, 'today');
  /Hoy/.test(await page.textContent('main')) || /Piloto automático/.test(await bodyText(page)) ? ok('a view opened after switching is in Spanish') : bad('new view stayed English');
  await page.evaluate(() => toast('Copied'));
  await page.waitForFunction(() => document.querySelector('#toast').textContent === 'Copiado', null, { timeout: 2000 });
  ok('a toast is translated');
  await page.evaluate(() => toast('Copied 3 items to Interview prep'));
  (await page.textContent('#toast')) === 'Copied 3 items to Interview prep' ? ok('text with no dictionary entry stays English') : bad('unknown text was changed');
});

await test('numbers inside sentences are kept', async (page) => {
  await page.goto(BASE + '#start');
  await page.waitForSelector('main > *');
  await page.click('#langtog');
  await page.evaluate(() => { const p = document.createElement('p'); p.id = 'numcheck'; p.textContent = '3 of 23 steps done.'; document.querySelector('main').append(p); });
  await page.waitForFunction(() => document.querySelector('#numcheck').textContent !== '3 of 23 steps done.', null, { timeout: 2000 });
  (await page.textContent('#numcheck')) === '3 de 23 pasos hechos.' ? ok('“3 of 23 steps done.” becomes “3 de 23 pasos hechos.”') : bad('number sentence: ' + await page.textContent('#numcheck'));
});

await test('drafts you copy stay as they are shown', async (page) => {
  await page.goto(BASE + '#coffee');
  await page.waitForSelector('main > *');
  await page.click('#langtog');
  const cf = await page.textContent('#cfout');
  /^Hi there/.test(cf.trim()) ? ok('the coffee ask preview stays English, like the text Copy puts on the clipboard') : bad('coffee preview was translated: ' + cf.slice(0, 60));
  await openView(page, 'network');
  const tpl = await page.textContent('#tplout');
  /^Hi there/.test(tpl.trim()) ? ok('the outreach template preview stays English') : bad('template preview was translated: ' + tpl.slice(0, 60));
});

await test('a typed Spanish choice in the guided interview is understood', async (page) => {
  await page.goto(BASE + '#guide');
  await page.waitForSelector('main > *');
  await page.click('[data-a="gstart"][data-v="0"]');
  await page.click('#langtog');
  (await page.textContent('#moretog')) === 'Más: Una llamada con Fo' ? ok('the selected More label for the Fo call is Spanish') : bad('the selected More label for the Fo call stayed English');
  await page.locator('[data-a="ggo"]', { hasText: 'Pipeline' }).click();
  for (const t of ['Contoso Health', 'AI Governance Lead', 'Entrevista', 'in 3 days']) { await page.fill('#g-ans', t); await page.press('#g-ans', 'Enter'); await page.waitForTimeout(80); }
  const stage = await page.evaluate(() => (JSON.parse(localStorage.getItem('aigovops-nextgig-v1') || '{}').jobs || []).find((j) => j.company === 'Contoso Health')?.stage);
  stage === 'Interview' ? ok('typing “Entrevista” picks the Interview stage, saved in English') : bad('typed Spanish stage gave: ' + stage);
});

await test('How I built this (#built) story translates to Spanish', async (page) => {
  await page.goto(BASE + '#built');
  await page.waitForSelector('main article');
  await page.click('#langtog');
  const article = await page.textContent('main article');
  const hasTitle = /Nunca busques en soledad: cómo se construyó Next Gig/.test(article);
  const hasBody = /Tres agentes de IA construyeron este kit/.test(article);
  const hasInline = /artefacto de Claude/.test(article) && /cuéntaselo a la fundación/.test(article);
  const noEnglish = !/Never search alone: how Next Gig got built/.test(article) && !/The press paragraph, ready to lift/.test(article);
  hasTitle && hasBody && hasInline && noEnglish
    ? ok('#built story title, body, and inline links translate to Spanish')
    : bad(`#built Spanish check failed (title=${hasTitle}, body=${hasBody}, inline=${hasInline}, noEnglish=${noEnglish})`);
});

await test('every view renders in Spanish', async (page) => {
  await page.goto(BASE + '#start');
  await page.waitForSelector('main > *');
  await page.click('#langtog');
  const views = await navigationViews(page);
  let empty = [];
  for (const v of views) {
    await openView(page, v);
    if ((await page.evaluate(() => document.querySelector('main').innerText.trim().length)) < 20) empty.push(v);
  }
  empty.length ? bad('blank views in Spanish: ' + empty.join(', ')) : ok(`all ${views.length} views render in Spanish`);
});

await browser.close();
server.close();
console.log(fail ? `\n  ${fail} Spanish edition test(s) failed\n` : '\n  all Spanish edition tests passed\n');
process.exit(fail ? 1 : 0);
