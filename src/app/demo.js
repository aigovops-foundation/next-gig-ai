/* ---------- sample walkthrough ----------
   A guided tour that follows Jordan, a made-up job seeker, through the app. Jordan's data lives only in
   memory. While the tour runs, the member's own state, library and buddy lists are set aside untouched
   (REAL, REAL_LIB, REAL_BUD); save(), libSave(), libDel() and budSave() write nothing; and actions that
   touch the member's saved data, their accounts or the outside world are blocked (DEMO_BLOCK, toWajo,
   file inputs). Exit or a reload removes the sample. tests/privacy.mjs checks all of this. */
let DEMO = null,
  REAL = null,
  REAL_LIB = null,
  REAL_BUD = null;
const realS = () => (DEMO ? REAL : S);
const TOUR = [
  {
    go: 'reflect',
    t: 'Where am I',
    d: 'Jordan starts with ten honest minutes: a feelings check-in, values, what Jordan enjoys and one sentence on what is next. In your own copy this check-in is private and is never put into a Claude prompt.',
  },
  {
    go: 'start',
    t: 'Load my story',
    d: 'Jordan dropped in a resume and the app filled in the profile, which Jordan then checked line by line. Uploads and Gmail or Drive search are off in the walkthrough; use them in your own copy.',
  },
  {
    go: 'today',
    t: 'Today',
    d: 'Today lists what is due: follow-ups, people to thank and this week’s goals. Try +1 on a goal. Nothing you do here is saved.',
  },
  {
    go: 'pipeline',
    t: 'Pipeline',
    d: 'Seven roles, from Saved to Closed. Move a card with the arrows. Northwind AI, where a former teammate referred Jordan, has made an offer.',
  },
  {
    go: 'interview',
    t: 'Prep',
    d: 'In your own copy, the interview agent writes questions and draft answers only from the documents you tick, here a sample resume. Answers worth keeping go to the answer bank. Claude features are off in the walkthrough.',
  },
  {
    go: 'coffee',
    t: 'Coffee asks',
    d: 'Ten minutes of wisdom for a coffee. Grace said yes and shared one piece of advice. Sam is next on the list.',
  },
  {
    go: 'pipeline',
    t: 'Hired',
    d: 'Tap Mark hired on the Northwind AI card, or press Next and the walkthrough does it for you.',
    hire: 1,
  },
  {
    go: 'pod',
    t: 'Give back',
    d: 'Jordan thanks the pod and stays 30 days as a referrer. Sharing the story and the Hired card are off here, because Jordan is not a real person and this is not a real result.',
  },
];
const DEMO_BLOCK = {
  afclear: 1,
  foplay: 1,
  foimport: 1,
  fosend: 1,
  fogo: 1,
  foget: 1,
  focall: 1,
  mailscan: 1,
  mailapply: 1,
  afcopy: 1,
  tufo: 1,
  vfnew: 1,
  vfskip: 1,
  vfsave: 1,
  vfopen: 1,
  vfonly: 1,
  vfclose: 1,
  vfdetach: 1,
  auto: 1,
  runiv: 1,
  fbiv: 1,
  tailor: 1,
  importfound: 1,
  applyparse: 1,
  voice: 1,
  export: 1,
  bankadd: 1,
  bankpaste: 1,
  copyjson: 1,
  copycsv: 1,
  importtxt: 1,
  clear: 1,
  wipelocal: 1,
  pulllocal: 1,
  storyshare: 1,
  card: 1,
  copystory: 1,
  cfpost: 1,
  cfwajo: 1,
  auwajo: 1,
  find: 1,
};
const DEMO_OFF =
  'That is off in the sample walkthrough: it saves nothing and sends nothing to Claude or anyone else. Exit it to use your own data.';
const DEMO_CV =
  'Jordan (sample person, not real)\nSenior engineering manager, cloud platforms and developer tools, 14 years.\n- Led a 40-person platform team through a cloud migration.\n- Cut release time from two days to four hours.\n- Shipped an internal LLM assistant used by 2,000 engineers.\nSkills: Python, LLM apps, RAG, evaluation, agent frameworks.\nCertification: AWS Certified AI Practitioner.';
function demoState() {
  const d = fix(sample()),
    t = today();
  d.sample = false;
  d.reflect = Object.assign(d.reflect, {
    checks: [
      {
        id: uid(),
        d: addDays(t, -14),
        feel: 2,
        energy: 2,
        runway: '7',
        note: 'Two weeks since the layoff. Angry, then tired.',
      },
      { id: uid(), d: t, feel: 4, energy: 4, runway: '6', note: 'A plan and a pod help.' },
    ],
    values: RVALS.slice(0, 3),
    best: 'Getting the first customer team live on the LLM assistant.',
    more: 'Working with customers',
    done: 'Status reporting',
    next: 'Next I want to put AI to work alongside customer teams, remote or in Seattle, because I do my best work close to real users.',
  });
  const nw = d.jobs.find((j) => j.company === 'Northwind AI');
  if (nw) {
    nw.stage = 'Offer';
    nw.nextNote = 'Offer call: check Levels.fyi, set a floor, counter once';
    nw.notes = 'Panel went well. Offer came in at the top of the posted range.';
  }
  d.bank = [
    {
      q: 'Tell me about a time you rolled out AI to a skeptical team.',
      a: 'Our 2,000-engineer assistant started with one team. I set an evaluation bar with them, shipped weekly and showed the numbers.',
      d: addDays(t, -4),
    },
  ];
  return d;
}
function enterDemo() {
  if (DEMO) return true;
  if (autoBusy || ivBusy || tailBusy || parseBusy || findBusy) {
    toast('Wait for the Claude step that is running to finish, then start the walkthrough.');
    return false;
  }
  if (mode === 'cloud' && stT) {
    clearTimeout(stT);
    stT = null;
    cloudWrite();
  }
  gStop();
  REAL = S;
  REAL_LIB = LIB;
  REAL_BUD = BUD;
  S = demoState();
  LIB = [{ id: uid(), name: 'Jordan resume (sample)', text: DEMO_CV, ok: true, d: today() }];
  BUD = { ph: [], li: [], at: 0 };
  PARSE = null;
  PQ = [];
  FOUND = null;
  DEMO = { i: 0 };
  return true;
}
function exitDemo() {
  if (!DEMO) return;
  gStop();
  PARSE = null;
  PQ = [];
  FOUND = null;
  S = REAL;
  LIB = REAL_LIB;
  BUD = REAL_BUD;
  DEMO = null;
  REAL = REAL_LIB = REAL_BUD = null;
  if (location.hash === '#start') render();
  else location.hash = 'start';
  toast('Sample removed. You are back to your own data.');
}
function tourGo() {
  const g = TOUR[DEMO.i].go;
  if (location.hash.slice(1) === g) {
    render();
    window.scrollTo(0, 0);
  } else location.hash = g;
}
function demoBar() {
  if (!DEMO) return '';
  let st = TOUR[DEMO.i];
  if (st.hire && view === (TOUR[DEMO.i + 1] || {}).go && S.jobs.some((j) => j.hired)) {
    DEMO.i++;
    st = TOUR[DEMO.i];
  }
  const n = TOUR.length,
    i = DEMO.i,
    here = view === st.go;
  return `<section class="panel" role="region" aria-label="Sample walkthrough" style="margin-bottom:16px;border:2px solid var(--acc)"><p class="small" style="margin:0"><b>Sample walkthrough.</b> Jordan is a made-up job seeker, and these are made-up entries. Nothing you do here is saved, and your own data is set aside untouched until you exit.</p>${here ? `<h3 style="margin:8px 0 4px">Step ${i + 1} of ${n}: ${esc(st.t)}</h3><p style="margin:0 0 10px">${esc(st.d)}</p>` : `<p style="margin:8px 0 10px">You stepped off the tour. Step ${i + 1} of ${n} is ${esc(st.t)}.</p>`}<div class="row">${here ? `<button class="mini" data-a="tourback" ${i ? '' : 'disabled'}>Back</button><button class="mini pri" data-a="tournext">${i === n - 1 ? 'Finish and remove the sample' : 'Next'}</button>` : `<button class="mini pri" data-a="tourgo">Back to step ${i + 1}</button>`}<button class="mini ghost" data-a="demoexit">Exit and remove the sample</button></div></section>`;
}
function demoRoute() {
  if (location.hash === '#demo' && enterDemo()) {
    DEMO.i = 0;
    history.replaceState(null, '', '#' + TOUR[0].go);
  }
}
window.addEventListener('hashchange', demoRoute);
queueMicrotask(() => {
  if (location.hash === '#demo') {
    demoRoute();
    render();
  }
});

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Copied');
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {}
    ta.remove();
    toast(ok ? 'Copied' : 'Select the text and copy it');
  }
}

function dueTag(d) {
  if (!d) return '';
  const t = today();
  const cls = d < t ? 'due late' : d === t ? 'due late' : 'due';
  const w = d < t ? 'Overdue · ' + fmt(d) : d === t ? 'Today' : fmt(d);
  return `<span class="${cls}">${esc(w)}</span>`;
}
