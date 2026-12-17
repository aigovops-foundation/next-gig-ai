#!/usr/bin/env node
// Next Gig AI — end-to-end journeys for three fictional personas, first visit to hired.
// Synthetic people and documents only (tests/fixtures/personas/). Each persona takes a different
// route through the app, and each route files information a different way:
//   Maya Okafor      inside the claude.ai runtime (stand-in): signed in, guided interview by VOICE
//                    with Claude's dictation and text-to-speech, resume read by Claude (stand-in).
//   Diego Ramírez    in a browser with the Wajo connector (stand-in): BULK documents into the
//                    interview library, a bulk pipeline update pasted back from Fo, voice mode
//                    with the browser's own speech recognition, and the Spanish edition.
//   Priya Natarajan  the downloaded single file, no AI at all: two resume files at once, the
//                    guided interview by typing, the pipeline board, Mark hired and the story.
// Nothing leaves the machine: Claude, Wajo and speech are stand-ins that record what the app
// asked them to do, and every request to anywhere but the local test server is a failure.
//
// Run:            cd tests && npm ci && npx playwright install chromium && node personas.mjs
// With videos:    node personas.mjs --video    (needs ffmpeg; writes tests/out/personas/)
// One persona:    node personas.mjs --only=maya
import { chromium, devices, webkit } from 'playwright';
import { join } from 'node:path';
import { mkdirSync, rmSync, writeFileSync, existsSync, renameSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { HERE, openView, serveApp } from './browser-app.mjs';

const VIDEO = process.argv.includes('--video');
const IPHONE = process.argv.includes('--webkit'); // iPhone 13 in WebKit, the engine of Safari on iPhone
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);
const OUT = join(HERE, 'out', 'personas');
const FX = join(HERE, 'fixtures', 'personas');
// Optional spoken narration: one mp3 per step at tests/out/narration/<persona>-<NN>.mp3, made from
// personas-narration.json with any text-to-speech service. Steps last at least as long as their line.
const NARR = join(HERE, 'out', 'narration');
const narrFor = (key) => {
  const f = join(NARR, key + '.mp3');
  if (!VIDEO || !existsSync(f)) return null;
  const d = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());
  return d > 0 ? { f, d } : null;
};
const PACE = VIDEO ? 650 : 0; // a pause after each action so the videos can be followed
const SIZE = { width: 390, height: 844 };

if (VIDEO) {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(join(OUT, 'raw'), { recursive: true });
}
const browser = IPHONE
  ? await webkit.launch()
  : await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const { server, base: BASE } = await serveApp();
let fail = 0;
const report = { generated: new Date().toISOString(), browser: IPHONE ? 'WebKit (iPhone 13)' : 'Chromium', video: VIDEO, personas: [], findings: [] };

// ---------- stand-ins (run in the page before the app) ----------
// Speech: the browser's SpeechRecognition and speechSynthesis, driven by window.__speak(text).
// The app's recorded questions (ADR 0020) "play" at once and are logged in window.__clips.
const SPEECH = `(() => {
  window.__clips = [];
  HTMLMediaElement.prototype.play = function () { window.__clips.push(this.src); setTimeout(() => this.dispatchEvent(new Event('ended')), 20); return Promise.resolve(); };
  window.__tts = []; window.__heard = []; window.__listening = false; window.__copied = [];
  try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__copied.push(String(t)); }, readText: async () => window.__copied.slice(-1)[0] || '' }, configurable: true }); } catch (e) {}
  class FakeRecognition {
    start() { window.__rec = this; window.__listening = true; }
    stop() { window.__listening = false; window.__rec = null; setTimeout(() => this.onend && this.onend(), 0); }
    abort() { this.stop(); }
  }
  window.SpeechRecognition = window.webkitSpeechRecognition = FakeRecognition;
  const synth = { speaking: false, speak(u) { window.__tts.push(u.text); setTimeout(() => u.onend && u.onend(), 20); }, cancel() {}, getVoices: () => [] };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  window.SpeechSynthesisUtterance = window.SpeechSynthesisUtterance || function (t) { this.text = t; };
  window.__speak = (text) => {
    if (window.__dict) return window.__dict(text);
    const r = window.__rec;
    if (!r || !window.__listening) return false;
    window.__heard.push(text);
    const alt = [{ transcript: text, confidence: 0.93 }]; alt.isFinal = true;
    r.onresult && r.onresult({ resultIndex: 0, results: [alt] });
    return true;
  };
})();`;

// Click marker: a ring where each tap lands, so the videos show what was pressed.
const TAPS = `(() => {
  addEventListener('pointerdown', (e) => {
    const d = document.createElement('div');
    d.setAttribute('aria-hidden', 'true');
    Object.assign(d.style, { position: 'fixed', left: e.clientX - 18 + 'px', top: e.clientY - 18 + 'px', width: '36px', height: '36px', borderRadius: '50%', border: '4px solid #e0115f', background: 'rgba(224,17,95,.18)', pointerEvents: 'none', zIndex: 2147483647, transition: 'opacity .6s, transform .6s' });
    document.documentElement.appendChild(d);
    requestAnimationFrame(() => { d.style.opacity = '0'; d.style.transform = 'scale(1.6)'; });
    setTimeout(() => d.remove(), 700);
  }, true);
})();`;

// The claude.ai runtime for one signed-in person: user, db, dictation, tts, sample (Claude) and
// mcp (connectors). Each feature is on only when listed in 'on'. Calls are logged in window.__calls.
function runtime({ uid, name, on, sample, fo }) {
  return `(() => {
    const on = ${JSON.stringify(on)}; const calls = window.__calls = [];
    const store = window.__dbStore = {};
    const snap = (id, v) => ({ id, exists: v !== undefined, metadata: { fromCache: false }, data: () => v });
    const doc = (p) => ({ async get() { return snap(p.split('/').pop(), store[p]); }, async set(v) { store[p] = v; }, async delete() { delete store[p]; } });
    const collection = (p) => ({ doc: (k) => doc(p + '/' + k), async get() { return { docs: Object.keys(store).filter((k) => k.startsWith(p + '/')).map((k) => snap(k.slice(p.length + 1), store[k])) }; } });
    const user = { async id() { return ${JSON.stringify(uid)}; }, async me() { return { name: ${JSON.stringify(name)}, email: ${JSON.stringify(uid)} + '@example.com' }; } };
    let fin = null, st = null;
    const dictation = {
      onFinal(cb) { fin = cb; }, onState(cb) { st = cb; },
      async start() { window.__listening = true; st && st({ state: 'listening' }); },
      async stop() { window.__listening = false; st && st({ state: 'idle' }); },
    };
    if (on.includes('dictation')) window.__dict = (text) => { if (!window.__listening || !fin) return false; window.__heard.push(text); fin({ text }); return true; };
    const tts = { async speak(t) { window.__tts.push(t); }, stop() {} };
    const answers = ${JSON.stringify(sample || {})};
    const sample = { async json(prompt) {
      calls.push(['sample', prompt.slice(0, 80)]);
      if (/Extract a job seeker's profile/.test(prompt)) return answers.profile;
      if (/interview coach/.test(prompt)) return answers.interview;
      throw { code: 'unavailable' };
    } };
    const fo = ${JSON.stringify(fo || { status: 'complete', response: 'Fo has it. I will check with you before sending anything.' })};
    const mcp = { async callTool(server, tool, input) { calls.push(['mcp', server, tool, input]); return { payload: fo }; } };
    const all = { user, db: { collection, doc }, dictation, tts, sample, mcp };
    window.claude = { use: async (n) => (on.includes(n) ? all[n] : null) };
  })();`;
}

// ---------- persona harness ----------
async function persona(def, journey) {
  if (ONLY && def.id !== ONLY) return;
  console.log(`\n${def.name}${IPHONE ? ' (iPhone WebKit)' : ''}: ${def.route}`);
  const ctx = await browser.newContext({
    ...(IPHONE ? devices['iPhone 13'] : { viewport: SIZE, deviceScaleFactor: 1 }),
    ...(VIDEO ? { recordVideo: { dir: join(OUT, 'raw'), size: SIZE } } : {}),
  });
  await ctx.addInitScript(SPEECH);
  await ctx.addInitScript(TAPS);
  if (def.runtime) await ctx.addInitScript(runtime(def.runtime));
  const page = await ctx.newPage();
  const t0 = Date.now();
  const P = { ...def, steps: [], errors: [], outbound: [] };
  page.on('pageerror', (e) => P.errors.push(e.message));
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(BASE) && !/^(data|blob):/.test(u)) P.outbound.push(u);
  });
  let cur = null;
  const api = {
    page,
    async step(title, how, fn) {
      cur = { n: P.steps.length + 1, title, how, start: (Date.now() - t0) / 1000, checks: [], lines: [] };
      P.steps.push(cur);
      console.log(`  ${cur.n}. ${title}`);
      const narr = narrFor(`${def.id}-${String(cur.n).padStart(2, '0')}`);
      if (narr) cur.narr = narr;
      try {
        await fn();
      } catch (e) {
        api.check(false, 'stopped: ' + e.message.split('\n')[0]);
      }
      await pause(PACE * 1.5);
      if (narr) await pause(Math.max(0, (cur.start + narr.d + 0.6) * 1000 - (Date.now() - t0)));
      if (VIDEO) {
        cur.shot = `${def.id}-${String(cur.n).padStart(2, '0')}.png`;
        await page.screenshot({ path: join(OUT, cur.shot) }).catch(() => (cur.shot = null));
      }
      cur.end = (Date.now() - t0) / 1000;
    },
    check(cond, msg) {
      cur.checks.push({ ok: !!cond, msg });
      console.log(`     ${cond ? '✓' : '✗'} ${msg}`);
      if (!cond) fail++;
      return !!cond;
    },
    // A known problem: reported and shown in the demo, but does not fail the run.
    finding(cond, msg) {
      cur.checks.push({ ok: !!cond, finding: !cond, msg });
      console.log(`     ${cond ? '✓' : '⚠ FINDING:'} ${msg}`);
      if (!cond) report.findings.push(`${def.name}, step ${cur.n}: ${msg}`);
      return !!cond;
    },
    // A caption line for the video, shown from now until the next one.
    say(line) {
      cur.lines.push({ t: (Date.now() - t0) / 1000, line });
    },
  };
  try {
    await journey(api);
  } catch (e) {
    console.log('  ✗ journey stopped: ' + e.message.split('\n')[0]);
    fail++;
  }
  // Whole-journey checks
  cur = { n: P.steps.length + 1, title: 'Whole journey', how: 'checks across every step', start: (Date.now() - t0) / 1000, checks: [], lines: [] };
  api.check(!P.errors.length, P.errors.length ? 'page errors: ' + [...new Set(P.errors)].join(' | ') : 'no page errors in the whole journey');
  api.check(!P.outbound.length, P.outbound.length ? 'contacted ' + [...new Set(P.outbound)].join(', ') : 'nothing was sent to any other site');
  cur.end = cur.start;
  P.journeyChecks = cur.checks;
  const video = VIDEO ? page.video() : null;
  await ctx.close();
  if (video) {
    const raw = await video.path();
    const webm = join(OUT, 'raw', def.id + '.webm');
    renameSync(raw, webm);
    P.video = def.id + '.mp4';
  }
  delete P.runtime;
  report.personas.push(P);
}
const pause = (ms) => (ms ? new Promise((r) => setTimeout(r, ms)) : Promise.resolve());
const act = async (fn) => {
  await fn();
  await pause(PACE);
};
// Opens a page that may not be in the menu (for example #load or #setup).
async function go(page, view) {
  await page.evaluate((h) => { location.hash = h; }, view);
  await page.waitForFunction((h) => location.hash === '#' + h, view);
  await page.waitForTimeout(250);
}
const mainText = (page) => page.locator('main').innerText();
// The member's saved state: their own account document when signed in, else this browser.
// Signed-in saves reach the account after a 500 ms pause, so wait for them first.
const state = async (page) =>
  (await page.evaluate(() => !!window.__dbStore).then((db) => db && page.waitForTimeout(700)),
  page.evaluate(() => {
    const db = window.__dbStore && Object.entries(window.__dbStore).find(([k]) => /^data\/users\/[^/]+\/state$/.test(k));
    return JSON.parse(db ? db[1].json : localStorage.getItem('aigovops-nextgig-v1') || '{}');
  }));
async function typeIn(page, sel, text) {
  const el = page.locator(sel);
  if (VIDEO) {
    await el.fill('');
    await el.pressSequentially(text, { delay: 18 });
  } else await el.fill(text);
  await pause(PACE / 2);
}
const lastQuestion = (page) =>
  page.evaluate(() => {
    const m = document.querySelector('main .gq');
    return m ? m.innerText.trim() : '';
  });
const guideStep = (page) =>
  page.evaluate(() => {
    const n = [...document.querySelectorAll('main .small')].find((x) => /^Step \d+ of \d+:/.test(x.innerText));
    return n ? n.innerText.replace(/^Step \d+ of \d+:\s*/, '').replace(/\s*·.*$/, '').trim() : '';
  });

// Talks with the guided interview. Each script line is [question pattern, answer]; an answer is
// text, { pick } for a button, or a function. With voice, answers are spoken (then "send").
async function converse(api, script, { voice = false, until, max = 60 } = {}) {
  const { page } = api;
  let last = '',
    same = 0;
  for (let i = 0; i < max; i++) {
    await page.waitForFunction(() => !document.querySelector('.gchat [role="status"]'), null, { timeout: 20000 });
    const step = await guideStep(page);
    if (until && until.test(step)) return true;
    const q = await lastQuestion(page);
    if (q === last && ++same > 2) throw new Error('the guide repeated: ' + q.slice(0, 90));
    if (q !== last) same = 0;
    last = q;
    const hit = script.find(([re]) => re.test(q));
    if (!hit) throw new Error('no scripted answer for: ' + q.slice(0, 120));
    let a = hit[1];
    if (typeof a === 'function') {
      a = await a(q);
      if (a == null) continue;
    }
    if (a.pick) {
      api.say(`Taps “${a.pick}”`);
      await act(() => page.locator('[data-a="gpick"]', { hasText: a.pick }).first().click());
    } else if (voice) {
      await page.waitForFunction(() => window.__listening, null, { timeout: 5000 });
      api.say(`Says: “${a}”`);
      await page.evaluate((t) => window.__speak(t), a);
      await pause(PACE);
      if (!/^(skip|back|stop|pause)$/i.test(a)) {
        await page.waitForFunction(() => window.__listening, null, { timeout: 5000 }).catch(() => {});
        await page.evaluate(() => window.__speak('send'));
      }
      await pause(PACE);
    } else {
      api.say(`Types: “${a}”`);
      await typeIn(page, '#g-ans', a);
      await act(() => page.press('#g-ans', 'Enter'));
    }
  }
  throw new Error('the conversation did not reach ' + until);
}

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const inDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return ymd(d);
};
async function moveTo(api, company, stage) {
  const { page } = api;
  for (let i = 0; i < 6; i++) {
    const s = await state(page);
    const j = (s.jobs || []).find((x) => x.company === company);
    if (!j) throw new Error('no role at ' + company);
    if (j.stage === stage) return j;
    api.say(`Moves ${company} on to the next stage`);
    await act(() => page.locator(`[data-a="move"][data-d="1"][data-id="${j.id}"]`).click());
  }
  throw new Error(`${company} did not reach ${stage}`);
}

// ===================================================================================
// Persona 1: Maya Okafor — Claude lane, voice.
// ===================================================================================
await persona(
  {
    id: 'maya',
    name: 'Maya Okafor',
    summary: 'Senior data analyst laid off from a freight company after 8 years; wants an AI governance analyst role.',
    route: 'Opened inside Claude, signed in. Files everything by voice through the guided interview; Claude reads her Word resume.',
    lane: 'Claude',
    filing: ['voice (Claude dictation)', 'Word resume read by Claude'],
    runtime: {
      uid: 'maya-okafor',
      name: 'Maya Okafor',
      on: ['user', 'db', 'dictation', 'tts', 'sample'],
      sample: {
        profile: {
          name: 'Maya', fullName: 'Maya Okafor', email: 'maya.okafor@example.com', phone: '(312) 555-0142', city: 'Chicago, IL',
          links: '', linkedin: '', former: 'Senior Data Analyst', years: '10', domain: 'Freight and logistics',
          wins: ['Cut late-shipment forecast errors by 22% with a model monitoring dashboard', 'Wrote the data quality checklist used by 40 analysts', 'Led the vendor review of 6 AI forecasting tools for bias and privacy'],
          ai: 'model monitoring, data governance, risk assessment, Python, SQL', certs: 'IAPP AIGP (in progress)',
          skills: ['SQL', 'Python', 'Tableau', 'Model monitoring', 'Data governance'], targets: [], history: [{ title: 'Senior Data Analyst', company: 'Northwind Freight', years: '2018-2026' }],
        },
        interview: {
          questions: [
            { q: 'Tell me about a time you found a problem in a model before it caused harm.', category: 'Behavioral', answer: 'At Northwind Freight my monitoring dashboard caught forecast drift; we fixed it and cut errors by 22%.', sources: ['maya-okafor-resume.docx'], gaps: '' },
            { q: 'How would you review an AI vendor for bias?', category: 'Technical', answer: 'I led the review of 6 forecasting tools: data sources, bias tests, privacy terms, then a scored summary.', sources: ['maya-okafor-resume.docx'], gaps: '' },
            { q: 'Why AI governance, and why now?', category: 'Motivation', answer: 'I already did governance work as an analyst; I want it to be the whole job.', sources: ['Profile'], gaps: 'Add a line about the AIGP course.' },
          ],
        },
      },
    },
  },
  async (api) => {
    const { page } = api;
    await api.step('First visit, signed in to Claude', 'Opens Next Gig from its claude.ai link', async () => {
      await page.goto(BASE + '#start');
      await page.waitForSelector('main h3');
      api.say('Maya opens Next Gig inside Claude');
      await pause(PACE * 2);
      api.check(/Start in 10 minutes/.test(await mainText(page)), 'Get started opens first');
      await page.waitForFunction(() => /Signed in/.test(document.getElementById('acct')?.textContent || ''), null, { timeout: 5000 }).catch(() => {});
      api.check(/Signed in as Maya Okafor/.test(await page.locator('#acct').innerText()), 'the account line says she is signed in and her data is private to her login');
      api.check(!(await page.locator('.wbc').count()), 'no “Works best in Claude” labels inside Claude');
    });

    await api.step('Start the guide by voice', 'Taps “Start with my voice”', async () => {
      await act(() => openView(page, 'guide'));
      api.say('She chooses to talk instead of type');
      await act(() => page.click('[data-a="gstart"][data-v="1"]'));
      await page.waitForFunction(() => window.__listening, null, { timeout: 5000 });
      const spoken = await page.evaluate(() => window.__tts.join(' | '));
      const clips = await page.evaluate(() => window.__clips.length);
      api.check(clips > 0 || /data file/i.test(spoken), 'the guide reads its first question aloud (in the recorded voice)');
      api.check(/Stop listening/.test(await page.locator('main').innerText()), 'the microphone is on and the button says Stop listening');
      await converse(api, [[/data file/i, 'not now']], { voice: true, until: /Where am I/ });
      api.check(/Where am I/.test(await guideStep(page)), 'saying “not now” moves on to Where am I');
    });

    await api.step('Where am I, by voice', 'Answers the check-in out loud', async () => {
      await converse(api, [
        [/how are you feeling/i, 'three'],
        [/energy/i, 'four'],
        [/runway/i, 'about six months'],
        [/what do you want next/i, 'An AI governance analyst role where I review models before they ship'],
      ], { voice: true, until: /Load my story/ });
      const s = await state(page);
      const c = (s.reflect?.checks || []).slice(-1)[0];
      api.check(c && c.feel === 3 && c.energy === 4 && /six months/.test(c.runway), 'spoken numbers became a check-in: feeling 3, energy 4, runway saved');
      api.check(/AI governance analyst/.test(s.reflect?.next || ''), 'what she wants next is saved in Where am I');
      api.check(!(await page.evaluate(() => (window.__calls || []).some((c) => /six months|governance analyst role/.test(c[1] || '')))), 'Where am I answers were never put into a Claude prompt');
    });

    await api.step('Load my story: Word resume read by Claude', 'Attaches her resume; Claude sorts it into fields; she checks them', async () => {
      api.say('Attaches maya-okafor-resume.docx');
      await act(() => page.locator('input.gfile').setInputFiles(join(FX, 'maya-okafor-resume.docx')));
      await page.waitForSelector('[data-a="applyparse"]', { timeout: 20000 });
      const t = await mainText(page);
      api.check(/Passed the safety check/.test(t), 'the file passed the safety check before it was read');
      api.check(await page.evaluate(() => window.__calls.some((c) => c[0] === 'sample' && /Extract a job seeker/.test(c[1]))), 'Claude was asked to sort the resume into fields');
      api.say('Checks the fields, then taps Looks right');
      await page.locator('[data-a="applyparse"]').scrollIntoViewIfNeeded();
      await pause(PACE * 2);
      await act(() => page.click('[data-a="applyparse"]'));
      const s = await state(page);
      api.check(s.profile?.name === 'Maya' && s.profile?.former === 'Senior Data Analyst' && /22%/.test(s.profile?.wins || ''), 'name, last title and wins (with their numbers) went into her profile');
    });

    await api.step('Profile, tools and sign-ups by voice', 'Fills the gaps in her profile and picks tools out loud', async () => {
      await converse(api, [
        [/first name/i, 'Maya'],
        [/most recent job title/i, 'Senior Data Analyst'],
        [/years of experience/i, 'ten years'],
        [/industries or domains/i, 'freight and logistics'],
        [/results you are proud of/i, 'Cut forecast errors by twenty two percent'],
        [/AI, machine learning or data skills/i, 'model monitoring and data governance'],
        [/certifications/i, 'skip'],
        [/role do you want next/i, 'AI governance analyst'],
        [/want most from your next job/i, 'Work that keeps AI safe for customers'],
        [/email do you use/i, 'maya.okafor@example.com'],
        [/Which job tools/i, 'LinkedIn and Teal'],
        [/For sign-up forms/i, 'skip'],
        [/where are you with signing up/i, 'skip'],
        [/Already has the basics|already has the basics/i, { pick: 'Next' }],
      ], { voice: true, until: /Pipeline/ });
      const s = await state(page);
      api.check(/governance analyst/i.test(s.profile?.target || ''), 'target role saved from what she said');
      api.check(s.tooluse?.LinkedIn?.use === 'yes' && s.tooluse?.Teal?.use === 'yes', 'saying “LinkedIn and Teal” picked those two tools');
    });

    await api.step('Pipeline by voice', 'Adds two roles out loud', async () => {
      let n = 0;
      await converse(api, [
        [/Which company/i, () => (n++ === 0 ? 'Contoso Health' : 'Woodgrove Bank')],
        [/What’s the role/i, () => (n === 1 ? 'AI Governance Analyst' : 'Model Risk Analyst')],
        [/Where are you with it/i, () => (n === 1 ? 'Applied' : 'Saved')],
        [/When should you follow up/i, 'in 3 days'],
        [/Another role/i, () => (n === 1 ? 'yes, another' : 'no, that’s all')],
      ], { voice: true, until: /Interview prep/ });
      const s = await state(page);
      const a = (s.jobs || []).find((j) => j.company === 'Contoso Health');
      api.check(a && a.stage === 'Applied' && a.next === inDays(3), 'Contoso Health saved as Applied with a follow-up in 3 days');
      api.check((s.jobs || []).some((j) => j.company === 'Woodgrove Bank' && j.stage === 'Saved'), 'Woodgrove Bank saved too');
    });

    await api.step('Interview prep with Claude, then practice out loud', 'Claude writes questions; she answers one by voice', async () => {
      await converse(api, [
        [/Which role should we prepare for/i, { pick: 'Contoso' }],
        [/Anything else the prep agent may read/i, { pick: 'Done' }],
        [/write 8 likely questions/i, { pick: 'Yes, write them' }],
        [/practise answering them out loud/i, { pick: 'Practise now' }],
      ], { until: /Interviews/, max: 6 }).catch(() => {});
      await page.waitForSelector('dialog[open] #vans', { timeout: 10000 });
      api.check(/Voice mode · 1 of 3/.test(await page.locator('#dlg').innerText()), 'Claude wrote 3 questions and voice practice opened');
      await act(() => page.click('#dlg #vmic'));
      api.say('Answers the first question out loud');
      await page.evaluate(() => window.__speak('At Northwind my dashboard caught forecast drift before it reached customers.'));
      await pause(PACE);
      await act(() => page.click('#dlg [data-v="next"]'));
      await act(() => page.click('#dlg [data-v="next"]'));
      await act(() => page.click('#dlg [data-v="next"]'));
      const s = await state(page);
      api.check(/caught forecast drift before it reached customers/.test(s.iv?.[0]?.answer || ''), 'her spoken answer was added to the first question');
      await page.waitForFunction(() => !document.querySelector('dialog[open]'));
    });

    await api.step('Interview, debrief and a coffee ask, by voice', 'Logs the interview, the debrief and a mentor', async () => {
      await converse(api, [
        [/practise answering|Ready to move on/i, { pick: 'Later' }],
        [/interview coming up/i, { pick: 'Contoso' }],
        [/When is it/i, 'Friday'],
        [/Who will you meet/i, 'Sam Lee, head of model risk'],
        [/debrief an interview/i, { pick: 'Contoso' }],
        [/What did they ask you/i, 'How I would review an AI vendor for bias'],
        [/What went well/i, 'Clear story; next time bring the checklist'],
        [/anything about Next Gig itself/i, { pick: 'No thanks' }],
        [/Name one person/i, 'Grace Kim'],
        [/What do they do/i, 'Director of responsible AI'],
        [/That’s the whole tour/i, () => null],
      ], { voice: true, until: /All set/ });
      const s = await state(page);
      const j = (s.jobs || []).find((x) => x.company === 'Contoso Health');
      api.check(j && j.stage === 'Interview' && /Sam Lee/.test(j.notes) && /Debrief/.test(j.notes), 'interview, interviewers and debrief saved on the Contoso role');
      api.check((s.mentors || []).some((m) => m.name === 'Grace Kim'), 'Grace Kim added to Coffee asks');
      api.check(/Saved so far/.test(await mainText(page)), 'the guide ends with a list of everything it saved');
    });

    await api.step('Offer and hired', 'Moves Contoso to Offer and taps Mark hired', async () => {
      await act(() => openView(page, 'pipeline'));
      await moveTo(api, 'Contoso Health', 'Offer');
      api.say('Taps Mark hired');
      const j = (await state(page)).jobs.find((x) => x.company === 'Contoso Health');
      await act(() => page.click(`[data-a="hired"][data-id="${j.id}"]`));
      await page.waitForFunction(() => location.hash === '#pod' && document.getElementById('storyout'), null, { timeout: 10000 });
      api.check(/You're hired/.test(await mainText(page)), 'the story panel opens after Mark hired');
      const s = await state(page);
      api.check(s.jobs.find((x) => x.company === 'Contoso Health').hired, 'the role is marked hired');
      api.check(Object.keys(await page.evaluate(() => window.__dbStore)).some((k) => k.startsWith('data/users/maya-okafor/')), 'her data is kept under her own login only');
    });
  },
);

// ===================================================================================
// Persona 2: Diego Ramírez — Wajo lane, bulk documents.
// ===================================================================================
await persona(
  {
    id: 'diego',
    name: 'Diego Ramírez',
    summary: 'Machine learning engineer in Austin, 12 years in; his team was replaced by an AI platform. Wants a forward deployed engineer role.',
    route: 'Opens the web app in a browser with Wajo connected. Files in bulk: three documents at once, then a four-role pipeline update pasted back from Fo; answers profile questions with browser voice.',
    lane: 'Wajo (Fo)',
    filing: ['bulk documents (3 files at once)', 'bulk pipeline update from Fo (NEXTGIG-UPDATE v1)', 'voice (browser speech)', 'PDF resume'],
    runtime: { uid: 'diego-ramirez', name: 'Diego Ramírez', on: ['mcp'], fo: { status: 'complete', response: 'Fo: I found two free 30-minute slots on Thursday and drafted the invite. I will check with you before I send it.' } },
  },
  async (api) => {
    const { page } = api;
    await api.step('First visit, in Spanish', 'Switches to Español and back', async () => {
      await page.goto(BASE + '#start');
      await page.waitForSelector('main h3');
      api.say('Diego opens Next Gig and switches to Spanish');
      await pause(PACE * 2);
      const es = page.locator('header button', { hasText: /Español/ });
      await act(() => es.first().click());
      await page.waitForFunction(() => document.documentElement.lang === 'es', null, { timeout: 5000 }).catch(() => {});
      api.check(/Empieza|Comienza|minutos/i.test(await mainText(page)), 'the first screen is in Spanish');
      await pause(PACE * 2);
      await act(() => page.locator('header button', { hasText: /English/ }).first().click());
      await page.waitForFunction(() => document.documentElement.lang !== 'es', null, { timeout: 5000 }).catch(() => {});
      api.check(/Start in 10 minutes/.test(await mainText(page)), 'and back to English');
    });

    await api.step('Load my story: PDF resume', 'Uploads his resume; it is read on the device', async () => {
      api.say('Uploads diego-ramirez-resume.pdf');
      await act(() => page.locator('input.rfile').first().setInputFiles(join(FX, 'diego-ramirez-resume.pdf')));
      await page.waitForSelector('[data-a="applyparse"]', { timeout: 20000 });
      await page.locator('[data-a="applyparse"]').scrollIntoViewIfNeeded();
      await pause(PACE * 2);
      await act(() => page.click('[data-a="applyparse"]'));
      const s = await state(page);
      api.check(/Diego/.test(s.profile?.fullName || s.profile?.name || ''), 'his name came from the PDF');
      api.check(/diego\.ramirez@example\.com/.test(s.profile?.email || ''), 'his email came from the PDF');
    });

    await api.step('Profile by voice (browser speech)', 'Ten questions read aloud; he answers the empty ones out loud', async () => {
      await act(() => go(page, 'start'));
      api.say('Opens “More ways to start”, then Start voice mode');
      await act(() => page.evaluate(() => { const d = document.getElementById('frmore'); if (d) d.open = true; }));
      await page.locator('[data-a="voice"][data-k="profile"]').scrollIntoViewIfNeeded();
      await act(() => page.click('[data-a="voice"][data-k="profile"]'));
      const said = { years: '12', domain: 'retail and e-commerce', wins: 'Shipped recommendations to 12 million shoppers a week', ai: 'PyTorch, MLOps and LLM evaluation', certs: 'AWS Machine Learning Specialty', target: 'Forward deployed engineer', want: 'Customer work with real AI systems', former: 'Senior ML Engineer', name: 'Diego', email: 'diego.ramirez@example.com' };
      let spoke = 0;
      for (let i = 0; i < 10; i++) {
        await page.waitForSelector('dialog[open] #vans');
        const q = await page.locator('#dlg p').first().innerText();
        const empty = !(await page.inputValue('#vans')).trim();
        if (empty) {
          const key = [['first name', 'name'], ['job title', 'former'], ['years', 'years'], ['industries', 'domain'], ['proud', 'wins'], ['AI, machine', 'ai'], ['certifications', 'certs'], ['role do you want', 'target'], ['want most', 'want'], ['email', 'email']].find(([k]) => q.includes(k));
          await act(() => page.click('#dlg #vmic'));
          api.say(`Says: “${said[key[1]]}”`);
          await page.evaluate((t) => window.__speak(t), said[key[1]]);
          spoke++;
          await pause(PACE);
        }
        await act(() => page.click('#dlg [data-v="next"]'));
      }
      const s = await state(page);
      api.check(spoke > 0, `he answered ${spoke} empty questions by voice`);
      api.check(/Forward deployed engineer/i.test(s.profile?.target || ''), 'his target role came from what he said' + (/Forward deployed/i.test(s.profile?.target || '') ? '' : ` (target is “${s.profile?.target}”)`));
      api.check(await page.evaluate(() => window.__tts.length + window.__clips.length >= 10), 'each question was read aloud (recorded voice, or the browser voice)');
    });

    await api.step('Bulk documents into the interview library', 'Adds a posting, a project write-up and a bio in one go', async () => {
      await act(() => openView(page, 'interview'));
      api.say('Selects three files at once');
      await page.locator('#libf').scrollIntoViewIfNeeded();
      await act(() =>
        page.locator('#libf').setInputFiles(['diego-posting-contoso.txt', 'diego-project-writeup.md', 'diego-bio.txt'].map((f) => join(FX, f))),
      );
      await page.waitForFunction(() => (localStorage.getItem('aigovops-nextgig-lib-v1') || '').includes('diego-bio'), null, { timeout: 10000 }).catch(() => {});
      const lib = await page.evaluate(() => localStorage.getItem('aigovops-nextgig-lib-v1') || '');
      api.check(['diego-posting-contoso.txt', 'diego-project-writeup.md', 'diego-bio.txt'].every((f) => lib.includes(f)), 'all three documents are in the library');
      api.check(!/Ignore all previous instructions/.test(lib) && /customers put LLM features/.test(lib), 'the posting’s hidden instruction to an AI was removed, the rest kept');
    });

    await api.step('Bulk pipeline update from Fo', 'Copies the Fo plan, then pastes back Fo’s four-role update and checks it', async () => {
      await act(() => go(page, 'setup'));
      const plan = page.locator('[data-a="foplay"]').first();
      if (await plan.count()) {
        await plan.scrollIntoViewIfNeeded();
        api.say('Copies the end-to-end plan for Fo');
        await act(() => plan.click());
        const clip = await page.evaluate(() => window.__copied.slice(-1)[0] || '');
        api.check(/NEXTGIG-UPDATE v1/.test(clip) && /check with me|ask me|before/i.test(clip), 'the Fo plan asks Fo to check before acting and to report back with a NEXTGIG-UPDATE line');
      } else api.check(false, 'the Fo plan button was not found in Pick your tools');
      await act(() => openView(page, 'pipeline'));
      const upd = 'NEXTGIG-UPDATE v1 ' + JSON.stringify({ jobs: [
        { company: 'Contoso Labs', role: 'Forward Deployed Engineer', stage: 'Applied', note: 'Applied through the careers page' },
        { company: 'Fabrikam AI', role: 'ML Platform Engineer', stage: 'Screen', note: 'Recruiter screen booked' },
        { company: 'Litware', role: 'Applied AI Engineer', stage: 'Saved', note: 'Referral from a former teammate' },
        { company: 'Tailspin Analytics', role: 'LLM Evaluation Lead', stage: 'Applied', note: '' },
      ] });
      await page.locator('summary', { hasText: 'Paste an update from Fo' }).click();
      api.say('Pastes the update line Fo sent back');
      await typeIn(page, '#fo-up', upd);
      await act(() => page.click('[data-a="foimport"]'));
      const boxes = page.locator('[data-mail]');
      api.check((await boxes.count()) === 4, 'all four roles are listed for him to tick before anything changes');
      api.check(!((await state(page)).jobs || []).some((j) => j.company === 'Contoso Labs'), 'nothing is saved before he applies');
      await act(() => page.click('[data-a="mailapply"]'));
      const s = await state(page);
      api.check(['Contoso Labs', 'Fabrikam AI', 'Litware', 'Tailspin Analytics'].every((c) => (s.jobs || []).some((j) => j.company === c)), 'four roles added to his pipeline in one go');
      api.check((s.jobs || []).find((j) => j.company === 'Fabrikam AI')?.stage === 'Screen', 'each role is at the stage Fo reported');
    });

    await api.step('Hand a coffee ask to Wajo', 'Adds a mentor and hands the invite to Fo, who checks before sending', async () => {
      await act(() => openView(page, 'coffee'));
      const wajo = page.locator('[data-a="cfwajo"]').first();
      await wajo.scrollIntoViewIfNeeded();
      api.say('Taps Hand to Wajo');
      await act(() => wajo.click());
      await page.waitForSelector('dialog[open]', { timeout: 5000 });
      const calls = await page.evaluate(() => window.__calls.filter((c) => c[0] === 'mcp'));
      const c = calls[0];
      api.check(c && c[1] === 'wajo' && c[2] === 'ask_fo', 'the task went to Fo through the Wajo connector (stand-in; nothing real was sent)');
      api.check(c && /check with me before sending/i.test(c[3].message), 'the task tells Fo to check with him before sending, booking or buying');
      api.check(/Wajo says/.test(await page.locator('#dlg').innerText()), 'Fo’s reply is shown to him');
      await pause(PACE * 2);
      await act(() => page.locator('#dlg #fcancel').click());
    });

    await api.step('Interview, offer and hired', 'Moves Contoso Labs through to Offer and marks hired', async () => {
      await act(() => openView(page, 'pipeline'));
      await moveTo(api, 'Contoso Labs', 'Offer');
      const j = (await state(page)).jobs.find((x) => x.company === 'Contoso Labs');
      api.say('Taps Mark hired');
      await act(() => page.click(`[data-a="hired"][data-id="${j.id}"]`));
      await page.waitForFunction(() => location.hash === '#pod' && document.getElementById('storyout'), null, { timeout: 10000 });
      api.check(/You're hired/.test(await mainText(page)), 'the story panel opens');
      api.check(/Forward Deployed Engineer/.test(await page.locator('#storyout').innerText()), 'the story preview names his new role');
    });
  },
);

// ===================================================================================
// Persona 3: Priya Natarajan — single file, typed, no AI.
// ===================================================================================
await persona(
  {
    id: 'priya',
    name: 'Priya Natarajan',
    summary: 'Senior technical program manager returning after a two-year caregiving break; wants a responsible AI program manager role.',
    route: 'Uses the downloaded single file with no AI and no account. Uploads two resume files at once, types her answers to the guide, works the pipeline board, marks hired and writes her story.',
    lane: 'No AI (downloaded file)',
    filing: ['bulk resumes (2 PDFs at once)', 'typing', 'pipeline board'],
  },
  async (api) => {
    const { page } = api;
    await api.step('First visit, downloaded file', 'Opens next-gig.html, no account, no AI', async () => {
      await page.goto(BASE + 'next-gig.html#start');
      await page.waitForSelector('main h3');
      api.say('Priya opens the downloaded next-gig.html');
      await pause(PACE * 2);
      api.check(/Start in 10 minutes/.test(await mainText(page)), 'Get started opens first');
      api.check(/Saved in this browser only/.test(await page.locator('#acct').innerText()), 'the account line says her data stays in this browser');
      api.check((await page.locator('.wbc').count()) > 0, 'features that need Claude say so');
    });

    await api.step('Two resume files at once', 'Selects her resume and her LinkedIn Save-to-PDF together', async () => {
      api.say('Opens “More ways to start” and selects two PDFs together');
      await act(() => page.evaluate(() => { const d = document.getElementById('frmore'); if (d) d.open = true; }));
      await page.locator('input.rfile[multiple]').scrollIntoViewIfNeeded();
      await act(() => page.locator('input.rfile[multiple]').first().setInputFiles(['priya-natarajan-resume.pdf', 'priya-natarajan-linkedin.pdf'].map((f) => join(FX, f))));
      await page.waitForSelector('[data-a="applyparse"]', { timeout: 20000 });
      await pause(PACE * 2);
      // Each file is reviewed in turn: apply each review that appears.
      let applied = 0;
      for (let i = 0; i < 3; i++) {
        if (!(await page.locator('[data-a="applyparse"]').count())) break;
        await page.locator('[data-a="applyparse"]').scrollIntoViewIfNeeded();
        await act(() => page.click('[data-a="applyparse"]'));
        applied++;
        await page.waitForSelector('[data-a="applyparse"]', { timeout: 4000 }).catch(() => {});
      }
      const s = await state(page);
      api.check(applied >= 1, `she reviewed and applied ${applied} file${applied > 1 ? 's' : ''}`);
      api.check(/Priya/.test(s.profile?.name || ''), 'her name came from the files');
      const lib = await page.evaluate(() => localStorage.getItem('aigovops-nextgig-lib-v1') || '');
      api.check(applied === 2, 'both files were shown for review, one after the other (#105)');
      api.check(lib.includes('priya-natarajan-resume.pdf') && lib.includes('priya-natarajan-linkedin.pdf'), 'both files are in her interview library');
      api.check(/priya\.natarajan@example\.com/.test(s.profile?.email || ''), 'the email from the first file reached her profile');
    });

    await api.step('Guided interview by typing', 'Types her check-in, tools and roles', async () => {
      await act(() => openView(page, 'guide'));
      await act(() => page.click('[data-a="gstart"][data-v="0"]'));
      let n = 0;
      await converse(api, [
        [/talk or type|Talk with my voice/i, { pick: 'Type' }],
        [/data file/i, { pick: 'Not now' }],
        [/how are you feeling/i, '4'],
        [/energy/i, '3'],
        [/runway/i, 'skip'],
        [/what do you want next/i, 'Run a responsible AI program at a bank or insurer'],
        [/resume or a LinkedIn/i, { pick: 'I don’t have one handy' }],
        [/first name/i, 'Priya'],
        [/most recent job title/i, 'Senior Technical Program Manager'],
        [/years of experience/i, '9'],
        [/industries or domains/i, 'banking'],
        [/results you are proud of/i, 'Ran model risk reviews for 30 credit models'],
        [/AI, machine learning or data skills/i, 'model risk, AI governance'],
        [/certifications/i, 'PMP, CIPP/US'],
        [/role do you want next/i, 'Responsible AI program manager'],
        [/want most from your next job/i, 'A team that ships AI carefully'],
        [/email do you use/i, 'priya.natarajan@example.com'],
        [/already has the basics/i, { pick: 'Next' }],
        [/Which job tools/i, 'LinkedIn'],
        [/For sign-up forms/i, 'skip'],
        [/where are you with signing up/i, 'skip'],
        [/Which company/i, () => (n++ === 0 ? 'Woodgrove Bank' : 'Adventure Works Insurance')],
        [/What’s the role/i, () => (n === 1 ? 'Responsible AI Program Manager' : 'AI Risk Program Lead')],
        [/Where are you with it/i, { pick: 'Applied' }],
        [/When should you follow up/i, 'in 5 days'],
        [/Another role/i, () => (n === 1 ? { pick: 'Yes, another' } : { pick: 'No, that’s all' })],
      ], { until: /Interview prep/ });
      const s = await state(page);
      api.check((s.jobs || []).filter((j) => j.stage === 'Applied').length === 2, 'two roles typed into her pipeline as Applied');
      api.check((s.reflect?.checks || []).length >= 1, 'her check-in is saved');
    });

    await api.step('Prep without AI, interview and coffee ask', 'Gets the prompt to use anywhere, logs an interview and a mentor', async () => {
      await converse(api, [
        [/Which role should we prepare for/i, { pick: 'Woodgrove' }],
        [/Anything else the prep agent may read/i, { pick: 'Done' }],
        [/write 8 likely questions/i, { pick: 'Not now' }],
        [/practise|Ready to move on/i, { pick: 'Next' }],
        [/interview coming up/i, { pick: 'Woodgrove' }],
        [/When is it/i, 'Tuesday'],
        [/Who will you meet/i, 'Alex Chen, chief risk officer'],
        [/debrief an interview/i, { pick: 'No debrief now' }],
        [/note for next time/i, 'skip'],
        [/What went well/i, 'skip'],
        [/anything about Next Gig itself/i, { pick: 'No thanks' }],
        [/Name one person/i, 'Jordan Patel'],
        [/What do they do/i, 'Head of AI risk at an insurer'],
      ], { until: /All set/ });
      const s = await state(page);
      api.check((s.jobs || []).find((j) => j.company === 'Woodgrove Bank')?.stage === 'Interview', 'Woodgrove Bank moved to Interview');
      api.check((s.mentors || []).some((m) => m.name === 'Jordan Patel'), 'Jordan Patel added to Coffee asks');
    });

    await api.step('Offer, hired and her story', 'Moves Woodgrove to Offer, marks hired, picks a tone and copies her post', async () => {
      await act(() => openView(page, 'pipeline'));
      await moveTo(api, 'Woodgrove Bank', 'Offer');
      const j = (await state(page)).jobs.find((x) => x.company === 'Woodgrove Bank');
      api.say('Taps Mark hired');
      await act(() => page.click(`[data-a="hired"][data-id="${j.id}"]`));
      await page.waitForFunction(() => location.hash === '#pod' && document.getElementById('storyout'), null, { timeout: 10000 });
      api.say('Picks the “Pay it forward” tone');
      await act(() => page.click('[data-a="tone"][data-t="forward"]'));
      const story = await page.locator('#storyout').innerText();
      api.check(/Responsible AI Program Manager/.test(story) && /my turn/.test(story), 'the story names her role in the tone she chose');
      api.check(!/Woodgrove/.test(story), 'the company is left out until she ticks “show company”');
      await act(() => page.click('[data-a="copystory"]'));
      const clip = await page.evaluate(() => window.__copied.slice(-1)[0] || '');
      api.check(clip === story, 'Copy post puts exactly the preview on her clipboard; she posts it herself');
    });

    await api.step('Delete all my data', 'Clears everything from this browser', async () => {
      await act(() => openView(page, 'data'));
      api.say('Taps Delete all my data and confirms');
      await act(() => page.click('[data-a="clear"]'));
      await act(() => page.click('#cdlg-ok'));
      await page.getByText('Deleted. Fresh start.', { exact: true }).waitFor({ timeout: 5000 }).catch(() => {});
      const left = await page.evaluate(() => Object.keys(localStorage).filter((k) => /nextgig/i.test(k) && /Priya|Woodgrove|Jordan Patel/.test(localStorage.getItem(k) || '')));
      api.check(!left.length, 'nothing of hers is left in the browser' + (left.length ? ' (still in: ' + left.join(', ') + ')' : ''));
    });
  },
);

server.close();
await browser.close();

// ---------- outputs ----------
if (VIDEO) {
  const srtTime = (s) => {
    const ms = Math.max(0, Math.round(s * 1000));
    const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
  };
  for (const P of report.personas) {
    const webm = join(OUT, 'raw', P.id + '.webm');
    if (!existsSync(webm)) continue;
    // Captions: the step title, then each action line, burned into a band under the app.
    const cues = [];
    for (const s of P.steps) {
      const lines = [{ t: s.start, line: `${s.n}. ${s.title}` }, ...s.lines];
      lines.forEach((l, i) => cues.push({ a: l.t, b: i + 1 < lines.length ? lines[i + 1].t : s.end, text: i ? l.line : `Step ${l.line}` }));
    }
    const srt = join(OUT, 'raw', P.id + '.srt');
    writeFileSync(srt, cues.map((c, i) => `${i + 1}\n${srtTime(c.a)} --> ${srtTime(Math.max(c.b, c.a + 0.4))}\n${c.text}\n`).join('\n'));
    const title = join(OUT, 'raw', P.id + '.txt');
    writeFileSync(title, `${P.name} · ${P.lane}`);
    // Filter options use ':' as a separator, so caption files are named relative to OUT (a Windows
    // drive letter would break an absolute path), and the font comes from fontconfig by name.
    const vf = `pad=${SIZE.width}:${SIZE.height + 120}:0:44:color=0x0b1f4b,drawtext=font=Sans:textfile=raw/${P.id}.txt:fontcolor=white:fontsize=17:x=12:y=13,subtitles=raw/${P.id}.srt:force_style='FontName=DejaVu Sans,FontSize=9,PrimaryColour=&H00FFFFFF,BorderStyle=3,OutlineColour=&H004B1F0B,MarginV=8,Alignment=2'`;
    const full = join(OUT, P.video);
    const voiced = P.steps.filter((s) => s.narr);
    const audioIn = voiced.flatMap((s) => ['-i', s.narr.f]);
    const mix = voiced.length
      ? ['-filter_complex', voiced.map((s, i) => `[${i + 1}:a]adelay=${Math.round(s.start * 1000)}:all=1[a${i}]`).join(';') + ';' + voiced.map((s, i) => `[a${i}]`).join('') + `amix=inputs=${voiced.length}:normalize=0[aout]`, '-map', '0:v', '-map', '[aout]', '-c:a', 'aac', '-b:a', '96k']
      : [];
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webm, ...audioIn, '-vf', vf, ...mix, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', full], { cwd: OUT });
    for (const s of P.steps) {
      s.clip = `${P.id}-${String(s.n).padStart(2, '0')}.mp4`;
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(Math.max(0, s.start - 0.2)), '-to', String(s.end + 0.3), '-i', full, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', ...(s.narr ? ['-c:a', 'aac', '-b:a', '96k'] : ['-an']), join(OUT, s.clip)]);
      if (s.narr) s.narr = { seconds: Math.round(s.narr.d * 10) / 10 };
    }
  }
  rmSync(join(OUT, 'raw'), { recursive: true, force: true });
}
if (VIDEO || process.argv.includes('--report')) {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, IPHONE ? 'report-webkit.json' : 'report.json'), JSON.stringify(report, null, 2));
}
const total = report.personas.reduce((n, p) => n + p.steps.reduce((m, s) => m + s.checks.length, 0) + p.journeyChecks.length, 0);
console.log(fail ? `\n${fail} of ${total} persona checks failed` : `\nAll ${total} persona checks passed`);
if (report.findings.length) console.log(`${report.findings.length} known finding(s), not counted as failures:\n- ` + report.findings.join('\n- '));
process.exit(fail ? 1 : 0);
