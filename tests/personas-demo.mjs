#!/usr/bin/env node
// Builds a step-by-step demo page from a persona run with videos.
// Run after: node personas.mjs --video   Then: node personas-demo.mjs
// Writes tests/out/personas/index.html beside the clips, screenshots and report.json.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { HERE } from './browser-app.mjs';

const OUT = join(HERE, 'out', 'personas');
const R = JSON.parse(readFileSync(join(OUT, 'report.json'), 'utf8'));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const all = R.personas.flatMap((p) => [...p.steps.flatMap((s) => s.checks), ...p.journeyChecks]);
const passed = all.filter((c) => c.ok).length;
const failed = all.filter((c) => !c.ok && !c.finding).length;
const day = R.generated.slice(0, 10);
const WK = existsSync(join(OUT, 'report-webkit.json')) ? JSON.parse(readFileSync(join(OUT, 'report-webkit.json'), 'utf8')) : null;
const wkAll = WK ? WK.personas.flatMap((p) => [...p.steps.flatMap((s) => s.checks), ...p.journeyChecks]) : [];
const wkPass = wkAll.filter((c) => c.ok).length;
const voiced = R.personas.some((p) => p.steps.some((s) => s.narr));

const check = (c) => `<li class="${c.ok ? 'ok' : c.finding ? 'warn' : 'bad'}"><span aria-hidden="true">${c.ok ? '✓' : c.finding ? '!' : '✗'}</span> ${c.finding ? '<b>Bug found:</b> ' : ''}${esc(c.msg)}</li>`;
const step = (p, s) => `<article class="step" id="${p.id}-${s.n}">
  <video controls preload="none" playsinline poster="${esc(s.shot || '')}" src="${esc(s.clip || '')}" aria-label="${esc(p.name)}, step ${s.n}: ${esc(s.title)}"></video>
  <div><p class="n">Step ${s.n} · ${(s.end - s.start).toFixed(0)} s</p><h4>${esc(s.title)}</h4><p class="how">${esc(s.how)}</p><ul class="checks">${s.checks.map(check).join('')}</ul></div>
</article>`;
const persona = (p) => `<section class="persona" id="${p.id}">
  <header><div><p class="lane">${esc(p.lane)} lane</p><h3>${esc(p.name)}</h3><p>${esc(p.summary)}</p><p class="route">${esc(p.route)}</p>
  <p class="filing">${p.filing.map((f) => `<span>${esc(f)}</span>`).join('')}</p>
  <ul class="checks">${p.journeyChecks.map(check).join('')}</ul></div>
  <figure><video controls preload="none" playsinline poster="${esc(p.steps[0]?.shot || '')}" src="${esc(p.video || '')}" aria-label="${esc(p.name)}, whole journey"></video><figcaption>Whole journey, start to hired</figcaption></figure></header>
  ${p.steps.map((s) => step(p, s)).join('\n')}
</section>`;

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Next Gig persona test run</title>
<meta name="claude:search" content="Step-by-step demo of an end-to-end test of the Next Gig job-hunt app. Three fictional job seekers go from first visit to hired, filing by voice, bulk documents and typing, with a short screen recording and the pass or fail checks for every step.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Red+Hat+Display:wght@700;800&family=Red+Hat+Text:wght@400;500;700&display=swap" rel="stylesheet">
<style>
:root{color-scheme:light dark;--bg:light-dark(#ffffff,#0e1422);--ink:light-dark(#14213d,#e9eefb);--mut:light-dark(#4a5677,#a9b5d6);--navy:#0b1f4b;--acc:#e0115f;--line:light-dark(#dfe5f2,#26314d);--card:light-dark(#f4f7fd,#151d31);--ok:light-dark(#11703a,#6fdc9b);--warn:light-dark(#9a5a00,#ffc46b)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 'Red Hat Text',system-ui,sans-serif;overflow-x:clip}
h1,h2,h3,h4{font-family:'Red Hat Display',system-ui,sans-serif;line-height:1.08;margin:0}
.wrap{max-width:1240px;margin:0 auto;padding:0 18px}
.hero{background:var(--navy);color:#fff;padding:36px 0 30px}
.hero h1{font-size:clamp(32px,5vw,50px);font-weight:800;max-width:20ch}
.hero p{max-width:68ch;color:#c9d4f2}
.stats{display:flex;flex-wrap:wrap;gap:12px 32px;margin:22px 0 6px}
.stats div{font:800 40px/1 'Red Hat Display',sans-serif}.stats span{display:block;font:500 14px 'Red Hat Text',sans-serif;color:#c9d4f2;margin-top:4px}
.stats .acc{color:#ff6fa0}
nav.scroll{display:flex;gap:8px;padding:14px 0;white-space:nowrap}
nav a{color:inherit;border:1px solid var(--line);border-radius:999px;padding:9px 16px;text-decoration:none;font-weight:700}
nav a:hover,nav a:focus-visible{border-color:var(--acc);outline:none}
@media(min-width:900px){nav.scroll{position:sticky;top:0;background:var(--bg);z-index:2}}
.find{border-left:5px solid var(--acc);background:var(--card);padding:14px 18px;border-radius:0 12px 12px 0;margin:18px 0}
.find h2{font-size:22px;margin-bottom:6px}
.lanes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:14px;margin:18px 0 8px}
.lanes div{background:var(--card);border-radius:14px;padding:16px}.lanes h4{font-size:19px;margin-bottom:6px}.lanes p{margin:0;color:var(--mut);font-size:15px}
.persona{border-top:6px solid var(--acc);margin:34px 0 0;padding-top:20px}
.persona>header{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,300px);gap:24px;align-items:start;margin-bottom:12px}
.persona h3{font-size:clamp(30px,4vw,42px);font-weight:800}
.lane{color:var(--acc);font-weight:700;margin:0 0 4px}.route{color:var(--mut)}
.filing{display:flex;flex-wrap:wrap;gap:6px}.filing span{background:var(--navy);color:#fff;border-radius:999px;padding:3px 12px;font-size:14px}
figure{margin:0}figcaption{font-size:14px;color:var(--mut);margin-top:4px}
video{width:100%;max-width:300px;aspect-ratio:390/964;background:#0b1f4b;border-radius:14px;display:block}
.step{display:grid;grid-template-columns:minmax(0,220px) minmax(0,1fr);gap:20px;padding:18px 0;border-bottom:1px solid var(--line)}
.step video{max-width:220px}
.n{margin:0;color:var(--mut);font-size:14px;font-weight:700}.step h4{font-size:24px;margin:2px 0 6px}.how{margin:0 0 8px}
.checks{list-style:none;padding:0;margin:8px 0}.checks li{padding:3px 0 3px 26px;position:relative}
.checks li span{position:absolute;left:0;font-weight:800}.ok span{color:var(--ok)}.warn{color:var(--warn)}.bad{color:var(--acc)}
footer{margin:40px 0;color:var(--mut);font-size:14px}
@media(max-width:640px){.persona>header,.step{grid-template-columns:minmax(0,1fr)}.step video{max-width:260px}}
</style></head><body>
<section class="hero"><div class="wrap">
<h1>Three job seekers, first visit to hired</h1>
<p>An end-to-end test of Next Gig with three made-up people. Each files their information a different way: by voice inside Claude, in bulk with Wajo, and by typing in the downloaded file with no AI. Every step has a short recording and the checks it passed.</p>
<div class="stats"><div>${R.personas.length}<span>personas</span></div><div>${R.personas.reduce((n, p) => n + p.steps.length, 0)}<span>steps, each recorded</span></div><div>${passed}<span>checks passed</span></div><div class="${failed ? 'acc' : ''}">${failed}<span>failed</span></div>${WK ? `<div>${wkPass}/${wkAll.length}<span>also pass on iPhone Safari (WebKit)</span></div>` : ''}${R.findings.length ? `<div class="acc">${R.findings.length}<span>bug found</span></div>` : ''}</div>
${voiced ? '<p>Turn the sound on: each step is narrated.</p>' : ''}
</div></section>
<div class="wrap">
<nav class="scroll" aria-label="Personas">${R.personas.map((p) => `<a href="#${p.id}">${esc(p.name)}</a>`).join('')}<a href="#lanes">How each agent files</a></nav>
${R.findings.length ? `<div class="find"><h2>One real bug found</h2>${R.findings.map((f) => `<p>${esc(f)}</p>`).join('')}<p>The run reports it without failing, so it can be fixed in its own change.</p></div>` : ''}
${R.personas.map(persona).join('\n')}
<section id="lanes"><h2 style="font-size:32px;margin-top:40px">How each agent files</h2>
<div class="lanes">
<div><h4>Claude</h4><p>Inside claude.ai: the guided interview reads each question aloud and takes spoken answers through Claude’s dictation; Claude sorts an uploaded resume into fields and writes interview questions. You check every field before it is kept. (Maya’s route.)</p></div>
<div><h4>Wajo (Fo)</h4><p>Copy the end-to-end plan to Fo; Fo works the search, checks with you before sending, booking or buying, and returns one NEXTGIG-UPDATE line. Paste it in Pipeline to file many roles at once, each ticked by you first. Hand to Wajo sends single tasks. (Diego’s route.)</p></div>
<div><h4>Devin</h4><p>Not inside the app. Devin reviews every pull request and can run this persona suite in its own sessions (<code>node personas.mjs</code>), so a change that breaks a journey shows up before it is merged.</p></div>
<div><h4>No AI</h4><p>The downloaded file works alone: several documents at once into the library, typing to the guide, the pipeline board. Features that need Claude say so. (Priya’s route.)</p></div>
</div></section>
<footer>Run on ${esc(day)}. Videos: headless Chromium at phone size (390 × 844)${WK ? `; the same journeys also ran in WebKit as an iPhone 13 (${wkPass} of ${wkAll.length} checks passed)` : ''}.${voiced ? ' Narration: an ElevenLabs voice (Valerius) reading tests/personas-narration.json.' : ''} An earlier run found that picking two resumes at once dropped the first one (issue #105); that is fixed and now checked. People, employers, emails and documents are synthetic. Claude, Wajo and speech were stand-ins that recorded what the app asked of them; nothing was sent anywhere. Source: tests/personas.mjs in aigovops-foundation/next-gig-ai.</footer>
</div></body></html>`;
writeFileSync(join(OUT, 'index.html'), html);
console.log('wrote', join(OUT, 'index.html'));
