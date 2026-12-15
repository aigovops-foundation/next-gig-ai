/* ---------- forms ---------- */
let lastFocus = null;
dlg.addEventListener('close', () => {
  if (lastFocus && lastFocus.isConnected && lastFocus.focus) lastFocus.focus();
  lastFocus = null;
});
function openForm(title, fields, val, onSave, onDel) {
  dlg.innerHTML = `<form id="frm"><h2 id="dlgt">${esc(title)}</h2><div class="two">${fields
    .map((f) => {
      const v = esc(val[f.k]);
      const id = 'f-' + f.k;
      let c;
      if (f.t === 'select')
        c = `<select id="${id}" name="${f.k}">${f.o.map((o) => `<option ${o === val[f.k] ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
      else if (f.t === 'area') c = `<textarea id="${id}" name="${f.k}">${v}</textarea>`;
      else
        c = `<input id="${id}" name="${f.k}" type="${f.t || 'text'}" value="${v}" ${f.req ? 'required' : ''} ${f.list ? 'list="' + f.list + '"' : ''}>`;
      return `<label style="${f.w ? 'grid-column:1/-1' : ''}">${esc(f.l)}${c}</label>`;
    })
    .join(
      '',
    )}</div><datalist id="srcs">${['Referral', 'Pod lead', 'Company site', 'Recruiter', ...TOOLS.filter((t) => t.st.length).map((t) => t.n)].map((x) => `<option value="${esc(x)}">`).join('')}</datalist><div class="row sp"><div class="row"><button class="pri" type="submit">Save</button><button type="button" id="fcancel">Cancel</button></div>${onDel ? '<button type="button" class="ghost" id="fdel">Delete</button>' : ''}</div></form>`;
  const frm = $('#frm');
  frm.onsubmit = (e) => {
    e.preventDefault();
    const o = {};
    for (const f of fields) o[f.k] = frm.elements[f.k].value.trim();
    onSave(o);
    dlg.close();
    commit();
  };
  $('#fcancel').onclick = () => dlg.close();
  const d = $('#fdel');
  if (d)
    d.onclick = () => {
      if (d.dataset.step === '1') {
        onDel();
        dlg.close();
        commit();
      } else
        arm(
          d,
          'Delete this for good?',
          'It is removed from your pipeline and can’t be brought back.',
          'Delete',
        );
    };
  lastFocus = document.activeElement;
  dlg.showModal();
  const first = frm.querySelector('input,select,textarea');
  if (first) first.focus();
}
// #67: a destructive button asks in a real dialog (announced as an alert dialog), and only an explicit
// press of the named action carries it out. Cancel, Escape or clicking away does nothing.
function arm(b, title, detail, ok) {
  const c = $('#cdlg');
  const back = document.activeElement;
  c.innerHTML = `<form method="dialog"><h2 id="cdlgt" style="font-size:20px">${esc(title)}</h2><p id="cdlgd">${esc(detail)}</p><div class="row"><button value="ok" class="pri" id="cdlg-ok">${esc(ok)}</button><button value="no" id="cdlg-no">Cancel</button></div></form>`;
  c.returnValue = '';
  c.onclose = () => {
    if (c.returnValue === 'ok') {
      const prev = b.dataset.step;
      b.dataset.step = '1';
      b.click();
      if (b.isConnected) {
        if (prev == null) delete b.dataset.step;
        else b.dataset.step = prev;
      }
    } else if (back && back.isConnected) back.focus();
  };
  c.showModal();
  $('#cdlg-no').focus();
}
const JF = [
  { k: 'company', l: 'Company', req: 1 },
  { k: 'role', l: 'Role', req: 1 },
  { k: 'stage', l: 'Stage', t: 'select', o: STAGES },
  { k: 'source', l: 'Source: referral, agent or tool', list: 'srcs' },
  { k: 'next', l: 'Follow-up date', t: 'date' },
  { k: 'nextNote', l: 'Follow-up action' },
  { k: 'pay', l: 'Pay range' },
  { k: 'recruiter', l: 'Recruiter email', t: 'email' },
  { k: 'applied', l: 'Applied on', t: 'date' },
  { k: 'link', l: 'Posting link (https)', t: 'url', w: 1 },
  { k: 'notes', l: 'Notes', t: 'area', w: 1 },
];
const CF = [
  { k: 'name', l: 'Name', req: 1 },
  { k: 'company', l: 'Company' },
  { k: 'how', l: 'How you know them' },
  { k: 'warmth', l: 'Warmth', t: 'select', o: ['New', 'Warm', 'Cold'] },
  { k: 'last', l: 'Last touch', t: 'date' },
  { k: 'next', l: 'Next touch', t: 'date' },
  { k: 'notes', l: 'Notes', t: 'area', w: 1 },
];
const SF = [
  { k: 'name', l: 'Name', req: 1, w: 1 },
  { k: 'kind', l: 'Type', t: 'select', o: ['Skill', 'Certification'] },
  { k: 'status', l: 'Status', t: 'select', o: ['Planned', 'Learning', 'Done'] },
  { k: 'target', l: 'Target date', t: 'date' },
  { k: 'link', l: 'Course or exam link (https)', t: 'url' },
];
const MF = [
  { k: 'name', l: 'Name', req: 1 },
  { k: 'target', l: 'Target role' },
  { k: 'commit', l: "This week's commitment", w: 1 },
];
const crud = (arr, F, title, extra) => (id) => {
  const it = id ? S[arr].find((x) => x.id === id) : null;
  openForm(
    (it ? 'Edit ' : 'Add ') + title,
    F,
    it || Object.assign({}, extra ? extra() : {}),
    (o) => {
      if (it) {
        if (arr === 'jobs' && o.stage === 'Applied' && !it.applied && !o.applied) {
          o.applied = today();
          log('apply');
        }
        Object.assign(it, o);
      } else {
        if (arr === 'jobs' && o.stage !== 'Saved' && !o.applied) {
          o.applied = today();
          if (o.stage === 'Applied') log('apply');
        }
        S[arr].unshift(Object.assign({ id: uid() }, o));
      }
    },
    it
      ? () => {
          S[arr] = S[arr].filter((x) => x !== it);
        }
      : null,
  );
};
const editJob = crud('jobs', JF, 'role', () => ({ stage: 'Saved' }));
const editContact = crud('contacts', CF, 'contact', () => ({ warmth: 'New', next: addDays(today(), 7) }));
const editSkill = crud('skills', SF, 'skill or certification', () => ({ kind: 'Skill', status: 'Planned' }));
function editMember(id) {
  const it = id ? S.pod.members.find((x) => x.id === id) : null;
  openForm(
    (it ? 'Edit ' : 'Add ') + 'pod member',
    MF,
    it || {},
    (o) => {
      if (it) Object.assign(it, o);
      else S.pod.members.push(Object.assign({ id: uid() }, o));
    },
    it
      ? () => {
          S.pod.members = S.pod.members.filter((x) => x !== it);
        }
      : null,
  );
}

/* ---------- export ---------- */
const json = () => JSON.stringify(S, null, 2);
const csv = () => {
  const cols = ['company', 'role', 'stage', 'applied', 'next', 'nextNote', 'source', 'pay', 'link', 'notes'];
  const q = (v) => {
    let t = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
    return '"' + t.replace(/"/g, '""') + '"';
  };
  return [cols.join(','), ...S.jobs.map((j) => cols.map((c) => q(j[c])).join(','))].join('\n');
};
async function download() {
  const name = 'next-gig-backup-' + today() + '.json',
    data = json();
  try {
    const dl =
      window.claude && window.claude.use
        ? await Promise.race([
            window.claude.use('downloads'),
            new Promise((r) => setTimeout(() => r(null), 1500)),
          ])
        : null;
    if (dl) {
      await dl.save({ filename: name, data });
      toast('Backup saved');
      return;
    }
  } catch (e) {}
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('Backup downloaded. If nothing appeared, use Copy backup.');
  } catch (e) {
    copy(data);
  }
}
function restore(txt) {
  const prev = S;
  try {
    const o = JSON.parse(txt);
    if (!o || typeof o !== 'object' || Array.isArray(o) || !Array.isArray(o.jobs)) throw 0;
    const n = fix(o);
    n.sample = false;
    S = n;
    for (const k of Object.keys(V)) V[k]();
  } catch (e) {
    S = prev;
    toast('That does not look like a Next Gig backup. Nothing was changed.', true);
    return;
  }
  commit();
  toast('Backup restored');
}
