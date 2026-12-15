/* ---------- connectors ---------- */
const asObj = (x) => {
  if (typeof x === 'string') {
    try {
      return JSON.parse(x);
    } catch (e) {
      return x;
    }
  }
  return x;
};
const findArr = (o, keys) => {
  o = asObj(o);
  if (Array.isArray(o)) return o;
  if (!o || typeof o !== 'object') return [];
  for (const k of keys) if (Array.isArray(o[k])) return o[k];
  for (const v of Object.values(o)) {
    if (v && typeof v === 'object') {
      const r = findArr(v, keys);
      if (r.length) return r;
    }
  }
  return [];
};
const longestStr = (o) => {
  o = asObj(o);
  if (typeof o === 'string') return o;
  let best = '';
  const walk = (v) => {
    if (typeof v === 'string') {
      if (v.length > best.length) best = v;
    } else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(o);
  return best;
};
async function call(server, tool, input) {
  const m = await cap('mcp');
  if (!m) throw { code: 'unavailable' };
  const r = await m.callTool(server, tool, input);
  return r && 'payload' in r ? r.payload : r;
}
let MAIL = null,
  mailBusy = false;
const MAILQ =
  'newer_than:30d -in:sent -in:chats -category:promotions -category:social -category:forums (subject:(application OR applied OR interview OR "job offer" OR "offer letter" OR "offer of employment" OR "next steps" OR candidacy OR "phone screen") OR "thank you for applying" OR "your application" OR "not moving forward" OR "move forward")';
const MAIL_PROMO =
  /unsubscribe|special offer|limited[- ]time|\d+% off|\bsale\b|\bdeals?\b|coupon|promo code|free shipping|newsletter|webinar|subscribe|tips for (your|acing)|interview tips|top \d+ /;
// #57: the subject decides first. Promo words in the preview (a recruiting footer's "Unsubscribe")
// never hide a real application email, and a strong subject (interview invitation, offer letter) beats
// promo-looking words such as a "Deals Desk" role name.
const MAIL_STRONG =
  /interview invitation|invitation to interview|(schedule|book) (an |your )?interview|your (application|candidacy)|application (was )?(received|submitted)|received your application|thank(s| you) for applying|offer letter|offer of employment|pleased to offer|not (be )?moving forward|phone screen/;
function mailKind(t) {
  if (
    /unfortunately|not (be )?moving forward|other candidates|decided not to|position has been filled|no longer under consideration/.test(
      t,
    )
  )
    return 'Closed';
  if (/\boffer (letter|of employment)|pleased to offer|extend (you )?an offer/.test(t)) return 'Offer';
  if (/phone screen|recruiter (call|screen)|introductory call|quick chat/.test(t)) return 'Screen';
  if (/interview|schedule (a|your|time)|availability|next round|onsite|on-site/.test(t)) return 'Interview';
  if (
    /thank(s| you) for (applying|your application|your interest)|application (was )?(received|submitted)|received your application|we('ve| have) received/.test(
      t,
    )
  )
    return 'Applied';
  return '';
}
function mailStage(subj, snip = '') {
  const a = String(subj || '').toLowerCase(),
    b = String(snip || '').toLowerCase();
  if (MAIL_STRONG.test(a)) return mailKind(a) || mailKind(a + ' ' + b);
  if (MAIL_PROMO.test(a)) return '';
  if (MAIL_PROMO.test(b) && !MAIL_STRONG.test(b)) return mailKind(a);
  return mailKind(a + ' ' + b);
}
const normCo = (x) =>
  String(x || '')
    .toLowerCase()
    .replace(
      /\b(inc|llc|ltd|corp|corporation|company|co|careers|jobs|recruiting|talent|team|hr|hiring|no-?reply|noreply)\b/g,
      '',
    )
    .replace(/[^a-z0-9]/g, '');
function mailCo(sender) {
  const m = String(sender || ''),
    nm = (m.match(/^\s*"?([^"<@]+?)"?\s*</) || [])[1] || '',
    dom = ((m.match(/@([\w.-]+)/) || [])[1] || '').toLowerCase();
  const d = dom
    .split('.')
    .filter(
      (x) =>
        !/^(mail|email|e|careers|jobs|talent|hire|recruiting|notifications?|com|co|io|ai|org|net|us|uk|ca)$/.test(
          x,
        ),
    );
  const gen =
    /greenhouse|lever|workday|myworkday|icims|smartrecruiters|ashbyhq|jobvite|taleo|successfactors|bamboohr|linkedin|indeed|gmail|outlook|yahoo/.test(
      dom,
    );
  return {
    name: nm
      .replace(/\b(careers|recruiting|talent( acquisition)?|hiring team|jobs|team|via .*)$/i, '')
      .trim(),
    dom: gen ? '' : d[d.length - 1] || '',
  };
}
async function mailScan() {
  mailBusy = true;
  MAIL = null;
  render();
  let amb = 0;
  try {
    const p = await call('Gmail', 'search_threads', {
      query: MAILQ,
      pageSize: 40,
      view: 'THREAD_VIEW_MINIMAL',
    });
    const items = [];
    for (const t of findArr(p, ['threads']).slice(0, 40)) {
      const m = findArr(t, ['messages'])[0] || {},
        subj = String(t.subject || m.subject || '').slice(0, 200),
        snip = String(t.snippet || m.snippet || '').slice(0, 400),
        sender = String(m.sender || t.sender || m.from || '').slice(0, 200),
        date = String(t.date || m.date || '').slice(0, 10),
        st = mailStage(subj, snip);
      if (!st) continue;
      const co = mailCo(sender),
        keys = [normCo(co.name), normCo(co.dom)].filter((k) => k.length >= 3);
      const cands = S.jobs.filter((j) => {
          const c = normCo(j.company);
          return c.length >= 3 && keys.some((k) => c.includes(k) || k.includes(c));
        }),
        low = (subj + ' ' + snip).toLowerCase(),
        byRole = cands.filter((j) => {
          const r = String(j.role || '')
            .toLowerCase()
            .trim();
          return r.length >= 4 && low.includes(r);
        });
      let job = cands.length === 1 ? cands[0] : byRole.length === 1 ? byRole[0] : null;
      if (cands.length > 1 && !job) {
        amb++;
        continue;
      }
      const ord = STAGES.indexOf(st);
      if (job) {
        if (job.stage === st || (st !== 'Closed' && STAGES.indexOf(job.stage) >= ord)) continue;
        if (items.some((x) => x.job === job.id)) continue;
        items.push({
          id: uid(),
          job: job.id,
          from: job.stage,
          what: `${job.company}${cands.length > 1 ? ' (' + job.role + ')' : ''}: ${job.stage} → ${st}`,
          st,
          subj,
          date,
        });
      } else if (st !== 'Closed' && (co.name || co.dom)) {
        const name = (co.name || co.dom.charAt(0).toUpperCase() + co.dom.slice(1)).slice(0, 80);
        const prev = items.find((x) => !x.job && x.name === name);
        if (prev) {
          if (ord > STAGES.indexOf(prev.st))
            Object.assign(prev, { what: `Add ${name} at ${st}`, st, subj, date });
          continue;
        }
        items.push({ id: uid(), job: '', name, what: `Add ${name} at ${st}`, st, subj, date });
      }
    }
    MAIL = { items: items.slice(0, 25), amb, s: S };
  } catch (e) {
    MAIL = {
      err:
        e && e.code === 'unavailable'
          ? 'Gmail is not connected here. Open Next Gig from its claude.ai link with the Gmail connector on.'
          : 'Could not read Gmail just now. Nothing changed.',
    };
  }
  mailBusy = false;
  render();
}
function foImport(txt) {
  const t = String(txt || ''),
    i = t.indexOf('NEXTGIG-UPDATE v1');
  if (i < 0) return 'Paste the line from Fo that starts with NEXTGIG-UPDATE v1.';
  let d;
  try {
    const a = t.indexOf('{', i),
      b = t.lastIndexOf('}');
    d = JSON.parse(t.slice(a, b + 1));
  } catch (e) {
    return 'That update could not be read. Ask Fo to repeat the NEXTGIG-UPDATE line exactly.';
  }
  const jobs = Array.isArray(d && d.jobs) ? d.jobs.slice(0, 25) : [],
    items = [];
  let amb = 0;
  for (const x of jobs) {
    if (!x || typeof x !== 'object') continue;
    const company = String(x.company || '')
        .trim()
        .slice(0, 80),
      role = String(x.role || '')
        .trim()
        .slice(0, 100),
      st = STAGES.find(
        (s) =>
          s.toLowerCase() ===
          String(x.stage || '')
            .trim()
            .toLowerCase(),
      ),
      note = String(x.note || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 160);
    if (!company || !st) continue;
    const c0 = normCo(company),
      cands = S.jobs.filter((j) => {
        const c = normCo(j.company);
        return c.length >= 2 && c0.length >= 2 && (c === c0 || c.includes(c0) || c0.includes(c));
      }),
      byRole = cands.filter(
        (j) =>
          role &&
          String(j.role || '')
            .toLowerCase()
            .trim() === role.toLowerCase(),
      );
    const rl = (x) =>
        String(x || '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, ' ')
          .trim(),
      r0 = rl(role),
      same = (j) =>
        !r0 || !rl(j.role) || rl(j.role) === r0 || rl(j.role).includes(r0) || r0.includes(rl(j.role)),
      one = cands.length === 1 && same(cands[0]) ? cands[0] : null,
      job = one || (byRole.length === 1 ? byRole[0] : null);
    if (cands.length > 1 && !job && !role) {
      amb++;
      continue;
    }
    const ord = STAGES.indexOf(st);
    if (job) {
      if (items.some((y) => y.job === job.id)) continue;
      const lbl = job.company + (job.role ? ' (' + job.role + ')' : '');
      if (job.stage === st || (st !== 'Closed' && STAGES.indexOf(job.stage) >= ord)) {
        // A note already applied from an earlier read of the same update is not offered again.
        if (note && !String(job.notes || '').includes(note))
          items.push({
            id: uid(),
            job: job.id,
            from: job.stage,
            what: `${lbl}: note from Fo`,
            st: job.stage,
            subj: note,
            date: 'From Fo',
            src: 'fo',
            note,
            keep: 1,
          });
        continue;
      }
      items.push({
        id: uid(),
        job: job.id,
        from: job.stage,
        what: `${lbl}: ${job.stage} → ${st}`,
        st,
        subj: note,
        date: 'From Fo',
        src: 'fo',
        note,
      });
    } else if (st !== 'Closed') {
      if (items.some((y) => !y.job && y.name === company && y.role === role)) continue;
      items.push({
        id: uid(),
        job: '',
        name: company,
        role,
        what: `Add ${company}${role ? ' – ' + role : ''} at ${st}`,
        st,
        subj: note,
        date: 'From Fo',
        src: 'fo',
        note,
      });
    }
  }
  MAIL = { items, amb, src: 'fo', s: S };
  return '';
}
function mailPanel() {
  if (DEMO) return '';
  return `<section class="panel" style="margin-bottom:12px"><h3 style="margin-top:0">Update my pipeline from email</h3><p class="small">With your OK, Next Gig searches your Gmail for job emails from the last 30 days (applications, interviews, offers, rejections) and suggests stage changes. You tick what is right; nothing changes until you apply.</p><label class="chk"><input type="checkbox" id="mail-ok"><span>OK to search my Gmail for this. Subjects, senders and short previews are read through my Gmail connector into this page only. They are not saved and not sent to Claude.</span></label><div class="row"><button class="pri" data-a="mailscan" ${mailBusy ? 'disabled' : ''}>${mailBusy ? 'Reading your email…' : 'Check my email'}</button></div>${wbc('Here, Gmail cannot be read. Add roles in Pipeline yourself, or open Next Gig from its claude.ai link with Gmail connected.')}${MAIL && MAIL.err ? `<p class="small" role="alert">${esc(MAIL.err)}</p>` : ''}${MAIL && MAIL.items ? (MAIL.items.length ? `<p class="small">${MAIL.items.length} suggestion${MAIL.items.length > 1 ? 's' : ''}. Untick anything wrong. New employers get one card each, at the furthest stage found.</p>${MAIL.items.map((x) => `<label class="chk" style="align-items:flex-start"><input type="checkbox" data-mail="${x.id}" ${x.off ? '' : 'checked'}><span><b>${esc(x.what)}</b><br><span class="small">${esc(x.date)} · ${esc(x.subj)}</span></span></label>`).join('')}<div class="row"><button class="pri" data-a="mailapply">Apply ticked changes</button><button class="ghost" data-a="mailclear">Dismiss</button></div>` : '<p class="small">No new changes found in the last 30 days.</p>') : ''}${MAIL && MAIL.amb ? `<p class="small">${MAIL.amb} email${MAIL.amb > 1 ? 's' : ''} came from an employer where you track more than one role and didn’t say which. Update ${MAIL.amb > 1 ? 'those' : 'that'} by hand.</p>` : ''}<details style="margin-top:10px"><summary>Paste an update from Fo</summary><p class="small">If you run the end-to-end plan with Fo (see Get started), paste the line it gives you that starts with NEXTGIG-UPDATE v1. You check each change here before anything is saved.</p><textarea id="fo-up" rows="3" maxlength="20000" aria-label="Update from Fo"></textarea><div class="row"><button data-a="foimport">Check Fo’s update</button></div></details></section>`;
}
let FOUND = null,
  findBusy = '';
async function findDocs(where) {
  findBusy = 'Searching ' + where + '…';
  FOUND = null;
  render();
  try {
    if (where === 'Gmail') {
      const p = await call('Gmail', 'search_threads', {
        query:
          '(from:me OR in:sent) has:attachment (filename:resume OR filename:cv OR filename:résumé OR subject:resume OR subject:cv)',
        pageSize: 15,
        view: 'THREAD_VIEW_MINIMAL',
      });
      FOUND = {
        where,
        items: findArr(p, ['threads']).map((t) => {
          const m = findArr(t, ['messages'])[0] || {};
          return {
            id: m.id || t.id,
            title: t.subject || m.subject || '(no subject)',
            sub:
              'From ' +
              String(m.sender || t.sender || 'unknown').slice(0, 60) +
              ' · ' +
              String(t.date || m.date || '').slice(0, 16),
            url: t.viewUrl || m.viewUrl || '',
          };
        }),
      };
    } else {
      const p = await call('Google Drive', 'search_files', {
        query:
          "title contains 'resume' or title contains 'CV' or title contains 'résumé' or fullText contains 'resume'",
        pageSize: 15,
        excludeContentSnippets: true,
        orderBy: 'modifiedTime desc',
      });
      FOUND = {
        where,
        items: findArr(p, ['files', 'items', 'results']).map((f) => ({
          id: f.id || f.fileId,
          title: f.title || f.name || 'Untitled',
          sub: String(f.modifiedTime || f.mimeType || '').slice(0, 10),
          url: f.viewUrl || f.url || f.webViewLink || '',
        })),
      };
    }
  } catch (e) {
    FOUND = {
      where,
      items: [],
      err:
        e && e.code === 'unavailable'
          ? `Searching ${where} works when you open Next Gig from its claude.ai link with ${where} connected to Claude. You can still upload the file directly.`
          : `Could not search ${where} (${esc((e && (e.code || e.message)) || 'error')}). Check that ${where} is connected in Claude, or upload the file directly.`,
    };
  }
  findBusy = '';
  render();
}
async function importFound(i) {
  const it = FOUND && FOUND.items[i];
  if (!it) return;
  findBusy = 'Opening ' + it.title + '…';
  render();
  try {
    let text = '';
    if (FOUND.where === 'Gmail') {
      let raw = '';
      try {
        const m = asObj(await call('Gmail', 'get_message', { messageId: it.id, messageFormat: 'RAW' }));
        raw = (m && (m.raw || (m.message && m.message.raw))) || '';
        if (raw.length > 8e6) raw = '';
      } catch (e) {}
      const atts = raw ? mimeAtts(raw) : [];
      raw = '';
      const at = atts.find((x) => /pdf|word|text/i.test(x.ct + x.fn)) || atts[0];
      if (at) {
        const sf = await safeBytes(at.buf, at.fn, 'doc');
        if (!sf) {
          findBusy = '';
          render();
          return;
        }
        text = sf.text;
      }
      if (!text) {
        const m = asObj(
          await call('Gmail', 'get_message', { messageId: it.id, messageFormat: 'PLAIN_TEXT' }),
        );
        text = (m && (m.plaintextBody || m.snippet)) || '';
      }
    } else {
      text = longestStr(await call('Google Drive', 'read_file_content', { fileId: it.id }));
    }
    findBusy = '';
    if (!text || text.length < 80) throw 0;
    await smartParse(text, it.title);
  } catch (e) {
    findBusy = '';
    FOUND.err = `Could not read “${esc(it.title)}” here. ${it.url ? `<a href="${esc(safeUrl(it.url))}" target="_blank" rel="noopener">Open it</a>, download it, then drop it into Resume above.` : 'Download it, then drop it into Resume above.'}`;
    render();
  }
}
