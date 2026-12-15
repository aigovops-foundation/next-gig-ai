#!/usr/bin/env node
// Next Gig AI — recorded voice tests (ADR 0020).
// Checks, in both builds (index.html with voice/*.mp3, and the single-file next-gig.html): every fixed
// line in src/content/voice-lines.json has a clip the page can load under its own Content Security
// Policy; say() plays the clip for a fixed line, falls back to a voice for any other text and in
// Spanish; Stop silences a clip; and the page asks no other site for audio.
// Run: cd tests && npm ci && npx playwright install chromium
// Then: node voice.mjs (set CHROME_PATH to use an installed Chrome) or node voice.mjs --webkit
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, devices, webkit } from 'playwright';
import { HERE, serveApp } from './browser-app.mjs';

const iphone = process.argv.includes('--webkit');
const browser = iphone
  ? await webkit.launch()
  : await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const { server, base: BASE } = await serveApp();
const LINES = JSON.parse(readFileSync(join(HERE, '../src/content/voice-lines.json'), 'utf8')).lines;
console.log(iphone ? 'Recorded voice: WebKit (iPhone 13)' : 'Recorded voice: Chromium');
let fail = 0;
const ok = (m) => console.log('  ✓ ' + m);
const bad = (m) => { console.log('  ✗ ' + m); fail++; };

for (const file of ['index.html', 'next-gig.html']) {
  const ctx = await browser.newContext(iphone ? devices['iPhone 13'] : { viewport: { width: 1200, height: 900 } });
  const errors = [], offsite = [];
  const watch = (p) => {
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('request', (r) => { if (!r.url().startsWith(BASE) && !/^(data|blob):/.test(r.url())) offsite.push(r.url()); });
  };
  let page = await ctx.newPage();
  watch(page);
  // Record what plays instead of making sound; "play" ends at once so say() returns.
  await ctx.addInitScript(() => {
    window.__played = [];
    HTMLMediaElement.prototype.play = function () {
      window.__played.push(this.src);
      setTimeout(() => this.dispatchEvent(new Event('ended')), 10);
      return Promise.resolve();
    };
    const synth = { speaking: false, cancel() {}, getVoices: () => [], speak(u) { window.__played.push('device:' + u.text); setTimeout(() => u.onend && u.onend(), 10); } };
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
    window.SpeechSynthesisUtterance = window.SpeechSynthesisUtterance || function (t) { this.text = t; };
  });
  const html = readFileSync(join(HERE, '..', file), 'utf8');
  const clips = file === 'index.html' ? LINES.map((l) => `voice/${l.id}.mp3`) : html.match(/data:audio\/mpeg;base64,[A-Za-z0-9+/=]+/g) || [];
  // Open the ten-question voice mode the way a member does: Load my story, then "Just talk".
  const openVoice = async () => {
    await page.goto(BASE + file + '#load');
    await page.waitForSelector('main > *');
    await page.evaluate(() => { const d = document.getElementById('frmore'); if (d) d.open = true; });
    await page.evaluate(() => { window.__played = []; });
    await page.locator('[data-a="voice"][data-k="profile"]').click();
    await page.waitForFunction(() => window.__played.length > 0, null, { timeout: 15000 }).catch(async () => {
      throw new Error('nothing was read aloud; dialog: ' + (await page.evaluate(() => document.getElementById('dlg').open)));
    });
    return page.evaluate(() => window.__played);
  };
  try {
    clips.length === LINES.length ? ok(`${file}: ${clips.length} recorded lines built in`) : bad(`${file}: ${clips.length} clips for ${LINES.length} lines`);
    await page.goto(BASE + file + '#start');
    await page.waitForSelector('main > *');
    // Each clip loads and decodes under the page's own Content Security Policy (media-src).
    const failed = await page.evaluate(async (list) => {
      const res = [];
      for (const [i, src] of list.entries()) {
        res.push(await new Promise((r) => {
          const a = new Audio();
          const t = setTimeout(() => r(i + ' timed out'), 8000);
          a.onloadedmetadata = () => { clearTimeout(t); r(a.duration > 0.3 ? '' : i + ' too short (' + a.duration + ')'); };
          a.onerror = () => { clearTimeout(t); r(i + ' did not load'); };
          a.src = src;
          a.load();
        }));
      }
      return res.filter(Boolean);
    }, clips);
    failed.length ? bad(`${file}: clips that did not load: ${failed.join('; ')}`) : ok(`${file}: every clip loads under the page's CSP`);

    const played = await openVoice();
    played.length === 1 && (file === 'index.html' ? played[0].endsWith('voice/profile-name.mp3') : played[0].startsWith('data:audio/mpeg;base64,'))
      ? ok(`${file}: voice mode reads its first question in the recorded voice`)
      : bad(`${file}: first question played ${JSON.stringify(played).slice(0, 200)}`);
    await page.evaluate(() => { window.__played = []; });
    await page.getByRole('button', { name: 'Next' }).click();
    await page.waitForFunction(() => window.__played.length > 0);
    const second = await page.evaluate(() => window.__played);
    file !== 'index.html' || second[0].endsWith('voice/profile-former.mp3')
      ? ok(`${file}: the next question plays its own recording`)
      : bad(`${file}: next question played ${JSON.stringify(second).slice(0, 200)}`);
    // Closing voice mode stops the recording.
    const silenced = await page.evaluate(async () => {
      HTMLMediaElement.prototype.play = function () { window.__clip = this; return Promise.resolve(); };
      document.querySelector('[data-v="again"]').click();
      await new Promise((r) => setTimeout(r, 50));
      document.getElementById('dlg').close();
      await new Promise((r) => setTimeout(r, 50));
      return !!window.__clip && window.__clip.paused;
    });
    silenced ? ok(`${file}: closing voice mode stops the recording`) : bad(`${file}: recording kept going after close`);

    // Spanish (a fresh visit): the recordings are English, so a voice reads the question instead.
    await page.evaluate(() => localStorage.setItem('aigovops-nextgig-lang', 'es'));
    await page.close();
    page = await ctx.newPage();
    watch(page);
    const es = await openVoice();
    es.length === 1 && es[0].startsWith('device:') ? ok(`${file}: Spanish uses a voice, not the English recording`) : bad(`${file}: Spanish played ${JSON.stringify(es).slice(0, 200)}`);

    offsite.length ? bad(`${file}: requests to other sites: ${offsite.join(', ')}`) : ok(`${file}: no request leaves the app's own site`);
    errors.length ? bad(`${file}: page errors: ${errors.join(' | ')}`) : ok(`${file}: no page errors`);
  } catch (e) {
    bad(`${file}: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
}
await browser.close();
server.close();
console.log(fail ? `\n  ${fail} check(s) failed` : '\n  all checks passed');
process.exit(fail ? 1 : 0);
