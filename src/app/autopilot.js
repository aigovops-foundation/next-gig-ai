/* ---------- autopilot ---------- */
let autoBusy = false;
function autoRules() {
  const t = today(),
    soon = addDays(t, 1),
    p = S.profile,
    it = [];
  for (const j of S.jobs.filter((j) => j.next && j.next <= soon && j.stage !== 'Closed').slice(0, 3))
    it.push({
      k: 'job',
      id: j.id,
      a: `${j.nextNote || 'Follow up'}: ${j.role} at ${j.company}`,
      draft:
        j.stage === 'Saved'
          ? `Tailor my resume for ${j.role} at ${j.company}, then apply. Lead with: ${(p.wins || '').split('\n')[0] || 'my strongest result'}.`
          : `Hi, I applied for the ${j.role} role${j.applied ? ' on ' + fmt(j.applied) : ''} and wanted to follow up. ${(p.wins || '').split('\n')[0] ? 'Most recently I ' + p.wins.split('\n')[0].replace(/^./, (c) => c.toLowerCase()) + '. ' : ''}I would welcome a short conversation about how I can help the team. Thank you, ${p.name || ''}`,
    });
  for (const c of S.contacts.filter((c) => c.next && c.next <= soon).slice(0, 2))
    it.push({
      k: 'contact',
      id: c.id,
      a: `Reach out to ${c.name}${c.company ? ' at ' + c.company : ''}`,
      draft: `Hi ${c.name.split(' ')[0]}, it has been a while. I am focused on ${p.target || 'AI'} roles now and would love 20 minutes to hear what you are working on. Any time next week?`,
    });
  const fiveAgo = addDays(t, -5);
  for (const j of S.jobs
    .filter(
      (j) =>
        ['Applied', 'Interview'].includes(j.stage) && !j.next && (j.moved || j.applied || '9') <= fiveAgo,
    )
    .slice(0, 2))
    it.push({
      k: 'job',
      id: j.id,
      a: `Follow up: ${j.role} at ${j.company}`,
      draft: `Hi, I wanted to follow up on the ${j.role} role${j.stage === 'Interview' ? ' and thank you again for the interview' : ''}. I remain very interested and would be glad to share anything else that helps. Thank you, ${p.name || ''}`,
    });
  const strong = merged().filter((x) => x.ph && x.li && !S.contacts.some((c) => c.name === x.n));
  if (strong.length)
    it.push({
      k: 'buddy',
      a: 'Pick one of your strongest ties to be your search buddy',
      draft: 'Open Buddy search, choose someone in both lists, and copy their invite.',
    });
  const sv = S.jobs.find((j) => j.stage === 'Saved' && !j.next);
  if (sv)
    it.push({
      k: 'job',
      id: sv.id,
      a: `Apply to ${sv.role} at ${sv.company}`,
      draft: `Ask a contact at ${sv.company} for a referral before applying.`,
    });
  const wk = weekStart();
  if (!S.mentors.some((m) => m.asked && m.asked >= wk)) {
    const m = S.mentors.find((m) => (m.status || 'Idea') === 'Idea' && m.name);
    if (m) it.push({ k: 'coffee', a: `Ask ${m.name} for ten minutes of wisdom`, draft: coffeeAsk(m.name) });
    else if (mentorSuggest().length)
      it.push({
        k: 'buddy',
        a: 'Pick a local mentor from your contacts in Coffee asks',
        draft:
          'Open Coffee asks: your contacts with senior titles are listed there. Choose one and copy the ask.',
      });
    else
      it.push({
        k: 'coffee',
        a: 'Find one local person to ask for ten minutes of wisdom',
        draft: coffeeAsk('there'),
      });
  }
  const lr = S.skills.find((x) => x.status === 'Learning');
  if (lr)
    it.push({
      k: 'learn',
      a: `30 minutes on ${lr.name}`,
      draft: `Today I will spend 30 minutes on ${lr.name} and post one thing I learned.`,
    });
  if (weekCount('conv') < 2)
    it.push({ k: 'share', a: 'Tell your network what you are looking for', draft: shareText() });
  return it.slice(0, 6);
}
async function runAuto() {
  autoBusy = true;
  render();
  let items = autoRules();
  const sm = await cap('sample');
  const send = items.filter((x) => x.k !== 'buddy');
  if (sm && send.length) {
    try {
      const r = await sm.json(
        `You help a job seeker act today. Rewrite each DRAFT below so it is warm, specific, in first person, and under 90 words. Use only facts from PROFILE and the draft; never invent. Return JSON: {"drafts":["..."]} in the same order.
PROFILE: ${JSON.stringify({ name: S.profile.name, former: S.profile.former, target: S.profile.target, wins: S.profile.wins, certs: S.profile.certs })}
DRAFTS:
${send.map((x, i) => i + 1 + '. [' + x.a + '] ' + x.draft).join('\n')}`,
        { modelTier: 'quick' },
      );
      const ds = (typeof r === 'string' ? JSON.parse(r) : r).drafts || [];
      send.forEach((x, i) => {
        if (typeof ds[i] === 'string' && ds[i].trim()) x.draft = ds[i].slice(0, 1200);
      });
    } catch (e) {}
  }
  S.auto = { d: today(), items: items.map((x) => Object.assign({ done: false }, x)) };
  autoBusy = false;
  commit();
}
function autoHtml() {
  const A = S.auto && S.auto.d === today() ? S.auto : null;
  return `<section class="panel" style="margin-bottom:16px;border-color:var(--blue)"><div class="row sp"><div><h3 style="margin:0">Autopilot</h3><p class="small" style="margin:2px 0 0">Plans today from your pipeline, contacts and buddies, and drafts every message. You approve each one, or hand it to Wajo.</p><p class="note" style="margin:4px 0 0">Plan my day sends the drafts, your name, target, results and certifications, and the role and contact names in them to Claude to polish. Buddy-search lists never leave this device. Hand to Wajo sends that one item to Fo in your Wajo account. Fo checks with you before sending anything.</p></div><button class="pri" data-a="auto" ${autoBusy ? 'disabled' : ''}>${autoBusy ? 'Planning…' : A ? 'Plan again' : 'Plan my day'}</button></div>${wbc('Here, the plan and drafts stay on this device and Hand to Wajo is off. In the Claude artifact, Claude polishes the drafts and you can hand an item to Fo.')}
${A ? (A.items.length ? `<ul class="list" style="margin-top:8px">${A.items.map((x, i) => `<li style="display:block;${x.done ? 'opacity:.55' : ''}"><div class="row sp"><b>${esc(x.a)}</b>${x.done ? '<span class="tag ok">Done</span>' : ''}</div><div class="out" id="au-${i}" contenteditable="true" aria-label="Draft">${esc(x.draft)}</div><div class="row"><button class="mini" data-a="aucopy" data-i="${i}">Copy</button>${x.k === 'buddy' ? '' : `<button class="mini" data-a="auwajo" data-i="${i}">Hand to Wajo</button>`}<button class="mini ghost" data-a="audone" data-i="${i}">${x.done ? 'Undo' : 'Mark done'}</button>${x.done ? '' : `<button class="mini ghost" data-a="ausnooze" data-i="${i}">Snooze</button>`}</div></li>`).join('')}</ul>` : '<p class="small">Nothing to do yet. Add roles and contacts, or load your buddy lists.</p>') : ''}</section>`;
}

/* ---------- wajo ---------- */
let wajoBusy = false;
async function toWajo(task) {
  if (DEMO) {
    toast(DEMO_OFF);
    return;
  }
  const m = await cap('mcp');
  const msg = `Job-search task from Next Gig. Prepare it, and check with me before sending, booking or buying anything.\n\n${task}`;
  if (!m) {
    copy(msg);
    toast('Task copied. Paste it to Fo in Wajo at wajo.ai.');
    return;
  }
  if (wajoBusy) {
    toast('Wajo is still working on the last task');
    return;
  }
  wajoBusy = true;
  toast('Sending to Wajo…');
  try {
    let r = asObj(await call('wajo', 'ask_fo', { message: msg, newConversation: true }));
    let n = 0;
    while (r && r.status === 'working' && n++ < 0) {
      r = asObj(await call('wajo', 'get_fo_reply', { conversationId: r.conversationId, waitSeconds: 40 }));
    }
    const txt = (r && (r.response || r.progress)) || longestStr(r) || 'Wajo has the task.';
    dlg.innerHTML = `<h2 id="dlgt">Wajo says</h2><div class="out">${esc(txt)}</div><p class="small">${r && r.status === 'working' ? 'Fo has it and keeps working even if you leave. Check progress in Wajo.' : 'Reply to Fo in Wajo to change anything.'}</p><div class="row"><a class="btn" href="https://wajo.ai" target="_blank" rel="noopener">Open Wajo</a><button class="pri" id="fcancel">Close</button></div>`;
    dlg.showModal();
    document.getElementById('fcancel').onclick = () => dlg.close();
  } catch (e) {
    copy(msg);
    toast(
      e && e.code === 'unavailable'
        ? 'Task copied. Connect Wajo to Claude, or paste it into Wajo.'
        : 'Wajo could not take it. The task is copied for you.',
    );
  }
  wajoBusy = false;
}

/* ---------- Fo end-to-end plan, sent and read back in one tap (ADR 0019) ---------- */
// Runs only when the member presses a button, through their own Wajo connector in Claude.
// The conversation id is an internal handle: kept in state, never shown.
const FO_CID = /^[A-Za-z0-9_.:-]{1,200}$/;
// The last NEXTGIG-UPDATE line in a reply, alone, so prose around it can't break the JSON.
// The plan's own blank example line is never an update.
function foLine(s) {
  const t = String(s || '');
  let i = t.length;
  while ((i = t.lastIndexOf('NEXTGIG-UPDATE v1', i - 1)) >= 0) {
    const e = t.indexOf('\n', i),
      line = t.slice(i, e < 0 ? t.length : e);
    if (!/"company"\s*:\s*""\s*,\s*"role"\s*:\s*""\s*,\s*"stage"\s*:\s*""/.test(line)) return line;
    if (i === 0) break;
  }
  return '';
}
// A transcript turn the member wrote (the sent plan, "go") is never read as Fo's update.
const foMine = (t) =>
  t && typeof t === 'object' && /^(user|member|human|me)$/i.test(String(t.role || t.author || t.from || ''));
let foBusy = false;
function foSay(title, txt, extra) {
  dlg.innerHTML = `<h2 id="dlgt">${esc(title)}</h2><div class="out">${esc(txt)}</div>${extra || ''}<div class="row"><a class="btn" href="https://wajo.ai" target="_blank" rel="noopener">Open Wajo</a><button class="pri" id="fcancel">Close</button></div>`;
  dlg.showModal();
  document.getElementById('fcancel').onclick = () => dlg.close();
}
// S0 is the member's data the request started from. If another data file is opened while Fo
// works, the reply is dropped rather than saved into the wrong file (foStale).
async function foTurn(S0, message, fresh) {
  let cid = S0.fo && FO_CID.test(S0.fo.cid || '') ? S0.fo.cid : '';
  const input = fresh || !cid ? { message, newConversation: true } : { message, conversationId: cid };
  let r = asObj(await call('wajo', 'ask_fo', input)),
    n = 0;
  if (r && typeof r.conversationId === 'string' && FO_CID.test(r.conversationId)) cid = r.conversationId;
  if (S === S0 && cid && cid !== S0.fo.cid) {
    S0.fo.cid = cid;
    save();
  }
  while (r && r.status === 'working' && n++ < 3 && S === S0) {
    if (r.progress) toast('Fo: ' + String(r.progress).slice(0, 140));
    r = asObj(
      await call(
        'wajo',
        'get_fo_reply',
        cid ? { conversationId: cid, waitSeconds: 40 } : { waitSeconds: 40 },
      ),
    );
  }
  return r;
}
function foStale(S0) {
  if (S === S0) return false;
  toast('Your data changed while Fo was working, so nothing from Fo was saved. Try again.');
  return true;
}
async function foAct(kind) {
  if (DEMO) {
    toast(DEMO_OFF);
    return;
  }
  if (!(await cap('mcp'))) {
    toast('This works when Next Gig is open from its claude.ai link with Wajo connected.');
    return;
  }
  if (foBusy) {
    toast('Fo is still working on the last request');
    return;
  }
  foBusy = true;
  const S0 = S;
  try {
    if (kind === 'send' || kind === 'go') {
      if (kind === 'go' && !S0.fo.cid) {
        toast('Send the plan to Fo first');
        return;
      }
      toast(kind === 'send' ? 'Sending the plan to your Fo…' : 'Telling Fo “go”…');
      const r = await foTurn(S0, kind === 'send' ? foPlaybook() : 'go', kind === 'send');
      if (foStale(S0)) return;
      const txt = (r && (r.response || r.progress)) || longestStr(r) || 'Fo has it.';
      foSay(
        'Fo says',
        txt,
        `<p class="small">${r && r.status === 'working' ? 'Fo is still on it and keeps working if you leave. Press Get Fo’s latest update later.' : 'When Fo finishes a stage, press Get Fo’s latest update, then Tell Fo “go” for the next one.'}</p>`,
      );
      if (foLine(txt)) {
        const e = foImport(foLine(txt));
        if (!e && MAIL && MAIL.items && MAIL.items.length) toast('Fo’s update is ready to check in Pipeline');
      }
    } else if (kind === 'get') {
      if (!S0.fo.cid) {
        toast('Send the plan to Fo first');
        return;
      }
      const c = asObj(await call('wajo', 'get_fo_conversation', { conversationId: S0.fo.cid }));
      if (foStale(S0)) return;
      const turns = findArr(c, ['turns', 'messages', 'transcript', 'items']);
      let hit = '';
      for (const t of turns) if (!foMine(t)) hit = foLine(typeof t === 'string' ? t : longestStr(t)) || hit;
      if (!hit) {
        toast('No update line from Fo yet. Fo adds one after stages 3 to 7.');
        return;
      }
      const e = foImport(hit);
      if (e) toast(e);
      else if (!(MAIL && MAIL.items && MAIL.items.length)) {
        MAIL = null;
        toast('Fo’s latest update has nothing new for your pipeline.');
      } else {
        toast('Fo’s update is ready to check');
        location.hash = 'pipeline';
      }
    } else if (kind === 'call') {
      const r = asObj(await call('wajo', 'start_fo_call', {}));
      const u = String((r && (r.joinUrl || r.url || r.link || r.callUrl)) || longestStr(r) || '');
      if (!/^https:\/\/[^\s"'<>]+$/.test(u)) {
        toast('Fo could not start a call just now. Try again in a minute.');
        return;
      }
      dlg.innerHTML = `<h2 id="dlgt">Talk it through with Fo</h2><p>Tap to start a voice call with your own Fo, in your browser. No phone number is used. The link works once and expires in 10 minutes.</p><div class="row"><a class="btn pri" href="${esc(u)}" target="_blank" rel="noopener">Start the call</a><button id="fcancel">Close</button></div>`;
      dlg.showModal();
      document.getElementById('fcancel').onclick = () => dlg.close();
    }
  } catch (e) {
    toast(
      e && e.code === 'unavailable'
        ? 'Wajo is not connected here. Connect it in Claude, or copy the plan instead.'
        : 'Fo could not take that just now. Nothing changed.',
    );
  } finally {
    foBusy = false;
    render();
  }
}
