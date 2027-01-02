/* ---------- buddy search ---------- */
// Buddy lists stay in this browser. Signed out they use BK; signed in, a key per login (BKA), so two people
// who sign in on one browser never see each other's lists.
const BK = 'aigovops-nextgig-buddies-v1';
let BKA = BK;
// The keys Delete and Remove from this browser clear: device data, plus this login's own buddy list.
// Another login's buddy list (BK+'-u'+hash) on a shared browser is never touched.
const SKIPKEY = 'aigovops-nextgig-nofile';
const ngKeys = () => [...new Set([KEY, LIBKEY, BK, BKA, SKIPKEY, BK + '-expired', BKA + '-expired'])];
// Buddy lists delete themselves 30 days after loading (#58). The '-expired' marker holds no contacts,
// only that a list under that key was deleted, so the notice survives until the member reloads or removes lists.
const BUD_TTL = 30 * 864e5,
  BUD_GONE = new Set();
function budMarkGone(k, store) {
  BUD_GONE.add(k);
  if (store)
    try {
      localStorage.setItem(k + '-expired', '1');
    } catch (e) {}
}
function budUnmark(k) {
  BUD_GONE.delete(k);
  try {
    localStorage.removeItem(k + '-expired');
  } catch (e) {}
}
function budIsGone(k) {
  if (BUD_GONE.has(k)) return true;
  try {
    return !!localStorage.getItem(k + '-expired');
  } catch (e) {
    return false;
  }
}
function budExpire(B, k, store) {
  if (B.at && Date.now() - B.at > BUD_TTL) {
    budMarkGone(k, store);
    if (store)
      try {
        localStorage.removeItem(k);
      } catch (e) {}
    return { ph: [], li: [], at: 0 };
  }
  return B;
}
function loadBud(k) {
  let B = { ph: [], li: [], at: 0 };
  try {
    B = Object.assign(B, JSON.parse(localStorage.getItem(k) || '{}'));
  } catch (e) {}
  if (!Array.isArray(B.ph)) B.ph = [];
  if (!Array.isArray(B.li)) B.li = [];
  B = budExpire(B, k, true);
  for (const L of [B.ph, B.li])
    for (const x of L) {
      if (x.e) {
        x.h = hsh(x.e);
        delete x.e;
      }
    }
  return B;
}
let BUD = loadBud(BK);
function budSave() {
  if (DEMO) return;
  if (fileOnly()) {
    fileDirty();
    return;
  }
  if (FILE) fileDirty();
  try {
    localStorage.setItem(BKA, JSON.stringify(BUD));
    askPersist();
  } catch (e) {
    toast('This browser is out of room for contacts');
  }
}
function csvRows(t) {
  const rows = [];
  let row = [],
    f = '',
    q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          f += '"';
          i++;
        } else q = false;
      } else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') {
      row.push(f);
      f = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      row.push(f);
      rows.push(row);
      row = [];
      f = '';
    } else f += c;
  }
  if (f || row.length) {
    row.push(f);
    rows.push(row);
  }
  return rows;
}
function parseCSVContacts(t) {
  const rows = csvRows(t);
  const hi = rows.findIndex((r) => r.some((c) => /first name|given name|^name$/i.test(c.trim())));
  if (hi < 0) return [];
  const h = rows[hi].map((x) => x.trim());
  const col = (re) => h.findIndex((x) => re.test(x));
  const fn = col(/^first name$|given name/i),
    ln = col(/^last name$|family name/i),
    nm = col(/^name$/i),
    em = (() => {
      let i = col(/e-?mail.*value/i);
      if (i < 0) i = h.findIndex((x) => /e-?mail/i.test(x) && !/type|label/i.test(x));
      return i;
    })(),
    co = col(/^company$|organization.*name|^organization/i),
    ti = col(/^position$|title/i),
    ur = col(/^url$|profile url/i);
  return rows
    .slice(hi + 1)
    .map((r) => ({
      n: ((fn > -1 ? r[fn] : '') + ' ' + (ln > -1 ? r[ln] : '')).trim() || (nm > -1 ? r[nm] : ''),
      e: em > -1 && /@/.test(r[em] || '') ? (r[em] || '').split(':::')[0].trim().toLowerCase() : '',
      c: co > -1 ? r[co] || '' : '',
      t: ti > -1 ? r[ti] || '' : '',
      u: ur > -1 ? r[ur] || '' : '',
    }))
    .filter((x) => x.n);
}
function parseVCF(t) {
  const out = [];
  t = t.replace(/\r?\n[ \t]/g, '');
  for (const card of t.split(/BEGIN:VCARD/i).slice(1)) {
    const g = (re) => {
      const m = card.match(re);
      return m ? m[1].trim().replace(/\\,/g, ',').replace(/\;/g, ';') : '';
    };
    let n = g(/\nFN[^:\n]*:(.*)/i);
    if (!n) {
      const N = g(/\nN[^:\n]*:(.*)/i).split(';');
      n = ((N[1] || '') + ' ' + (N[0] || '')).trim();
    }
    if (!n) continue;
    out.push({
      n,
      e: g(/\nEMAIL[^:\n]*:(.*)/i).toLowerCase(),
      c: g(/\nORG[^:\n]*:(.*)/i).split(';')[0],
      t: g(/\nTITLE[^:\n]*:(.*)/i),
      u: '',
    });
  }
  return out;
}
const hsh = (t) => {
  if (!t) return '';
  let h = 2166136261;
  for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36);
};
const nkey = (n) => {
  const w = String(n)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  return w.length ? w[0] + ' ' + w[w.length - 1] : '';
};
function merged() {
  const map = new Map();
  const add = (x, src) => {
    const k = nkey(x.n),
      eh = x.h || '';
    let hit = (eh && map.get('e:' + eh)) || map.get('n:' + k);
    if (!hit) {
      hit = { n: x.n, c: x.c, t: x.t, u: x.u, ph: 0, li: 0 };
      if (k) map.set('n:' + k, hit);
    }
    hit[src] = 1;
    if (eh) map.set('e:' + eh, hit);
    hit.c = hit.c || x.c;
    hit.t = hit.t || x.t;
    hit.u = hit.u || x.u;
  };
  BUD.ph.forEach((x) => add(x, 'ph'));
  BUD.li.forEach((x) => add(x, 'li'));
  return [...new Set(map.values())];
}
let bq = '',
  bonly = '';
function buddyInvite(x) {
  const p = S.profile;
  return `Hi ${String(x.n).split(' ')[0]}, I'm looking for ${p.target || 'my next'} roles and I'm trying not to search alone. Want to be search buddies? Twenty minutes a week: swap leads, read each other's applications, and trade intros. Happy to help with your search or your hiring too.${p.name ? ' — ' + p.name : ''}`;
}
V.buddies = () => {
  const all = merged(),
    both = all.filter((x) => x.ph && x.li),
    tc = new Set(S.jobs.map((j) => j.company.toLowerCase()).filter(Boolean));
  const cnt = {};
  for (const x of all)
    if (x.c) {
      const k = x.c.trim();
      cnt[k] = (cnt[k] || 0) + 1;
    }
  const top = Object.entries(cnt)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 14);
  let list = all.filter((x) => !bq || (x.n + ' ' + x.c + ' ' + x.t).toLowerCase().includes(bq.toLowerCase()));
  if (bonly === 'both') list = list.filter((x) => x.ph && x.li);
  if (bonly === 'target') list = list.filter((x) => x.c && tc.has(x.c.toLowerCase()));
  list.sort((a, b) => b.ph + b.li - (a.ph + a.li) || String(a.n).localeCompare(b.n));
  return `<h2>Buddy search: never search alone</h2><p class="lede">Load your phone contacts and your LinkedIn connections. People in both are your strongest ties: ask them to search with you, and for intros at the companies you want. Both lists stay in this browser and are not saved to your account or sent to Claude. Only names, employers, titles and LinkedIn links are kept; email addresses and phone numbers are dropped after matching.${BUD.at ? ' These lists delete themselves on ' + new Date(BUD.at + 30 * 864e5).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ', 30 days after you load them.' : ' Lists you load delete themselves after 30 days.'}</p>${BUD.at && BUD.at + 27 * 864e5 < Date.now() && Date.now() < BUD.at + BUD_TTL ? `<p class="panel small" role="status"><b>Your buddy lists delete themselves on ${new Date(BUD.at + 30 * 864e5).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}.</b> Note anyone you want to reach first; to keep matching after that, load the files again.</p>` : ''}${!BUD.at && budIsGone(BKA) ? '<p class="panel small" role="status"><b>Your buddy lists were deleted</b> because 30 days passed since you loaded them, as promised. Load the files again to match.</p>' : ''}
<div class="stats"><div class="stat"><b>${BUD.ph.length}</b><span>phone contacts</span></div><div class="stat"><b>${BUD.li.length}</b><span>LinkedIn connections</span></div><div class="stat"><b>${both.length}</b><span>in both: your strongest ties</span></div><div class="stat"><b>${all.filter((x) => x.c && tc.has(x.c.toLowerCase())).length}</b><span>at companies in your pipeline</span></div></div>
<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));margin-bottom:16px">
<section class="panel"><h3>Phone contacts</h3><p class="small" style="margin-top:0">iPhone or iCloud: open icloud.com/contacts, select all, then Export vCard. Android or Gmail: Google Contacts, Export, Google CSV.</p><label>Contacts file (.vcf or .csv)<input type="file" id="ph-file" accept=".vcf,.vcard,.csv,text/vcard,text/csv"></label></section>
<section class="panel"><h3>LinkedIn connections</h3><p class="small" style="margin-top:0">LinkedIn, Settings, Data privacy, <a href="https://www.linkedin.com/mypreferences/d/download-my-data" target="_blank" rel="noopener">Get a copy of your data</a>, tick Connections. LinkedIn emails you the Connections.csv file, usually within minutes.</p><label>Connections.csv<input type="file" id="li-file" accept=".csv,text/csv"></label></section>
<section class="panel"><h3>Hack the search together</h3><p style="margin:0 0 8px;font-size:15px">Pick two people from your strongest ties. Search side by side for an hour a week: each of you brings five postings for the other, and you trade intros you would never ask for yourself.</p><div class="row"><a class="btn mini" href="#pod">Add them to your pod</a>${BUD.ph.length || BUD.li.length ? '<button class="mini ghost" data-a="budclear">Remove lists</button>' : ''}</div></section></div>
${
  all.length
    ? `${top.length ? `<p class="small" style="margin:0 0 6px">Most connected companies</p><div class="row" style="gap:6px;margin-bottom:12px">${top.map(([c, n]) => `<button class="mini ${bq === c ? 'pri' : ''}" data-a="budco" data-c="${esc(c)}">${esc(c)} · ${n}</button>`).join('')}</div>` : ''}
<div class="row" style="margin-bottom:10px"><input id="bq" placeholder="Search name, company or title" value="${esc(bq)}" style="max-width:340px"><select id="bonly" style="width:auto"><option value="">Everyone</option><option value="both" ${bonly === 'both' ? 'selected' : ''}>In both lists</option><option value="target" ${bonly === 'target' ? 'selected' : ''}>At my pipeline companies</option></select></div>
<div class="panel"><div class="scroll"><table class="stack"><thead><tr><th>Name</th><th>Where</th><th>Found in</th><th></th></tr></thead><tbody>${list
        .slice(0, 150)
        .map((x) => {
          const gi = all.indexOf(x);
          const u = safeUrl(x.u);
          return `<tr><td data-l="Name"><b>${esc(x.n)}</b>${u ? ` <a class="small" href="${esc(u)}" target="_blank" rel="noopener">LinkedIn</a>` : ''}</td><td data-l="Where">${esc(x.t)}${x.t && x.c ? ', ' : ''}${esc(x.c)}${x.c && tc.has(x.c.toLowerCase()) ? ' <span class="tag hot">In your pipeline</span>' : ''}</td><td data-l="Found in">${x.ph && x.li ? '<span class="tag ok">Both</span>' : x.li ? '<span class="tag">LinkedIn</span>' : '<span class="tag">Phone</span>'}</td><td><div class="row" style="flex-wrap:nowrap"><button class="mini" data-a="budinv" data-i="${gi}">Copy buddy invite</button><button class="mini ghost" data-a="budadd" data-i="${gi}">Add to Network</button></div></td></tr>`;
        })
        .join(
          '',
        )}</tbody></table></div><p class="small">${list.length > 150 ? 'Showing 150 of ' + list.length + '. Search to narrow.' : list.length + ' people.'}</p></div>`
    : '<p class="panel small">Load one or both lists to see who can search with you.</p>'
}`;
};

V.load = () => {
  const st = strength(),
    p = S.profile,
    q = encodeURIComponent((p.name || '') + ' ' + (p.former || ''));
  const uploadNote =
    'For manual imports here, this device reads your file first; in the Claude artifact, the text goes to Claude to sort into fields. Nothing is saved until you press Looks right.';
  return (
    scanPanel() +
    `<div class="row sp" id="story-load" style="align-items:center;margin-bottom:14px"><div><h2>Load your story</h2><p class="lede" style="margin:0">Check every field before you keep it.</p></div><div class="ring" style="--p:${st}" aria-label="Profile ${st}% complete"><b>${st}%</b></div></div>
<p><a class="btn pri" href="${FO_PROMPT}" target="_blank" rel="noopener">Let Fo load my story</a></p>
<p class="note">The button opens a Wajo prompt. Running it shares the documents you give Fo with Wajo.</p>
<p class="small">Or the manual way: paste text, upload a PDF, search Gmail or Drive, talk it through, or search the web for yourself.</p>
${parseBusy || findBusy ? `<p class="panel" role="status"><b>${esc(parseBusy || findBusy)}</b></p>` : ''}${reviewHtml()}
<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr))">
<section class="panel"><h3>1 · LinkedIn</h3><label>Your profile link<input id="pf-linkedin2" data-pf="linkedin" value="${esc(p.linkedin)}" placeholder="https://www.linkedin.com/in/yourname"></label><p class="small" style="margin-top:0">LinkedIn does not let other apps read profiles. Open your profile, choose Resources (or More), then Save to PDF, and drop the PDF here.</p><div class="row" style="margin-bottom:10px">${safeUrl(p.linkedin) ? `<a class="btn mini" href="${esc(safeUrl(p.linkedin))}" target="_blank" rel="noopener">Open my profile</a>` : ''}</div><label>LinkedIn PDF<input type="file" class="rfile" accept=".pdf,application/pdf" aria-describedby="linkedin-upload-note"></label><p class="note" id="linkedin-upload-note">${uploadNote}</p></section>
<section class="panel"><h3>2 · Resume</h3><p class="small" style="margin-top:0">PDF, Word (.docx) or text. On a phone or Mac, the picker also opens iCloud Drive.</p><label>Resume files<input type="file" class="rfile" multiple accept=".pdf,.docx,.doc,.txt,.md,.rtf,.html,application/pdf" aria-describedby="resume-upload-note"></label><p class="note" id="resume-upload-note">${uploadNote}</p></section>
<section class="panel"><h3>3 · Find it for me</h3><p class="small" style="margin-top:0">With your permission, search your connected Gmail or Google Drive for resumes and CVs. Nothing is read until you pick a file. The file you pick is then sent to Claude to sort it into fields.</p><div class="row"><button class="mini pri" data-a="find" data-w="Gmail">Search Gmail</button><button class="mini pri" data-a="find" data-w="Google Drive">Search Google Drive</button></div>${wbc('Here, Gmail and Drive cannot be searched. Upload the file instead, or open Next Gig from its claude.ai link with those connectors on.')}
${FOUND ? `${FOUND.err ? `<p class="small" style="color:var(--acc)">${esc(FOUND.err)}</p>` : ''}<ul class="list">${FOUND.items.map((x, i) => `<li><span><b>${esc(x.title)}</b><br><span class="small">${esc(FOUND.where)} · ${esc(x.sub)}</span></span><button class="mini" data-a="importfound" data-i="${i}">Use this</button></li>`).join('') || (!FOUND.err ? '<li class="small">Nothing found. Try uploading instead.</li>' : '')}</ul>` : ''}</section>
<section class="panel"><h3>4 · Just talk</h3><p class="small" style="margin-top:0">Ten short questions, read aloud. Answer by speaking or typing; it fills your profile as you go. Speaking uses your browser’s or Claude’s speech-to-text service; voice mode says which before you start.</p><button class="pri" data-a="voice" data-k="profile">Start voice mode</button></section>
<section class="panel"><h3>5 · Find yourself online</h3><p class="small" style="margin-top:0">See what a recruiter sees. Paste anything useful into Interview prep.</p><div class="row"><a class="btn mini" target="_blank" rel="noopener" href="https://www.google.com/search?q=${q}">Search the web</a><a class="btn mini" target="_blank" rel="noopener" href="https://www.google.com/search?q=${q}+site%3Alinkedin.com">On LinkedIn</a><a class="btn mini" target="_blank" rel="noopener" href="https://www.google.com/search?q=${q}+speaker+OR+talk+OR+podcast">Talks</a></div></section>
<section class="panel"><h3>6 · Your people</h3><p class="small" style="margin-top:0">Match your phone contacts with your LinkedIn connections to find search buddies and warm intros.</p><a class="btn mini pri" href="#buddies">Open buddy search</a></section>
</div>`
  );
};
