{
  const FO_PROMPT = 'https://wajo.ai/f/7f35d52f55714fa3da83a9e33949d9e2';
  const WAJO_OFFER = new Date() < new Date(2027, 0, 1);
  const WAJO = WAJO_OFFER
      ? 'https://wajo.ai/join?code=2PJDTPDF&utm_source=referral&utm_medium=invite_link&wajo_invite=personal'
      : 'https://wajo.ai',
    WAJO_NOTE =
      'Disclosure: this is Bob Rapp’s referral link. US only. You get $10 credit after verifying a US phone or card, and Bob gets $10 when you make a first purchase of $15 or more. Invites are limited. Offer ends Jan 1, 2027.',
    APP_URL = 'https://claude.ai/artifact/PzsngAF1gBUDjMAAe1yE81';
  const KEY = 'aigovops-nextgig-v1',
    LIBKEY = 'aigovops-nextgig-lib-v1';
  const STAGES = ['Saved', 'Applied', 'Screen', 'Interview', 'Offer', 'Closed'];
  const NAVMAIN = [
      ['start', 'Get started'],
      ['today', 'Today'],
      ['pipeline', 'Pipeline'],
      ['interview', 'Prep'],
      ['profile', 'Me'],
    ],
    NAVMORE = [
      'guide',
      'reflect',
      'plan',
      'roles',
      'network',
      'buddies',
      'coffee',
      'skills',
      'pod',
      'tools',
      'scams',
      'pay',
      'data',
      'autogig',
      'built',
    ];
  const VIEWS = [
    ['start', 'Get started'],
    ['guide', 'A call with Fo'],
    ['reflect', 'Where am I'],
    ['load', 'Load my story'],
    ['journey', 'Step by step'],
    ['today', 'Today'],
    ['plan', '90-day plan'],
    ['roles', 'AI roles'],
    ['pipeline', 'Pipeline'],
    ['network', 'Network'],
    ['buddies', 'Buddy search'],
    ['coffee', 'Coffee asks'],
    ['skills', 'Skills & certs'],
    ['profile', 'Profile'],
    ['interview', 'Interview prep'],
    ['pod', 'Pod'],
    ['tools', 'Tools'],
    ['setup', 'Pick your tools'],
    ['data', 'Your data'],
    ['scams', 'Spot a job scam'],
    ['pay', 'What does it pay?'],
    ['autogig', 'Automate with Fo'],
    ['built', 'How I built this'],
  ];
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => ymd(new Date());
  const addDays = (s, n) => {
    const p = s.split('-').map(Number);
    return ymd(new Date(p[0], p[1] - 1, p[2] + n));
  };
  const weekStart = () => {
    const d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return ymd(d);
  };
  const esc = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const uid = () => Math.random().toString(36).slice(2, 10);
  const fmt = (s) => {
    if (!s) return '';
    const p = s.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };
  const safeUrl = (u) => (/^https:\/\//i.test(u || '') ? u : '');

  /*{{content:career-guidance}}*/
  function sample() {
    const t = today(),
      a = (n) => addDays(t, n);
    return {
      v: 1,
      sample: true,
      auto: null,
      story: {},
      coffee: {
        q: 'How would you move from engineering management into forward deployed work?',
        spot: 'Fremont Coffee',
      },
      mentors: [
        {
          id: uid(),
          name: 'Grace Kim',
          role: 'Director of Applied AI, Tailspin Robotics',
          where: 'Former colleague',
          status: 'Met',
          met: a(-3),
          asked: a(-6),
          wisdom: 'Show a working demo before you show a resume.',
        },
        {
          id: uid(),
          name: 'Sam Patel',
          role: 'Head of AI Risk, Woodgrove',
          where: 'AIGovOps meetup',
          status: 'Idea',
        },
      ],
      signups: {},
      tooluse: {},
      journey: {},
      bank: [],
      ivsrc: { profile: 1, pipeline: 1, skills: 1, bank: 0 },
      iv: [],
      profile: {
        name: 'Jordan',
        former: 'Senior engineering manager',
        target: 'Forward deployed engineer',
        years: '14',
        domain: 'cloud platforms and developer tools',
        wins: 'Led a 40-person platform team through a cloud migration\nCut release time from two days to four hours\nShipped an internal LLM assistant used by 2,000 engineers',
        ai: 'LLM apps, RAG, evaluation, Python, agent frameworks',
        certs: 'AWS Certified AI Practitioner',
        want: 'hands-on AI deployment work with customers',
        email: '',
        community: 'AIGovOps Foundation',
        communityUrl: '',
      },
      goals: { apply: 5, conv: 5, learn: 4 },
      jobs: [
        {
          id: uid(),
          company: 'Northwind AI',
          role: 'Forward Deployed Engineer',
          stage: 'Interview',
          applied: a(-12),
          next: a(1),
          nextNote: 'Panel interview: prep the system design story',
          source: 'Referral from Priya',
          pay: '$185k–220k',
          link: '',
          notes: '',
        },
        {
          id: uid(),
          company: 'Contoso Health',
          role: 'AI Governance Lead',
          stage: 'Screen',
          applied: a(-6),
          next: a(2),
          nextNote: 'Recruiter call',
          source: 'Pod lead',
          pay: '',
          link: '',
          notes: '',
        },
        {
          id: uid(),
          company: 'Fabrikam Bank',
          role: 'AI Assurance Manager',
          stage: 'Applied',
          applied: a(-3),
          next: a(4),
          nextNote: 'Follow up with hiring manager',
          source: 'LinkedIn',
          pay: '$160k–190k',
          link: '',
          notes: '',
        },
        {
          id: uid(),
          company: 'Tailspin Robotics',
          role: 'Solutions Architect, GenAI',
          stage: 'Applied',
          applied: a(-1),
          next: '',
          nextNote: '',
          source: 'Company site',
          pay: '',
          link: '',
          notes: '',
        },
        {
          id: uid(),
          company: 'Lumen Labs',
          role: 'Applied AI Engineer',
          stage: 'Saved',
          applied: '',
          next: t,
          nextNote: 'Tailor resume and apply',
          source: 'AI job agent',
          pay: '',
          link: '',
          notes: '',
        },
        {
          id: uid(),
          company: 'Adatum Retail',
          role: 'Data Scientist, Personalization',
          stage: 'Saved',
          applied: '',
          next: '',
          nextNote: '',
          source: 'Wellfound',
          pay: '',
          link: '',
          notes: '',
        },
        {
          id: uid(),
          company: 'Woodgrove Insurance',
          role: 'Responsible AI Program Manager',
          stage: 'Closed',
          applied: a(-30),
          next: '',
          nextNote: '',
          source: 'LinkedIn',
          pay: '',
          link: '',
          notes: 'Filled internally. Asked to stay in touch.',
        },
      ],
      contacts: [
        {
          id: uid(),
          name: 'Priya Shah',
          company: 'Northwind AI',
          how: 'Former teammate',
          warmth: 'Warm',
          last: a(-5),
          next: a(9),
          notes: 'Referred me. Send thanks after the panel.',
        },
        {
          id: uid(),
          name: 'Marcus Lee',
          company: 'Contoso Health',
          how: 'AIGovOps meetup',
          warmth: 'Warm',
          last: a(-15),
          next: a(-1),
          notes: 'Offered an intro to their CISO.',
        },
        {
          id: uid(),
          name: 'Dana Ortiz',
          company: 'Fabrikam Bank',
          how: 'Recruiter, inbound',
          warmth: 'New',
          last: a(-3),
          next: a(3),
          notes: '',
        },
        {
          id: uid(),
          name: 'Elena Rossi',
          company: 'Former employer',
          how: 'Former manager, reference',
          warmth: 'Warm',
          last: a(-20),
          next: a(10),
          notes: 'Ready to be a reference.',
        },
      ],
      skills: [
        {
          id: uid(),
          name: 'RAG and retrieval evaluation',
          kind: 'Skill',
          status: 'Learning',
          target: a(14),
          link: '',
        },
        { id: uid(), name: 'NIST AI RMF', kind: 'Skill', status: 'Learning', target: a(21), link: '' },
        { id: uid(), name: 'Python data pipelines', kind: 'Skill', status: 'Done', target: '', link: '' },
        {
          id: uid(),
          name: 'IAPP AIGP',
          kind: 'Certification',
          status: 'Learning',
          target: a(45),
          link: 'https://iapp.org/certify/aigp/',
        },
        {
          id: uid(),
          name: 'AWS Certified AI Practitioner',
          kind: 'Certification',
          status: 'Done',
          target: '',
          link: '',
        },
        {
          id: uid(),
          name: 'Microsoft Azure AI Engineer Associate (AI-102)',
          kind: 'Certification',
          status: 'Planned',
          target: a(75),
          link: '',
        },
      ],
      plan: { d0a: 1, d0b: 1, d0c: 1, d0d: 1, d0e: 1, d0f: 1, d1a: 1 },
      pod: {
        name: 'Thursday pod',
        cadence: 'Thursdays, 8:00 AM, 45 minutes',
        members: [
          {
            id: uid(),
            name: 'Jordan (you)',
            target: 'Forward deployed engineer',
            commit: '5 applications and 1 mock interview',
          },
          { id: uid(), name: 'Avery', target: 'AI governance lead', commit: 'Finish AIGP module 3' },
          { id: uid(), name: 'Sam', target: 'Data scientist', commit: 'Publish a portfolio notebook' },
          { id: uid(), name: 'Riley', target: 'AI product manager', commit: '3 coffee chats' },
        ],
        checkins: [
          {
            id: uid(),
            d: a(-7),
            did: '4 applications, 6 conversations, AIGP module 2',
            next: 'Panel prep, 5 applications',
            help: 'Mock system-design interview',
          },
        ],
      },
      wins: [
        { id: uid(), d: a(-2), who: 'Avery', text: 'Got a referral into a Fortune 100 AI risk team' },
        { id: uid(), d: a(-6), who: 'Jordan', text: 'Passed the Northwind AI technical screen' },
      ],
      log: [
        { d: t, k: 'apply' },
        { d: t, k: 'apply' },
        { d: t, k: 'conv' },
        { d: t, k: 'conv' },
        { d: t, k: 'conv' },
        { d: t, k: 'learn' },
      ],
    };
  }

  const TUKEYS = [
    'name',
    'email',
    'phone',
    'location',
    'linkedin',
    'target',
    'current',
    'years',
    'industries',
    'certs',
    'want',
    'auth',
    'sponsor',
    'workplace',
    'jobtypes',
    'relocate',
    'salary',
    'start',
    'links',
    'rate',
    'hours',
  ];
  const TUOV = TUKEYS.filter((k) => k !== 'email');
  function blank() {
    return {
      v: 1,
      sample: false,
      kit: {
        fullname: '',
        phone: '',
        auth: '',
        sponsor: '',
        workplace: '',
        relocate: '',
        salary: '',
        start: '',
        links: '',
        rate: '',
        hours: '',
        jobtypes: '',
      },
      reflect: { checks: [], values: [], likes: [], best: '', more: '', done: '', next: '' },
      parsed: null,
      auto: null,
      story: {},
      mentors: [],
      coffee: { q: '', spot: '' },
      signups: {},
      tooluse: {},
      fo: { daily: false, cid: '' },
      journey: {},
      bank: [],
      ivsrc: { profile: 1, pipeline: 1, skills: 1, bank: 0 },
      iv: [],
      profile: {
        email: '',
        linkedin: '',
        city: '',
        name: '',
        former: '',
        target: '',
        years: '',
        domain: '',
        wins: '',
        ai: '',
        certs: '',
        want: '',
        community: 'AIGovOps Foundation',
        communityUrl: '',
      },
      goals: { apply: 5, conv: 5, learn: 4 },
      jobs: [],
      contacts: [],
      skills: [],
      plan: {},
      pod: { name: '', cadence: '', members: [], checkins: [] },
      wins: [],
      log: [],
      guide: { at: '' },
    };
  }

  const IDRE = /^[a-z0-9]{1,16}$/;
  const cleanList = (a) =>
    (Array.isArray(a) ? a : [])
      .filter((x) => x && typeof x === 'object' && !Array.isArray(x))
      .map((x) => {
        if (typeof x.id !== 'string' || !IDRE.test(x.id)) x.id = uid();
        for (const k in x)
          if (x[k] != null && typeof x[k] === 'object' && k !== 'sources') x[k] = String(x[k]);
        return x;
      });
  const RVALS = [
    'Security',
    'Pay',
    'Learning',
    'Impact',
    'Autonomy',
    'Flexibility',
    'Balance',
    'Creativity',
    'Helping people',
    'Great team',
    'Recognition',
    'Leadership',
    'Mission',
    'Stability',
    'Adventure',
    'Expertise',
  ];
  const RLIKES = [
    ['people', 'People: teaching, advising, leading, selling'],
    ['data', 'Data: analysing, finding patterns, measuring'],
    ['things', 'Things: building, fixing, shipping systems'],
    ['ideas', 'Ideas: designing, writing, strategy'],
  ];
  function fix(s) {
    const b = blank();
    if (!s || typeof s !== 'object' || Array.isArray(s)) return b;
    for (const k in b) if (s[k] == null) s[k] = b[k];
    s.profile = Object.assign(b.profile, s.profile);
    s.goals = Object.assign(b.goals, s.goals);
    s.pod = Object.assign(b.pod, s.pod);
    s.ivsrc = Object.assign(b.ivsrc, s.ivsrc);
    {
      const K = b.kit,
        k = s.kit && typeof s.kit === 'object' && !Array.isArray(s.kit) ? s.kit : {};
      for (const f in K) K[f] = typeof k[f] === 'string' ? k[f].slice(0, 300) : '';
      s.kit = K;
    }
    {
      const r = s.reflect && typeof s.reflect === 'object' && !Array.isArray(s.reflect) ? s.reflect : {};
      const R = b.reflect;
      for (const k of ['best', 'more', 'done', 'next'])
        R[k] = typeof r[k] === 'string' ? r[k].slice(0, 4000) : '';
      R.values = (Array.isArray(r.values) ? r.values : []).filter((v) => RVALS.includes(v)).slice(0, 5);
      R.likes = (Array.isArray(r.likes) ? r.likes : []).filter((v) => RLIKES.some((x) => x[0] === v));
      R.checks = cleanList(r.checks)
        .map((c) => ({
          id: c.id,
          d: /^\d{4}-\d\d-\d\d$/.test(c.d) ? c.d : today(),
          feel: Math.max(1, Math.min(5, +c.feel || 3)),
          energy: Math.max(1, Math.min(5, +c.energy || 3)),
          runway: String(c.runway || '').slice(0, 20),
          note: String(c.note || '').slice(0, 2000),
        }))
        .slice(0, 104);
      s.reflect = R;
    }
    {
      const t = s.tooluse && typeof s.tooluse === 'object' && !Array.isArray(s.tooluse) ? s.tooluse : {},
        o = {};
      for (const x of TOOLS) {
        const u = Object.prototype.hasOwnProperty.call(t, x.n) ? t[x.n] : null;
        if (!u || typeof u !== 'object' || Array.isArray(u)) continue;
        const v = u.ov && typeof u.ov === 'object' && !Array.isArray(u.ov) ? u.ov : {},
          ov = {};
        for (const k of TUOV) if (typeof v[k] === 'string' && v[k].trim()) ov[k] = v[k].slice(0, 300);
        o[x.n] = {
          use: u.use === 'yes' || u.use === 'no' ? u.use : '',
          how: u.how === 'paste' ? 'paste' : 'saved',
          ov,
        };
      }
      s.tooluse = o;
    }
    {
      const f = s.fo && typeof s.fo === 'object' && !Array.isArray(s.fo) ? s.fo : {};
      s.fo = {
        daily: f.daily === true,
        cid: typeof f.cid === 'string' && /^[A-Za-z0-9_.:-]{1,200}$/.test(f.cid) ? f.cid : '',
      };
    }
    if (!s.coffee || typeof s.coffee !== 'object') s.coffee = { q: '', spot: '' };
    for (const k of ['jobs', 'contacts', 'skills', 'wins', 'log', 'bank', 'iv', 'mentors'])
      if (!Array.isArray(s[k])) s[k] = [];
    for (const k of ['jobs', 'contacts', 'skills', 'wins', 'mentors', 'bank']) s[k] = cleanList(s[k]);
    s.pod.members = cleanList(s.pod.members);
    s.pod.checkins = cleanList(s.pod.checkins);
    s.iv = cleanList(s.iv).map((x) => ({
      q: String(x.q || ''),
      category: String(x.category || ''),
      answer: String(x.answer || ''),
      sources: Array.isArray(x.sources) ? x.sources.map(String) : [],
      gaps: String(x.gaps || ''),
      fb: x.fb ? String(x.fb) : '',
    }));
    for (const k in s.profile) s.profile[k] = String(s.profile[k] ?? '');
    for (const x of s.jobs) if (!STAGES.includes(x.stage)) x.stage = 'Saved';
    if (s.auto && !Array.isArray(s.auto.items)) s.auto = null;
    if (s.auto) s.auto.items = cleanList(s.auto.items);
    {
      const g = s.guide;
      s.guide = {
        at: g && typeof g === 'object' && typeof g.at === 'string' && /^[a-z]{2,12}$/.test(g.at) ? g.at : '',
      };
    }
    return s;
  }
  const cleanLib = (a) =>
    cleanList(a).map((d) => ({
      id: d.id,
      name: String(d.name || 'Document').slice(0, 120),
      text: String(d.text || '').slice(0, 60000),
      ok: !!d.ok,
      d: String(d.d || ''),
    }));
  let S;
  try {
    S = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch (e) {
    S = null;
  }
  S = S ? fix(S) : blank();
  const LOCAL_HAS = S.jobs.length > 0 || !!S.profile.name;
  let storeOk = true,
    mode = 'local',
    DOC = null,
    DBC = null,
    ME = null,
    LIB = [];
  try {
    LIB = cleanLib(JSON.parse(localStorage.getItem(LIBKEY) || '[]'));
  } catch (e) {
    LIB = [];
  }
  let wBusy = false,
    wAgain = false,
    stT;
  // Signed-in saves wait 500 ms; if the page is hidden or closed first, write now (issue #50).
  function flushCloud() {
    if (mode !== 'cloud' || !DOC) return;
    const pending = !!stT || wAgain;
    if (stT) {
      clearTimeout(stT);
      stT = null;
    }
    if (!pending) return;
    if (!wBusy) {
      cloudWrite();
      return;
    }
    // A write is still in flight: send the newest snapshot now so it is not left waiting on a page that may be closing, and keep wAgain so it is written again (last) if the page lives on.
    wAgain = true;
    if (!fileOnly()) DOC.set({ json: JSON.stringify(realS()), at: Date.now() }).catch(() => {});
  }
  window.addEventListener('pagehide', () => flushCloud());
  async function cloudWrite() {
    if (fileOnly()) return;
    if (wBusy) {
      wAgain = true;
      return;
    }
    wBusy = true;
    try {
      await DOC.set({ json: JSON.stringify(realS()), at: Date.now() });
      storeOk = true;
    } catch (e) {
      storeOk = false;
      toast('Could not save to your account. Copy a backup.');
    }
    wBusy = false;
    if (wAgain) {
      wAgain = false;
      cloudWrite();
    }
  }
  function save() {
    if (DEMO) return;
    if (S.log.length > 400) S.log = S.log.slice(-400);
    if (fileOnly()) {
      fileDirty();
      return;
    }
    if (FILE) fileDirty();
    if (mode === 'cloud') {
      clearTimeout(stT);
      stT = setTimeout(() => {
        stT = null;
        cloudWrite();
      }, 500);
      return;
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
      if (!storeOk) {
        storeOk = true;
        const b = document.getElementById('storebar');
        if (b) b.remove();
      }
      askPersist();
    } catch (e) {
      storeFail();
    }
  }
  // Saving to this browser failed (usually out of room): say so once, and keep a banner up until a save works (issue #51).
  function storeFail() {
    const was = storeOk;
    storeOk = false;
    if (was) {
      setTimeout(() => {
        if (!storeOk)
          toast(
            'This browser could not save your last change. It may be out of room. Download a backup now.',
          );
      }, 0);
      if (!document.getElementById('storebar')) main.insertAdjacentHTML('afterbegin', storeBar());
    }
  }
  function storeBar() {
    return storeOk || mode !== 'local' || DEMO
      ? ''
      : `<section class="panel" id="storebar" role="alert" style="margin-bottom:16px;border:2px solid var(--acc)"><p style="margin:0"><b>This browser is not saving your changes.</b> It may be out of room. Download a backup, or save your data file, before you close this page.</p><div class="row" style="margin-top:8px"><button class="mini pri" data-a="export">Download backup</button><button class="mini" data-a="vfsave">Save my data file</button></div></section>`;
  }
  function libSave(it) {
    if (DEMO) return;
    if (fileOnly()) {
      fileDirty();
      return;
    }
    if (FILE) fileDirty();
    if (mode === 'cloud') {
      DBC.doc('lib_' + it.id)
        .set({ json: JSON.stringify(it) })
        .catch(() => toast('Could not save that document'));
      return;
    }
    try {
      localStorage.setItem(LIBKEY, JSON.stringify(LIB));
      askPersist();
    } catch (e) {
      toast('This browser is out of room for documents');
    }
  }
  function libDel(id) {
    if (DEMO) return;
    if (fileOnly()) {
      fileDirty();
      return;
    }
    if (FILE) fileDirty();
    if (mode === 'cloud') {
      DBC.doc('lib_' + id)
        .delete()
        .catch(() => {});
      return;
    }
    try {
      localStorage.setItem(LIBKEY, JSON.stringify(LIB));
    } catch (e) {}
  }
  function wbc(t) {
    return window.claude && window.claude.use
      ? ''
      : `<p class="small wbc" style="margin:6px 0"><span class="tag">Works best in Claude</span> ${t}</p>`;
  }
  const caps = {};
  function cap(n) {
    if (!(n in caps))
      caps[n] =
        window.claude && window.claude.use
          ? Promise.race([
              Promise.resolve(window.claude.use(n)).catch(() => null),
              new Promise((r) => setTimeout(() => r(null), 15000)),
            ])
          : Promise.resolve(null);
    return caps[n];
  }
  function setAcct(t) {
    const el = document.getElementById('acct');
    if (el) el.textContent = t;
  }
  const $ = (s) => document.querySelector(s);
  const main = $('#main'),
    dlg = $('#dlg');
  let tt; // #67: a message that reports a failure is announced at once (role=alert) and stays longer.
  const TOAST_ERR =
    /^(could ?n[o’']t|can[’']t|cannot|this browser cannot|something went wrong|nothing to copy|.{0,60}\b(failed|not available|is full|out of room|too (large|big|short)|could not be read|does not look like|larger than|no text found)\b)/i;
  function toast(m, isErr) {
    const t = $('#toast'),
      err = isErr === true || (isErr !== false && TOAST_ERR.test(String(m)));
    t.setAttribute('role', err ? 'alert' : 'status');
    t.setAttribute('aria-live', err ? 'assertive' : 'polite');
    t.classList.toggle('err', err);
    t.textContent = m;
    t.classList.add('on');
    clearTimeout(tt);
    tt = setTimeout(() => t.classList.remove('on'), err ? 6000 : 2400);
  }
  function log(k) {
    S.log.push({ d: today(), k });
  }
  const weekCount = (k) => {
    const w = weekStart();
    return S.log.filter((x) => x.k === k && x.d >= w).length;
  };

  /*{{module:demo}}*/
  /*{{module:views}}*/
  /*{{module:offline}}*/
  /*{{module:filescan}}*/
  /*{{module:parse}}*/
  /*{{module:connectors}}*/
  /*{{module:voice}}*/
  /*{{module:buddies}}*/
  /*{{module:autopilot}}*/
  /*{{module:hired}}*/
  /*{{module:coffee}}*/
  /*{{module:forms}}*/
  /*{{module:datafile}}*/
  /* ---------- routing & events ---------- */
  let view = 'today';
  let moreOpen = false;
  // Phone tab-bar icons (Lucide shapes, ISC licence), drawn inline so nothing is fetched.
  const svgI = (d) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICO = {
    today: svgI(
      '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4"/>',
    ),
    pipeline: svgI(
      '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    ),
    interview: svgI('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'),
    profile: svgI('<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>'),
    more: svgI(
      '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    ),
  };
  // Colour theme: match the device, or force light or dark. Kept in this browser only.
  const THEMES = [
    [
      '',
      'match device',
      svgI('<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>'),
    ],
    [
      'light',
      'light',
      svgI(
        '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
      ),
    ],
    ['dark', 'dark', svgI('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>')],
  ];
  function paintTheme() {
    const cur = document.documentElement.dataset.theme || '',
      t = THEMES.find((x) => x[0] === cur) || THEMES[0],
      b = document.getElementById('themetog');
    if (b) {
      b.innerHTML = t[2];
      b.setAttribute('aria-label', 'Colour theme: ' + t[1]);
      b.title = 'Colour theme: ' + t[1];
    }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('#themetog');
    if (!b) return;
    const cur = document.documentElement.dataset.theme || '',
      nx = THEMES[(THEMES.findIndex((x) => x[0] === cur) + 1) % THEMES.length][0];
    if (nx) document.documentElement.dataset.theme = nx;
    else delete document.documentElement.dataset.theme;
    try {
      nx ? localStorage.setItem('ng-theme', nx) : localStorage.removeItem('ng-theme');
    } catch (_) {}
    paintTheme();
  });
  paintTheme();
  function render() {
    let h = location.hash.slice(1);
    if (h === 'load' || h === 'journey') h = 'start';
    // Redrawing Get started must not fold More ways to start while someone is using it.
    const moreWays = $('#frmore')?.open;
    view =
      Object.prototype.hasOwnProperty.call(V, h) && typeof V[h] === 'function'
        ? h
        : S.jobs.length
          ? 'today'
          : 'start';
    const lab = (k) => (VIEWS.find((v) => v[0] === k) || [k, k])[1],
      inMore = NAVMORE.includes(view);
    $('#nav').innerHTML =
      NAVMAIN.map(([k, l]) => `<a href="#${k}" ${k === view ? 'aria-current="page"' : ''}>${l}</a>`).join(
        '',
      ) +
      `<a href="#" id="moretog" role="button" aria-expanded="${moreOpen || inMore}" ${inMore ? 'aria-current="page"' : ''}>More${inMore ? ': ' + lab(view) : ''}</a>`;
    $('#more').className = 'morerow' + (moreOpen || inMore ? ' on' : '');
    $('#more').innerHTML = NAVMORE.map(
      (k) => `<a href="#${k}" ${k === view ? 'aria-current="page"' : ''}>${lab(k)}</a>`,
    ).join('');
    $('#bnav').innerHTML =
      NAVMAIN.filter(([k]) => k !== 'start')
        .map(
          ([k, l]) =>
            `<a href="#${k}" ${k === view ? 'aria-current="page"' : ''}>${ICO[k] || ''}<span>${l}</span></a>`,
        )
        .join('') +
      `<button id="sheettog" ${inMore || view === 'start' ? 'aria-current="page"' : ''} aria-expanded="false">${ICO.more}<span>More</span></button>`;
    $('#sheet').innerHTML = ['start', ...NAVMORE].map((k) => `<a href="#${k}">${lab(k)}</a>`).join('');
    $('#sheet').classList.remove('on');
    main.innerHTML = demoBar() + fileBar() + storeBar() + V[view]();
    if (moreWays && $('#frmore')) $('#frmore').open = true;
    if (view === 'profile') renderGen();
    if (view === 'guide') gAfter();
    if (view === 'load' || view === 'buddies') {
    }
    if (view === 'network') renderTpl();
    if (view === 'pipeline' || view === 'journey') {
    }
    const cur = $('#nav [aria-current]');
    if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function renderTpl() {
    const o = $('#tplout');
    if (o) o.textContent = fillTpl(+$('#tpl').value, $('#tplc').value);
  }
  function commit() {
    save();
    render();
  }
  window.addEventListener('hashchange', () => {
    render();
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });

  document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('a[data-af]')) {
      e.preventDefault();
      toast('Drag this button to your bookmarks bar, then click the bookmark on a sign-up page.');
    }
  });
  document.addEventListener('click', (e) => {
    if (e.target.id === 'moretog') {
      e.preventDefault();
      moreOpen = !moreOpen;
      $('#more').classList.toggle('on', moreOpen || NAVMORE.includes(view));
      e.target.setAttribute('aria-expanded', String(moreOpen));
      return;
    }
    const stg = e.target.closest && e.target.closest('#sheettog');
    if (stg) {
      const sh = $('#sheet');
      sh.classList.toggle('on');
      stg.setAttribute('aria-expanded', String(sh.classList.contains('on')));
      return;
    }
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const a = b.dataset.a,
      id = b.dataset.id;
    if (DEMO && DEMO_BLOCK[a]) {
      toast(DEMO_OFF);
      return;
    }
    const job = id && S.jobs.find((j) => j.id === id),
      con = id && S.contacts.find((c) => c.id === id);
    switch (a) {
      case 'demostart':
        if (!enterDemo()) break;
        DEMO.i = 0;
        tourGo();
        toast('Sample walkthrough. Your own data is set aside, untouched.');
        break;
      case 'tournext':
        if (DEMO) {
          if (DEMO.i >= TOUR.length - 1) {
            exitDemo();
            break;
          }
          if (TOUR[DEMO.i].hire) {
            const j = S.jobs.find((x) => x.company === 'Northwind AI');
            if (j && !j.hired) {
              j.hired = today();
              S.story = Object.assign(
                { tone: 'grateful', showCo: false, showName: false, how: '' },
                S.story || {},
                { role: j.role, company: j.company },
              );
            }
          }
          DEMO.i++;
          tourGo();
        }
        break;
      case 'tourback':
        if (DEMO && DEMO.i > 0) {
          DEMO.i--;
          tourGo();
        }
        break;
      case 'tourgo':
        if (DEMO) tourGo();
        break;
      case 'demoexit':
        exitDemo();
        break;
      case 'log':
        log(b.dataset.k);
        commit();
        toast('Nice. Logged.');
        break;
      case 'undo': {
        const t = today(),
          i = S.log.map((x) => x.d).lastIndexOf(t);
        if (i > -1) {
          S.log.splice(i, 1);
          commit();
          toast('Removed the last entry');
        } else toast('Nothing logged today');
        break;
      }
      case 'goals':
        openForm(
          'Weekly goals',
          [
            { k: 'apply', l: 'Applications', t: 'number' },
            { k: 'conv', l: 'Conversations', t: 'number' },
            { k: 'learn', l: 'Learning sessions', t: 'number' },
          ],
          S.goals,
          (o) => {
            for (const k in o) S.goals[k] = Math.max(1, parseInt(o[k]) || 1);
          },
        );
        break;
      case 'addjob':
        if (view === 'start' && !location.hash) history.replaceState(null, '', '#start');
        editJob();
        break;
      case 'frmore': {
        e.preventDefault();
        const d = document.getElementById('frmore');
        if (d) {
          d.open = true;
          const destination = b.dataset.n && document.getElementById(b.dataset.n);
          (destination || d).scrollIntoView({ block: 'start' });
        }
        break;
      }
      case 'editjob':
        editJob(id);
        break;
      case 'move':
        if (job) {
          const i = Math.max(0, Math.min(STAGES.length - 1, STAGES.indexOf(job.stage) + +b.dataset.d));
          job.stage = STAGES[i];
          job.moved = today();
          if (job.stage === 'Applied' && !job.applied) {
            job.applied = today();
            log('apply');
            // A date they set stays, unless it was only the reminder to apply, which is now done.
            if (!job.next || (job.next <= today() && /^\s*apply\b/i.test(job.nextNote || ''))) {
              job.next = addDays(today(), 5);
              job.nextNote = 'Follow up on the application';
              toast('Applied. Follow-up set for 5 days from now.');
            } else toast('Applied. The follow-up date you set is kept.');
          }
          if (job.stage === 'Offer') toast('An offer! When you accept, tap Mark hired.');
          commit();
        }
        break;
      case 'jobdone':
        if (job) {
          job.next = '';
          job.nextNote = '';
          commit();
        }
        break;
      case 'addcontact':
        editContact();
        break;
      case 'editcontact':
        editContact(id);
        break;
      case 'touch':
        if (con) {
          con.last = today();
          con.next = addDays(today(), 14);
          if (con.warmth === 'New' || con.warmth === 'Cold') con.warmth = 'Warm';
          log('conv');
          commit();
          toast('Logged. Next touch in two weeks.');
        }
        break;
      case 'copyscamask':
        copy(SCAM_ASK[b.dataset.k === 'es' ? 'es' : 'en']);
        break;
      case 'copytpl':
        copy($('#tplout').textContent);
        break;
      case 'addskill':
        editSkill();
        break;
      case 'editskill':
        editSkill(id);
        break;
      case 'cycle': {
        const s = S.skills.find((x) => x.id === id);
        if (s) {
          const o = ['Planned', 'Learning', 'Done'];
          s.status = o[(o.indexOf(s.status) + 1) % 3];
          if (s.status === 'Done') {
            log('learn');
            toast('Done! Logged a learning session.');
          }
          commit();
        }
        break;
      }
      case 'target':
        S.profile.target = ROLES[+b.dataset.i].n;
        commit();
        toast('Target set');
        break;
      case 'addcerts': {
        const r = ROLES[+b.dataset.i];
        let n = 0;
        for (const c of r.certs) {
          if (/optional|course|Your current/i.test(c)) continue;
          if (!S.skills.some((s) => s.name === c)) {
            S.skills.push({
              id: uid(),
              name: c,
              kind: 'Certification',
              status: 'Planned',
              target: '',
              link: '',
            });
            n++;
          }
        }
        for (const k of r.skills.slice(0, 2)) {
          if (!S.skills.some((s) => s.name === k)) {
            S.skills.push({ id: uid(), name: k, kind: 'Skill', status: 'Planned', target: '', link: '' });
            n++;
          }
        }
        commit();
        toast(n ? 'Added ' + n + ' to Skills & certs' : 'Already in your plan');
        break;
      }
      case 'copygen': {
        const g = gen(),
          k = b.dataset.k;
        copy(k[0] === 'h' && k.length === 2 ? g.h[+k[1]] : g[k]);
        break;
      }
      case 'addmember':
        editMember();
        break;
      case 'editmember':
        editMember(id);
        break;
      case 'checkin':
        openForm(
          "This week's check-in",
          [
            { k: 'did', l: 'What I did', w: 1 },
            { k: 'next', l: 'Next week I will', w: 1 },
            { k: 'help', l: 'I need help with', w: 1 },
          ],
          {
            did: `${weekCount('apply')} applications, ${weekCount('conv')} conversations, ${weekCount('learn')} learning sessions`,
          },
          (o) => {
            S.pod.checkins.unshift(Object.assign({ id: uid(), d: today() }, o));
          },
        );
        break;
      case 'addwin':
        openForm(
          'Add a win',
          [
            { k: 'who', l: 'Who', req: 1 },
            { k: 'text', l: 'The win', req: 1, w: 1 },
            { k: 'share', l: 'Sharing', t: 'select', o: ['Private', 'OK to share'] },
          ],
          { who: S.profile.name || '', share: 'Private' },
          (o) => {
            S.wins.unshift(Object.assign({ id: uid(), d: today() }, o));
          },
        );
        break;
      case 'copyshare':
        copy(shareText());
        break;
      case 'export':
        download();
        break;
      case 'vfsave':
        if (!vfBusy) vfSaveDialog();
        break;
      case 'vfnew':
        if (!vfBusy) vfSaveDialog(true);
        break;
      case 'vfskip':
        try {
          localStorage.setItem(SKIPKEY, '1');
        } catch (e) {}
        render();
        toast('Skipped. You can create your data file any time under Your data.');
        break;
      case 'vfopen':
        if (FILE && !FILE.keep && FILE.dirty) {
          toast('Save your current data file first, or close it.');
          break;
        }
        vfOpenDialog();
        break;
      case 'vfdetach':
        FILE = null;
        render();
        toast('Stopped using the file. Your data stays as it is here.');
        break;
      case 'vfclose':
        if (b.dataset.step !== '1') {
          arm(
            b,
            'Close your data file?',
            FILE && FILE.dirty
              ? 'You have unsaved changes. They will be lost unless you save your data file first.'
              : 'Your data leaves this page. Open the file again to pick up where you left off.',
            'Close',
          );
        } else vfClose();
        break;
      case 'vfonly':
        if (b.dataset.step !== '1') {
          arm(
            b,
            'Keep nothing here?',
            mode === 'cloud'
              ? 'This deletes the copy in your Claude login. Your data file becomes your only copy.'
              : 'This removes the copy in this browser. Your data file becomes your only copy.',
            'Keep nothing here',
          );
        } else {
          if (FILE && FILE.dirty) {
            toast('Save your data file first.');
            break;
          }
          (async () => {
            const ok = await vfForgetStored();
            if (FILE) FILE.keep = false;
            render();
            toast(
              ok
                ? 'Nothing is kept here now. Your data file is your only copy.'
                : 'Some saved items could not be removed. Try again.',
            );
          })();
        }
        break;
      case 'rfpick':
        RF[b.dataset.k] = +b.dataset.v;
        render();
        break;
      case 'rfsave': {
        if (!RF.feel || !RF.energy) {
          toast('Pick how you feel and your energy first');
          break;
        }
        const c = {
          id: uid(),
          d: today(),
          feel: RF.feel,
          energy: RF.energy,
          runway: (($('#rf-runway') || {}).value || '').trim().slice(0, 20),
          note: (($('#rf-note') || {}).value || '').trim().slice(0, 2000),
        };
        S.reflect.checks.unshift(c);
        S.reflect.checks = S.reflect.checks.slice(0, 104);
        RF = { feel: 0, energy: 0 };
        commit();
        toast(
          c.feel <= 2 ? "Saved. Support is listed below; you don't have to do this alone." : 'Check-in saved',
        );
        if (c.feel <= 2)
          setTimeout(() => {
            const e = document.getElementById('support');
            e && e.scrollIntoView({ behavior: 'smooth' });
          }, 50);
        break;
      }
      case 'rfdel':
        S.reflect.checks = S.reflect.checks.filter((x) => x.id !== b.dataset.id);
        commit();
        break;
      case 'rfval': {
        const v = b.dataset.v,
          a = S.reflect.values;
        if (a.includes(v)) S.reflect.values = a.filter((x) => x !== v);
        else if (a.length >= 5) {
          toast('Five is the limit. Drop one first.');
          break;
        } else a.push(v);
        commit();
        break;
      }
      case 'rfuse':
        if (!S.reflect.next.trim()) {
          toast('Write your next step first');
          break;
        }
        S.profile.want = S.reflect.next.trim();
        commit();
        toast('Added to your profile');
        break;
      case 'cfcopy':
        copy(coffeeAsk(''));
        break;
      case 'cfwajo':
        toWajo(
          `Help me set up a 10-minute coffee with a mentor${S.profile.city ? ' in ' + S.profile.city : ''}${S.coffee.spot ? ' at ' + S.coffee.spot : ''}. Find a time this week that is free on my calendar and draft the invite using this note:\n\n${coffeeAsk('')}`,
        );
        break;
      case 'cfnew':
        editMentor();
        break;
      case 'cfedit':
        editMentor(id);
        break;
      case 'cfadd':
        S.mentors.unshift({
          id: uid(),
          name: b.dataset.n,
          role: b.dataset.r,
          where: 'From my contacts',
          status: 'Idea',
          spot: S.coffee.spot,
        });
        commit();
        toast('Added to To ask');
        break;
      case 'cfask':
        {
          const m = S.mentors.find((x) => x.id === id);
          if (m) copy(coffeeAsk(m.name));
        }
        break;
      case 'cfthank':
        {
          const m = S.mentors.find((x) => x.id === id);
          if (m) {
            copy(coffeeThanks(m));
            m.status = 'Thanked';
            commit();
          }
        }
        break;
      case 'cfpost':
        {
          const m = S.mentors.find((x) => x.id === id);
          if (m) copy(wisdomPost(m));
        }
        break;
      case 'cfnext':
        {
          const m = S.mentors.find((x) => x.id === id);
          if (m) {
            const n = MST[MST.indexOf(m.status || 'Idea') + 1];
            if (n === 'Asked') {
              m.asked = today();
              log('conv');
            }
            if (n === 'Met') {
              m.met = today();
              toast('Add the one piece of wisdom they shared');
              setTimeout(() => editMentor(m.id), 50);
            }
            if (n === 'Thanked') copy(coffeeThanks(m));
            m.status = n;
            commit();
          }
        }
        break;
      case 'auto':
        if (!autoBusy) runAuto();
        break;
      case 'ausnooze': {
        const x = S.auto.items[+b.dataset.i];
        if (x) {
          if (x.k === 'job') {
            const j = S.jobs.find((j) => j.id === x.id);
            if (j) j.next = addDays(today(), 1);
          }
          if (x.k === 'contact') {
            const c = S.contacts.find((c) => c.id === x.id);
            if (c) c.next = addDays(today(), 1);
          }
          S.auto.items.splice(+b.dataset.i, 1);
          commit();
          toast('Snoozed until tomorrow');
        }
        break;
      }
      case 'aucopy':
        copy((document.getElementById('au-' + b.dataset.i) || {}).innerText || '');
        break;
      case 'storyshare': {
        const t = encodeURIComponent(storyText());
        window.open(
          b.dataset.w === 'x'
            ? 'https://x.com/intent/post?text=' + t
            : 'https://www.linkedin.com/feed/?shareActive=true&text=' + t,
          '_blank',
          'noopener',
        );
        break;
      }
      case 'auwajo': {
        const x = S.auto.items[+b.dataset.i];
        toWajo(
          x.a + '\n\nDraft:\n' + ((document.getElementById('au-' + b.dataset.i) || {}).innerText || x.draft),
        );
        break;
      }
      case 'audone': {
        const x = S.auto.items[+b.dataset.i];
        x.done = !x.done;
        if (x.done) {
          if (x.k === 'contact') {
            const c = S.contacts.find((c) => c.id === x.id);
            if (c) {
              c.last = today();
              c.next = addDays(today(), 14);
            }
            log('conv');
          } else if (x.k === 'job') {
            const j = S.jobs.find((j) => j.id === x.id);
            if (j && j.next <= today()) {
              j.next = addDays(today(), 5);
            }
          } else if (x.k === 'learn') log('learn');
          else if (x.k === 'buddy' || x.k === 'coffee') log('conv');
        }
        commit();
        break;
      }
      case 'hired':
        if (job) {
          job.hired = today();
          S.story = Object.assign(
            { tone: 'grateful', showCo: false, showName: false, how: '' },
            S.story || {},
            { role: job.role, company: job.company },
          );
          commit();
          location.hash = 'pod';
          toast('Congratulations! Tell your story when you are ready.');
        }
        break;
      case 'tone':
        S.story.tone = b.dataset.t;
        commit();
        break;
      case 'tailor':
        if (!tailBusy) runTailor();
        break;
      case 'copypitch':
        if (TAIL) copy(TAIL.pitch);
        break;
      case 'copystory':
        copy(storyText());
        break;
      case 'copyinvite':
        copy(inviteText(($('#inv-name') || {}).value));
        break;
      case 'card':
        saveCard();
        break;
      case 'find':
        findDocs(b.dataset.w);
        break;
      case 'importfound':
        importFound(+b.dataset.i);
        break;
      case 'dropparse':
        parseNext();
        render();
        break;
      case 'settarget':
        S.profile.target = b.dataset.t;
        commit();
        break;
      case 'applyparse':
        {
          const r = PARSE.r;
          let n = 0;
          for (const [k] of PMAP) {
            const c = document.querySelector('[data-pk="' + k + '"]'),
              v = document.getElementById('pv-' + k);
            if (c && c.checked && v) {
              S.profile[k] = v.value.trim();
              n++;
            }
          }
          for (const [k, , w, f] of SMAP) {
            const c = document.querySelector('[data-sk="' + k + '"]'),
              v = document.getElementById('sv-' + k);
            if (c && c.checked && v) {
              const x = v.value.trim().slice(0, 300);
              if (w === 'kit') S.kit[f] = x;
              else S.profile[f] = x;
              n++;
            }
          }
          const sc = document.querySelector('[data-pk="skills"]');
          if (sc && sc.checked)
            for (const k of r.skills || [])
              if (!S.skills.some((x) => x.name === k)) {
                S.skills.push({
                  id: uid(),
                  name: String(k),
                  kind: 'Skill',
                  status: 'Learning',
                  target: '',
                  link: '',
                });
                n++;
              }
          if ((document.getElementById('pk-lib') || {}).checked && PARSE.text) {
            const it = {
              id: uid(),
              name: String(PARSE.from).slice(0, 120),
              text: PARSE.text,
              ok: true,
              d: today(),
            };
            LIB.unshift(it);
            libSave(it);
          }
          parseNext();
          commit();
          toast('Saved ' + n + ' items. Fix anything in Me.');
          if (
            location.hash !== '#setup' &&
            location.hash !== '#guide' &&
            location.hash !== '#start' &&
            location.hash !== '' &&
            !S.jobs.length
          )
            location.hash = 'today';
        }
        break;
      case 'voice':
        voiceOpen(b.dataset.k);
        break;
      case 'budco':
        bq = bq === b.dataset.c ? '' : b.dataset.c;
        render();
        break;
      case 'budinv':
        {
          const x = merged()[+b.dataset.i];
          if (x) copy(buddyInvite(x));
        }
        break;
      case 'budadd':
        {
          const x = merged()[+b.dataset.i];
          if (x && !S.contacts.some((c) => c.name === x.n)) {
            S.contacts.unshift({
              id: uid(),
              name: x.n,
              company: x.c,
              how: x.ph && x.li ? 'Phone and LinkedIn' : x.li ? 'LinkedIn' : 'Phone contact',
              warmth: x.ph && x.li ? 'Warm' : 'New',
              last: '',
              next: today(),
              notes: x.t,
            });
            commit();
            toast('Added to Network with a next touch of today');
          } else toast('Already in your Network');
        }
        break;
      case 'budclear':
        BUD = { ph: [], li: [], at: 0 };
        budUnmark(BKA);
        budSave();
        render();
        break;
      case 'suguide':
        SUG = b.dataset.n || '';
        render();
        break;
      case 'afclear': {
        (async () => {
          try {
            await navigator.clipboard.writeText('');
            toast('Clipboard cleared');
          } catch (e) {
            toast('Could not clear the clipboard here. Copy something else to replace it.');
          }
        })();
        break;
      }
      case 'afcopy': {
        const r = afPayload(b.dataset.n || '');
        if (r) copy(r);
        else toast('No saved answers for that service yet');
        break;
      }
      case 'mailscan':
        if (!($('#mail-ok') || {}).checked) {
          toast('Tick the box to OK searching your Gmail first');
          break;
        }
        if (!mailBusy) mailScan();
        break;
      case 'mailclear':
        MAIL = null;
        render();
        break;
      case 'foplay':
        copy(foPlaybook());
        break;
      case 'agcopy': {
        const brief = AG_BRIEFS[+b.dataset.i];
        if (brief) copy(brief);
        else toast('That brief could not be found. Select the text and copy it.');
        break;
      }
      case 'agjump': {
        const h = $('#ag-' + +b.dataset.i + ' h3');
        if (h) {
          h.scrollIntoView({ behavior: 'smooth', block: 'start' });
          h.focus({ preventScroll: true });
        }
        break;
      }
      case 'fosend':
        foAct('send');
        break;
      case 'fogo':
        foAct('go');
        break;
      case 'foget':
        foAct('get');
        break;
      case 'focall':
        foAct('call');
        break;
      case 'foimport': {
        const e = foImport(($('#fo-up') || {}).value);
        if (e) toast(e);
        render();
        break;
      }
      case 'mailapply':
        {
          if (!MAIL || !MAIL.items) break;
          if (MAIL.s !== S) {
            MAIL = null;
            render();
            toast('Those suggestions were for data you have since closed or replaced. Nothing changed.');
            break;
          }
          let n = 0,
            skip = 0;
          const via = MAIL.src === 'fo' ? 'Fo’s update' : 'your email';
          for (const x of MAIL.items) {
            if (x.off) continue;
            if (x.job) {
              const j = S.jobs.find((j) => j.id === x.job);
              if (j && j.stage === x.from && x.keep) {
                j.notes = ((j.notes || '') + '\n' + today() + ': note from Fo: ' + x.note).trim();
                n++;
              } else if (j && j.stage === x.from) {
                j.stage = x.st;
                j.notes = (
                  (j.notes || '') +
                  '\n' +
                  today() +
                  ': moved to ' +
                  x.st +
                  (x.src === 'fo'
                    ? ' (update from Fo' + (x.note ? ': ' + x.note : '') + ')'
                    : ' after an email dated ' + (x.date || 'recently'))
                ).trim();
                n++;
              } else skip++;
            } else {
              S.jobs.unshift({
                id: uid(),
                company: x.name,
                role: x.role || '(role from email: fill in)',
                stage: x.st,
                source: x.src === 'fo' ? 'Fo' : 'Email',
                next: addDays(today(), 7),
                nextNote: 'Follow up',
                applied: x.st === 'Applied' ? (x.src === 'fo' ? today() : x.date || today()) : '',
                notes:
                  today() +
                  (x.src === 'fo'
                    ? ': added from an update from Fo' + (x.note ? ' (' + x.note + ')' : '')
                    : ': added from an email'),
              });
              n++;
            }
          }
          MAIL = null;
          commit();
          toast(
            (n ? 'Updated ' + n + ' role' + (n > 1 ? 's' : '') + ' from ' + via : 'Nothing applied') +
              (skip ? '. Skipped ' + skip + ' that you changed since the search.' : ''),
          );
        }
        break;
      case 'fb':
        fbDialog(b.dataset.k || '', b.dataset.n || '');
        break;
      case 'tufo': {
        const r = foRequest();
        if (r) copy(r);
        else toast('Choose “Use it” for a service first');
        break;
      }
      case 'sucopy': {
        const v = QA[b.dataset.k] ? qaVal(b.dataset.n || '', b.dataset.k) : '';
        if (v) copy(v);
        else {
          toast('That answer is empty now');
          render();
        }
        break;
      }
      case 'copyemail':
        copy(S.profile.email);
        break;
      case 'runiv':
        if (!ivBusy) runIV(0, null);
        break;
      case 'copyiv':
        copy(ivPrompt($('#iv-n').value, $('#iv-role').value));
        break;
      case 'fbiv':
        fbIV(+b.dataset.i);
        break;
      case 'keepiv': {
        const i = +b.dataset.i,
          x = S.iv[i];
        if (x) {
          const a2 = ($('#iv-a-' + i) || {}).value || x.answer;
          if (!a2.trim()) {
            toast('Write an answer first');
            break;
          }
          S.bank.unshift({ q: x.q, a: a2, d: today() });
          S.iv.splice(i, 1);
          commit();
          toast('Kept in your answer bank');
        }
        break;
      }
      case 'bankadd': {
        const q = $('#bk-q').value.trim(),
          a = $('#bk-a').value.trim();
        if (!q || !a) {
          toast('Write a question and an answer first');
          break;
        }
        S.bank.unshift({ q, a, d: today() });
        commit();
        toast('Kept in your answer bank');
        break;
      }
      case 'bankpaste': {
        const qs = readReply($('#bk-ai').value);
        if (!qs.length) {
          toast('No questions found in that text. Paste the whole reply, or type a question below.', true);
          break;
        }
        S.iv = qs.concat(S.iv);
        commit();
        toast(qs.length + ' questions ready');
        const el = $('#ivout');
        if (el) el.scrollIntoView({ block: 'start' });
        break;
      }
      case 'bankdel':
        S.bank.splice(+b.dataset.i, 1);
        commit();
        break;
      case 'copybank':
        copy(S.bank.map((x) => 'Q: ' + x.q + '\nA: ' + x.a).join('\n\n'));
        break;
      case 'libpaste':
        {
          const t = $('#libt').value.trim() || 'Pasted text',
            x = $('#libx').value.trim();
          if (!x) {
            toast('Paste some text first');
            break;
          }
          const it = { id: uid(), name: t, text: x.slice(0, 60000), ok: true, d: today() };
          LIB.unshift(it);
          libSave(it);
          render();
          toast('Added to your library');
        }
        break;
      case 'libdel':
        LIB = LIB.filter((d) => d.id !== id);
        libDel(id);
        render();
        break;
      case 'pulllocal':
        {
          try {
            const L = fix(JSON.parse(localStorage.getItem(KEY) || 'null'));
            for (const k of ['jobs', 'contacts', 'skills', 'wins', 'bank'])
              for (const it of L[k]) if (!S[k].some((x) => x.id && x.id === it.id)) S[k].push(it);
            if (!S.profile.name)
              S.profile = Object.assign(L.profile, { email: S.profile.email || L.profile.email });
            commit();
            toast('Copied into your account');
          } catch (e) {
            toast('Nothing to copy');
          }
        }
        break;
      case 'copyjson':
        copy(json());
        break;
      case 'copycsv':
        copy(csv());
        break;
      case 'importtxt':
        restore($('#impt').value);
        break;
      case 'wipelocal':
        if (b.dataset.step !== '1') {
          arm(
            b,
            'Remove your data from this browser?',
            FILE
              ? 'Your data file stays your copy.'
              : 'Everything you entered here is removed from this browser.',
            'Remove',
          );
        } else {
          MAIL = null;
          gStop();
          SCANS = [];
          try {
            for (const k of ngKeys()) localStorage.removeItem(k);
          } catch (e) {}
          BUD = FILE ? BUD : { ph: [], li: [], at: 0 };
          if (mode !== 'cloud' && !FILE) {
            S = blank();
            LIB = [];
          }
          if (FILE) FILE.keep = false;
          render();
          toast(
            FILE
              ? 'Removed from this browser. Your data file is your only copy now.'
              : 'Removed from this browser.',
          );
        }
        break;
      case 'clear':
        if (b.dataset.step !== '0') FILE = null;
        if (b.dataset.step === '0') {
          arm(
            b,
            'Delete all your data?',
            'This can’t be undone. Save your data file first if you want a copy.',
            'Delete all my data',
          );
        } else {
          gStop();
          SCANS = [];
          if (a === 'clear') {
            MAIL = null;
            if (mode !== 'cloud') for (const d of LIB) libDel(d.id);
            LIB = [];
            BUD = { ph: [], li: [], at: 0 };
            try {
              for (const k of ngKeys()) localStorage.removeItem(k);
            } catch (e) {}
            if (mode === 'cloud') {
              S = blank();
              clearTimeout(stT);
              render();
              toast('Deleting from your account…');
              (async () => {
                let bad = 0;
                try {
                  const ls = await DBC.get();
                  const r = await Promise.allSettled((ls.docs || []).map((x) => DBC.doc(x.id).delete()));
                  bad = r.filter((x) => x.status === 'rejected').length;
                } catch (e) {
                  bad = -1;
                }
                if (!bad) toast('Deleted from your account and this browser.');
                else
                  toast(
                    bad < 0
                      ? 'Could not reach your account. Data in this browser is gone; try Delete again to clear your account.'
                      : bad + ' item(s) could not be deleted from your account. Try Delete again.',
                  );
              })();
              break;
            }
            S = blank();
            render();
            toast('Deleted. Fresh start.');
            break;
          }
        }
        break;
    }
  });
  /*{{module:guide}}*/
  /*{{module:built}}*/
  /*{{module:scams}}*/
  /*{{module:pay}}*/
  /*{{module:autogig}}*/
  /*{{module:i18n}}*/
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (DEMO && t.type === 'file') {
      t.value = '';
      toast(DEMO_OFF);
      return;
    }
    if (t.id === 'fo-daily') {
      if (DEMO) {
        t.checked = false;
        toast(DEMO_OFF);
        return;
      }
      S.fo.daily = t.checked;
      save();
      return;
    }
    if (t.dataset && t.dataset.mail) {
      const x = MAIL && MAIL.items && MAIL.items.find((i) => i.id === t.dataset.mail);
      if (x) x.off = !t.checked;
      return;
    }
    if (t.dataset.plan) {
      if (t.checked) S.plan[t.dataset.plan] = 1;
      else delete S.plan[t.dataset.plan];
      save();
      const l = t.closest('.chk');
      if (l) l.classList.toggle('on', t.checked);
      const all = PLAN.flatMap((x) => x.items),
        pc = Math.round((all.filter((i) => S.plan[i[0]]).length / all.length) * 100),
        r = $('.ring');
      if (r) {
        r.style.setProperty('--p', pc);
        r.firstElementChild.textContent = pc + '%';
        r.setAttribute('aria-label', pc + '% complete');
      }
    }
    if (t.id === 'tpl' || t.id === 'tplc') renderTpl();
    if (t.classList && t.classList.contains('rfile') && t.files && t.files.length) {
      (async () => {
        for (const f of [...t.files]) {
          try {
            parseBusy = 'Checking ' + f.name + ' for anything unsafe…';
            render();
            const sf = await safeFile(f, 'doc');
            parseBusy = '';
            if (!sf) {
              render();
              continue;
            }
            const x = sf.text;
            if (!x || x.trim().length < 40) {
              toast('No text found in ' + f.name + '. If it is a scanned image, upload a text version.');
              render();
              continue;
            }
            await smartParse(x, f.name);
          } catch (e) {
            parseBusy = '';
            render();
            toast(e && e.ng === 'file' ? READ_FILE_MSG : 'Could not read ' + f.name);
          }
        }
      })();
    }
    if ((t.id === 'ph-file' || t.id === 'li-file') && t.files && t.files[0]) {
      const f = t.files[0];
      safeFile(f, 'contacts')
        .then((sf) => {
          if (!sf) return;
          const x = sf.text;
          const L = /BEGIN:VCARD/i.test(x) ? parseVCF(x) : parseCSVContacts(x);
          if (!L.length) {
            toast('No contacts found in that file');
            return;
          }
          BUD.at = Date.now();
          budUnmark(BKA);
          BUD[t.id === 'ph-file' ? 'ph' : 'li'] = L.map((c) => ({
            n: c.n.slice(0, 80),
            h: hsh(c.e),
            c: c.c.slice(0, 80),
            t: c.t.slice(0, 80),
            u: /^https:\/\/([a-z]{2,3}\.)?(www\.)?linkedin\.com\//i.test(c.u) ? c.u : '',
          }));
          budSave();
          render();
          toast('Loaded ' + L.length + ' contacts');
        })
        .catch(() => toast('Could not read ' + f.name));
    }
    if (t.id === 'bonly') {
      bonly = t.value;
      render();
    }
    if (t.dataset.jr) {
      if (t.checked) S.journey[t.dataset.jr] = 1;
      else delete S.journey[t.dataset.jr];
      commit();
    }
    if (PARSE && (t.dataset.sk || t.dataset.pk)) {
      PARSE.off = PARSE.off || {};
      PARSE.off[t.dataset.sk || t.dataset.pk] = !t.checked;
    }
    if (t.dataset.su) {
      S.signups[t.dataset.su] = t.value;
      commit();
    }
    if (t.dataset.tuse != null) {
      const u = tuGet(t.dataset.tuse);
      if (u && t.checked) {
        u.use = t.value === 'yes' ? 'yes' : 'no';
        commit();
        tuRefocus(t);
      }
    }
    if (t.dataset.thow != null) {
      const u = tuGet(t.dataset.thow);
      if (u && t.checked) {
        u.how = t.value === 'paste' ? 'paste' : 'saved';
        commit();
        tuRefocus(t);
      }
    }
    if (t.dataset.tov != null) {
      const u = tuGet(t.dataset.tov),
        k = t.dataset.k;
      if (u && TUOV.includes(k)) {
        const v = String(t.value).trim().slice(0, 300);
        if (v) u.ov[k] = v;
        else delete u.ov[k];
        save();
      }
    }
    if (t.dataset.kit && S.kit && t.dataset.kit in S.kit) {
      S.kit[t.dataset.kit] = String(t.value).slice(0, 300);
      if (SUG) {
        const op = t.closest('details');
        commit();
        const d = document.querySelector('details.panel');
        if (op && d) d.open = true;
      } else save();
    }
    if (t.dataset.quiet) {
      S.quiet = t.checked;
      commit();
    }
    if (t.dataset.iv) {
      S.ivsrc[t.dataset.iv] = t.checked ? 1 : 0;
      save();
    }
    if (t.dataset.lib) {
      const d = LIB.find((x) => x.id === t.dataset.lib);
      if (d) {
        d.ok = t.checked;
        libSave(d);
      }
    }
    if (t.id === 'libf' && t.files) {
      const fs = [...t.files];
      t.value = '';
      (async () => {
        let n = 0;
        for (const f of fs) {
          let sf = null;
          try {
            sf = await safeFile(f, 'lib');
          } catch (e) {
            toast(e && e.ng === 'file' ? READ_FILE_MSG : 'Could not read ' + f.name);
            continue;
          }
          if (!sf) continue;
          const it = {
            id: uid(),
            name: sf.name.slice(0, 120),
            text: sf.text.slice(0, 60000),
            ok: true,
            d: today(),
          };
          LIB.unshift(it);
          libSave(it);
          n++;
        }
        render();
        if (n) toast('Added ' + n + ' document' + (n > 1 ? 's' : '') + ' after a safety check');
      })();
    }
    if (t.id === 'imp' && t.files && t.files[0]) {
      if (t.files[0].size > 20e6) {
        t.value = '';
        toast('That backup is larger than 20 MB, so it was not opened', true);
        return;
      }
      const fr = new FileReader();
      fr.onload = () => restore(String(fr.result));
      fr.readAsText(t.files[0]);
    }
  });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (PARSE && t.id && /^(sv|pv)-/.test(t.id)) {
      const k = t.id.slice(3);
      PARSE.r[k] = k === 'wins' ? t.value.split('\n') : t.value;
    }
    if (t.dataset.pf) {
      S.profile[t.dataset.pf] = t.value;
      save();
      renderGen();
    }
    if (t.id === 'bq') {
      bq = t.value;
      clearTimeout(window._bqt);
      window._bqt = setTimeout(() => {
        render();
        const i = document.getElementById('bq');
        if (i) {
          i.focus();
          i.setSelectionRange(i.value.length, i.value.length);
        }
      }, 350);
    }
    if (t.dataset.pod) {
      S.pod[t.dataset.pod] = t.value;
      save();
    }
    if (t.dataset.rf) {
      S.reflect[t.dataset.rf] = t.value.slice(0, 4000);
      save();
    }
    if (t.dataset.rl) {
      const k = t.dataset.rl;
      S.reflect.likes = S.reflect.likes.filter((x) => x !== k);
      if (t.checked) S.reflect.likes.push(k);
      save();
    }
    if (t.dataset.cf || t.id === 'cf-city') {
      if (t.dataset.cf) S.coffee[t.dataset.cf] = t.value;
      save();
      const o = document.getElementById('cfout');
      if (o) o.textContent = coffeeAsk('');
    }
    if (t.dataset.stc) {
      S.story = S.story || {};
      S.story[t.dataset.stc] = t.checked;
      save();
      const o = document.getElementById('storyout');
      if (o) o.textContent = storyText();
    }
    if (t.id === 'inv-name') {
      const o = document.getElementById('invout');
      if (o) o.textContent = inviteText(t.value);
    }
    if (t.dataset.st) {
      S.story = S.story || {};
      S.story[t.dataset.st] = t.value;
      save();
      const o = document.getElementById('storyout');
      if (o) o.textContent = storyText();
    }
  });
  setAcct(window.claude && window.claude.use ? 'Checking your sign-in…' : 'Saved in this browser only.');
  try {
    if (sessionStorage.getItem('ng-closed')) {
      sessionStorage.removeItem('ng-closed');
      setTimeout(() => toast('Closed. Nothing from your data file is left on this page.'), 300);
    }
  } catch (e) {}
  render();
  window.addEventListener('load', swStart);
  (async () => {
    const u = await cap('user'),
      d = await cap('db');
    if (!u || !d) {
      setAcct('Saved in this browser only.');
      return;
    }
    try {
      const id = await u.id();
      if (!id) throw 0;
      if (FILE && FILE.src === 'save') FILE = null;
      if (FILE && FILE.keep) {
        FILE.keep = false;
        FILE.dirty = true;
      }
      DBC = d.collection('data/users/' + id);
      DOC = DBC.doc('state');
      const snap = await Promise.race([DOC.get(), new Promise((r) => setTimeout(() => r(null), 10000))]);
      if (!snap || (!snap.exists && snap.metadata && snap.metadata.fromCache)) {
        setAcct('Could not reach your account. Working on this device.');
        return;
      }
      {
        const R = snap.exists ? fix(JSON.parse(snap.data().json)) : blank();
        if (FILE) {
        } else if (DEMO) REAL = R;
        else S = R;
      }
      mode = 'cloud';
      BKA = BK + '-u' + hsh(id);
      {
        const B = loadBud(BKA);
        if (FILE) {
        } else if (DEMO) REAL_BUD = B;
        else BUD = B;
      }
      try {
        ME = await u.me();
      } catch (e) {}
      if (ME && !FILE) {
        const R = realS();
        if (!R.profile.email && ME.email) R.profile.email = ME.email;
        if (!R.profile.name && ME.name) R.profile.name = String(ME.name).split(' ')[0];
      }
      try {
        const ls = await DBC.get();
        const L = cleanLib(
          (ls.docs || [])
            .filter((x) => String(x.id).startsWith('lib_'))
            .map((x) => {
              try {
                return JSON.parse(x.data().json);
              } catch (e) {
                return null;
              }
            }),
        ).sort((a, b) => (a.d < b.d ? 1 : -1));
        if (FILE) {
        } else if (DEMO) REAL_LIB = L;
        else LIB = L;
      } catch (e) {
        if (FILE) {
        } else if (DEMO) REAL_LIB = [];
        else LIB = [];
      }
      setAcct(
        'Signed in' + (ME && ME.name ? ' as ' + ME.name : '') + '. Your data is private to your login.',
      );
      render();
    } catch (e) {
      setAcct('Saved in this browser only.');
    }
  })();
}
