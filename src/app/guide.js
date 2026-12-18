/* ---------- scan results and safe reading (ADR 0013) ---------- */
let SCANS = [];
const SCAN_LAB = {
  clean: 'Passed the safety check',
  warn: 'Passed, with notes',
  blocked: 'Blocked, not opened',
};
function scanNote(rep, extra) {
  const x = {
    name: rep.name,
    verdict: rep.verdict,
    findings: rep.findings.concat(extra || []).slice(0, 10),
    sha: rep.sha,
  };
  if (x.verdict === 'clean' && (extra || []).some((f) => f[0] === 'warn')) x.verdict = 'warn';
  SCANS.unshift(x);
  SCANS = SCANS.slice(0, 8);
  return x;
}
function scanHtml(x) {
  return `<div class="scan ${esc(x.verdict)}"><b>${esc(x.name)}</b>: ${esc(SCAN_LAB[x.verdict] || '')}${x.findings.length ? `<ul>${x.findings.map((f) => `<li>${esc(f[1])}</li>`).join('')}</ul>` : ''}${x.sha ? `<span class="small">Fingerprint (SHA-256) ${esc(x.sha.slice(0, 16))}…</span>` : ''}</div>`;
}
function scanPanel() {
  return SCANS.length
    ? `<section class="panel" role="region" aria-label="File safety checks" style="margin-bottom:12px"><h3 style="margin-top:0">File safety checks</h3><p class="small" style="margin-top:0">Every file is checked on this device before it is read: its real type, its size, and anything active inside it (scripts, macros, embedded files, remote templates). Lines that try to give orders to an AI are removed before any text can reach Claude.</p>${SCANS.map(scanHtml).join('')}</section>`
    : '';
}
function scanBlocked(x, purpose) {
  const paste = purpose === 'doc' && location.hash !== '#guide';
  lastFocus = document.activeElement;
  dlg.innerHTML = `<form method="dialog"><h2 id="dlgt" style="font-size:20px">We didn’t open ${esc(x.name)}</h2><p>The safety check found something a resume or contact list shouldn’t have. Nothing from this file was read, saved or sent.</p>${scanHtml(x)}<p class="small">If you made this file yourself, open it and save it again as a plain PDF or Word (.docx) file, then try once more. If someone sent it to you, don’t open it on your computer either.</p>${paste ? `<label>If this is your own resume, you can paste its text here instead<textarea id="sb-paste" style="min-height:120px" placeholder="Copy the text from a copy you trust, such as the document you edit or your online profile, and paste it here."></textarea></label><p class="small" style="margin:4px 0">Only paste from a file you wrote yourself. Don’t open a file someone else sent you just to copy from it.</p><p class="note" style="margin:4px 0">Pasted text is read like an upload: opened from its claude.ai link it is sent to Claude to sort into fields, and you check every field before it is kept.</p><p class="small" id="sb-err" role="alert"></p>` : ''}<div class="row">${paste ? '<button type="button" class="pri" id="sb-use">Use this text</button><button>Close</button>' : '<button class="pri">OK</button>'}</div></form>`;
  if (!dlg.open) dlg.showModal();
  const u = document.getElementById('sb-use');
  if (u)
    u.onclick = () => {
      const t = document.getElementById('sb-paste').value.trim();
      if (t.length < 80) {
        document.getElementById('sb-err').textContent = 'Paste the whole resume: that looks too short.';
        return;
      }
      dlg.close();
      smartParse(t, 'pasted text');
    };
}
async function safeFile(f, purpose) {
  // Refuse very large files before reading them into memory at all.
  if (f.size > Math.max(...Object.values(SCAN_MAX))) {
    const x = scanNote({
      name: String(f.name).slice(0, 200),
      verdict: 'blocked',
      findings: [
        ['block', 'It is larger than ' + Math.round(Math.max(...Object.values(SCAN_MAX)) / 1e6) + ' MB.'],
      ],
      sha: '',
    });
    scanBlocked(x, purpose);
    return null;
  }
  return safeBytes(await f.arrayBuffer(), f.name, purpose);
}
async function safeBytes(buf, name, purpose) {
  const rep = await scanBytes(buf, name, purpose);
  if (!rep.ok) {
    scanBlocked(scanNote(rep), purpose);
    return null;
  }
  let raw = '';
  try {
    raw =
      rep.kind === 'pdf'
        ? await pdfText(rep.buf)
        : rep.kind === 'docx'
          ? await docxText(rep.buf)
          : new TextDecoder().decode(rep.buf);
    if (rep.kind === 'text' && /\.html?$/i.test(rep.name)) raw = stripHtml(raw);
  } catch (e) {
    scanNote(rep);
    throw e;
  }
  const c = scanCleanText(raw, purpose === 'contacts'),
    extra = [];
  if (c.hidden)
    extra.push(['info', 'Removed ' + c.hidden + ' hidden character' + (c.hidden > 1 ? 's' : '') + '.']);
  if (c.dropped.length)
    extra.push([
      'warn',
      'Removed ' +
        c.dropped.length +
        ' line' +
        (c.dropped.length > 1 ? 's' : '') +
        ' that looked like orders to an AI or page code, starting “' +
        c.dropped[0].slice(0, 60) +
        '”. Next Gig never follows instructions inside your files.',
    ]);
  return { text: c.text, name: rep.name, scan: scanNote(rep, extra) };
}

/* ---------- guided interview (ADR 0013) ----------
   A step-by-step conversation through every part of Next Gig, by typing or by voice, that can take
   files (each one scanned first). Answers are written to the member's own data only after they give
   them, and the guide runs nothing on a schedule. Where am I answers never go into a Claude prompt. */
let GD = null;
const G_YES = /^(y|yes|yeah|yep|sure|ok|okay|please|do it|go ahead|correct|right)\b/i,
  G_NO = /^(n|no|nope|nah|not now|none|later)\b/i;
const G_NUM = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  eighteen: 18,
  twenty: 20,
  thirty: 30,
};
const gNum = (t) => {
  const m = String(t).match(/\d+(\.\d+)?/);
  if (m) return +m[0];
  const w = String(t)
    .toLowerCase()
    .match(
      /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|eighteen|twenty|thirty)\b/,
    );
  return w ? G_NUM[w[1]] : NaN;
};
const G_DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
function gDate(t) {
  t = String(t).trim().toLowerCase().replace(/[.,]$/, '');
  const d = today();
  if (/^\d{4}-\d\d-\d\d$/.test(t)) return t;
  if (t === 'today') return d;
  if (/tomorrow/.test(t)) return addDays(d, 1);
  if (/next week/.test(t)) return addDays(d, 7);
  let m = t.match(/in (\w+) (day|week)s?/);
  if (m) {
    const n = gNum(m[1]);
    if (n >= 0) return addDays(d, n * (m[2] === 'week' ? 7 : 1));
  }
  const wd = G_DAYS.findIndex((x) => t.includes(x));
  if (wd >= 0) {
    const diff = (wd - new Date().getDay() + 7) % 7 || 7;
    return addDays(d, diff);
  }
  const y = new Date().getFullYear(),
    p = Date.parse(/\d{4}/.test(t) ? t : t + ' ' + y);
  if (isNaN(p)) return '';
  let x = ymd(new Date(p));
  if (x < d && !/\d{4}/.test(t)) {
    const q = new Date(p);
    q.setFullYear(y + 1);
    x = ymd(q);
  }
  return x;
}
function gStage(t) {
  t = String(t).toLowerCase();
  return /offer/.test(t)
    ? 'Offer'
    : /interview|onsite|on-site|panel|final/.test(t)
      ? 'Interview'
      : /screen|recruiter|phone/.test(t)
        ? 'Screen'
        : /appl/.test(t)
          ? 'Applied'
          : /clos|reject|turned down|no longer/.test(t)
            ? 'Closed'
            : /sav|interest|look|want/.test(t)
              ? 'Saved'
              : '';
}
const G_NEG = /\b(no|not|don'?t|do not|never|nope|nah|later|cancel|rather not)\b/i,
  G_NEGOPT = /^(no|not|later|i don|skip|done)\b/i;
function gPickIdx(t, opts, strict) {
  t = String(t).toLowerCase().trim().replace(/[’]/g, "'");
  if (!t) return -1;
  const ni = opts.findIndex((o) => G_NEGOPT.test(o.replace(/[’]/g, "'")));
  // A refusal never picks a yes: it picks the option that says no, or asks again.
  if (G_NEG.test(t) && !opts.some((o) => o.toLowerCase() === t)) return ni;
  if (strict) return G_YES.test(t) ? 0 : -1;
  let i = opts.findIndex((o) => o.toLowerCase() === t);
  if (i < 0) i = opts.findIndex((o) => t.length >= 3 && o.toLowerCase().includes(t));
  if (i < 0)
    i = opts.findIndex((o) => {
      const w = o
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((x) => x.length >= 3 && !/^(the|and|for|now|not|yes|with|my|your)$/.test(x));
      return w.length && w.some((x) => t.includes(x));
    });
  if (i < 0 && G_YES.test(t)) i = 0;
  if (i < 0 && G_NO.test(t) && opts.length > 1) i = opts.length - 1;
  return i;
}
// A tool matches by its full name, or by its first word when no other tool starts with that word.
const gFirst = (n) => n.toLowerCase().split(/[\s(&+:]/)[0];
function gToolsSaid(said, list) {
  said = String(said || '').toLowerCase();
  if (!said) return [];
  return list.filter(
    (t) =>
      said.includes(t.n.toLowerCase()) ||
      (gFirst(t.n).length >= 3 &&
        new RegExp('\\b' + gFirst(t.n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(said) &&
        TOOLS.filter((x) => gFirst(x.n) === gFirst(t.n)).length === 1),
  );
}
const gSaved = (t) => {
  if (GD) GD.saved.push(t);
};
const gActive = () => S.jobs.filter((j) => j.stage !== 'Closed');
const gJobLab = (j) => `${j.role} at ${j.company}`;
const gText = (k, ask, set, o) => Object.assign({ k, kind: 'text', ask, set }, o || {});
const gPick = (k, ask, opts, set, o) => Object.assign({ k, kind: 'choice', ask, opts, set }, o || {});
function gCommitJob() {
  const t = GD.tmp;
  if (!t.company) return;
  S.jobs.push(gNewJob(t));
  gSaved('Pipeline: added ' + (t.role || 'a role') + ' at ' + t.company + '.');
  GD.tmp = {};
}
function gNewJob(t) {
  return {
    id: uid(),
    company: t.company,
    role: t.role || 'Role to confirm',
    stage: t.stage || 'Saved',
    source: '',
    next: t.next || '',
    nextNote: t.next ? 'Follow up' : '',
    pay: '',
    recruiter: '',
    applied: t.stage && t.stage !== 'Saved' ? today() : '',
    link: '',
    notes: '',
  };
}
const GSTEPS = [
  {
    id: 'hello',
    t: 'Welcome',
    qs: () => [
      gPick(
        'mode',
        'Hi, I’m the Next Gig guide. I’ll walk you through every part of the app, one question at a time: your data file, where you are, your story, your profile, your tools, sign-ups, your pipeline, interview prep, interviews and feedback. Say or type “skip” to move on, “back” to go back, or “stop” to pause. Would you like to talk or type?',
        ['Talk with my voice', 'Type'],
        (v, i) => {
          GD.voice = i === 0;
          if (GD.voice) gSaved('Voice on: questions are read aloud and you can answer by voice.');
        },
      ),
    ],
  },
  {
    id: 'file',
    t: 'Your data file',
    href: 'start',
    skip: () => !!DEMO,
    qs: () =>
      FILE
        ? [
            gPick(
              'ok',
              'Your locked data file is open, so everything you add here goes into it. Remember to save it when we finish.',
              ['Next'],
              () => {},
            ),
          ]
        : [
            gPick(
              'df',
              'First, where your answers are kept. You can keep everything in one locked data file that only you hold, protected by a passphrase. I will never ask you to say your passphrase out loud: you type it into the box that opens. Shall we make one?',
              ['Create my data file', 'Open my data file', 'Not now'],
              (v, i) => {
                if (i === 0) vfSaveDialog(true);
                if (i === 1) vfOpenDialog();
              },
            ),
          ],
  },
  {
    id: 'reflect',
    t: 'Where am I',
    href: 'reflect',
    note: 'Private: your answers here are never put into a Claude prompt.',
    qs: () => [
      gText(
        'feel',
        'Before the search, how are you? On a scale of 1 to 5, where 1 is rough and 5 is great, how are you feeling today?',
        (v) => {
          const n = gNum(v);
          if (!(n >= 1 && n <= 5)) return 'Give me a number from 1 to 5, or say skip.';
          GD.tmp.feel = Math.round(n);
        },
      ),
      gText('energy', 'And your energy, from 1 to 5?', (v) => {
        const n = gNum(v);
        if (!(n >= 1 && n <= 5)) return 'A number from 1 to 5, please, or say skip.';
        GD.tmp.energy = Math.round(n);
      }),
      gText(
        'runway',
        'Roughly how many months of runway do you have? Say skip if you’d rather not say.',
        (v) => {
          GD.tmp.runway = String(v).slice(0, 20);
        },
      ),
      gText(
        'next',
        'In one sentence, what do you want next?',
        (v) => {
          S.reflect.next = String(v).slice(0, 4000);
          gSaved('Saved what you want next in Where am I.');
        },
        { long: 1 },
      ),
    ],
    done: () => {
      const t = GD.tmp;
      if (t.feel || t.energy) {
        S.reflect.checks.push({
          id: uid(),
          d: today(),
          feel: t.feel || 3,
          energy: t.energy || 3,
          runway: t.runway || '',
          note: '',
        });
        gSaved('Added today’s check-in to Where am I.');
      }
    },
  },
  {
    id: 'story',
    t: 'Load my story',
    href: 'start',
    note: 'Opened from its claude.ai link, the file’s text is sent to Claude to sort it into fields; in the downloaded file it is read on this device only. You review every field before anything is saved.',
    qs: () => [
      {
        k: 'cv',
        kind: 'file',
        purpose: 'doc',
        accept: '.pdf,.docx,.txt,.md,.rtf,application/pdf',
        ask: 'Do you have a resume or a LinkedIn Save-to-PDF? Attach it here as PDF, Word (.docx) or text. I check every file for anything unsafe before I read a word of it.',
        opts: ['I don’t have one handy'],
        set: () => {},
      },
    ],
  },
  {
    id: 'profile',
    t: 'Your profile',
    href: 'profile',
    qs: () => {
      const q = VQ_PROFILE.concat([
        [
          'target',
          'What role do you want next? For example, AI product manager or forward deployed engineer.',
        ],
      ]).filter(([k], i, a) => a.findIndex((x) => x[0] === k) === i && !String(S.profile[k] || '').trim());
      return q.length
        ? q.map(([k, ask]) =>
            gText(
              k,
              ask,
              (v) => {
                if (k === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v))
                  return 'That doesn’t look like an email address. Type it, or say skip.';
                S.profile[k] =
                  k === 'years'
                    ? String((String(v).match(/\d+/) || [gNum(v)])[0] ?? '')
                    : String(v).slice(0, 2000);
                gSaved(
                  'Profile: ' +
                    (PMAP.find((x) => x[0] === k) || [
                      k,
                      k === 'target' ? 'Target role' : k === 'want' ? 'What you want' : k,
                    ])[1] +
                    '.',
                );
              },
              { long: k === 'wins' || k === 'want' },
            ),
          )
        : [
            gPick(
              'ok',
              'Your profile already has the basics. You can change any of it in Me.',
              ['Next'],
              () => {},
            ),
          ];
    },
  },
  {
    id: 'tools',
    t: 'Pick your tools',
    href: 'setup',
    qs: () => {
      const q = [
        {
          k: 'tools',
          kind: 'tools',
          ask: 'Which job tools do you want to use? Tick them, or say their names, then press Send. You can change this any time in Pick your tools.',
          set: (v, i, picked) => {
            const said = String(v || '').toLowerCase();
            const yes = picked || gToolsSaid(said, TOOLS).map((t) => t.n);
            if (!picked && !yes.length && said)
              return 'I didn’t catch a tool name. Tick the boxes, or say skip.';
            for (const t of TOOLS) {
              if (yes.includes(t.n)) tuGet(t.n).use = 'yes';
              else if ((tuOf(t.n) || {}).use === 'yes') tuGet(t.n).use = 'no';
            }
            gSaved('Pick your tools: ' + (yes.join(', ') || 'none'));
          },
        },
      ];
      for (const [k, l, type, o] of KITF)
        if (
          !S.kit[k] &&
          ['fullname', 'auth', 'sponsor', 'workplace', 'relocate', 'salary', 'start', 'jobtypes'].includes(k)
        ) {
          const ask = 'For sign-up forms: ' + l.replace(/\?$/, '') + '?';
          if (type === 'select') {
            const opts = o.filter(Boolean);
            q.push(
              gPick(k, ask, opts, (v) => {
                S.kit[k] = v;
                gSaved('Sign-up answer: ' + l + '.');
              }),
            );
          } else
            q.push(
              gText(k, ask, (v) => {
                S.kit[k] = String(v).slice(0, 300);
                gSaved('Sign-up answer: ' + l + '.');
              }),
            );
        }
      return q;
    },
  },
  {
    id: 'signups',
    t: 'Sign-ups',
    href: 'tools',
    qs: () => {
      const yes = TOOLS.filter((t) => !t.na && (tuOf(t.n) || {}).use === 'yes');
      return yes.length
        ? [
            {
              k: 'su',
              kind: 'signups',
              tools: yes.map((t) => t.n),
              ask: 'For each tool you picked, where are you with signing up? Set each one, or tell me which ones you’ve signed up for. Guided sign-up on the Tools page opens each site and has your answers ready to copy.',
              set: (v) => {
                const said = String(v || '').toLowerCase();
                if (!said) return;
                const st = /using|use it/.test(said) ? 'Using' : 'Signed up';
                const hit = gToolsSaid(said, yes);
                if (!hit.length) return 'I didn’t catch which tool. Use the lists, or say skip.';
                for (const t of hit) S.signups[t.n] = st;
                gSaved('Sign-ups: ' + hit.map((t) => t.n).join(', ') + ' set to ' + st + '.');
              },
            },
          ]
        : [
            gPick(
              'none',
              'You haven’t picked any tools yet, so there’s nothing to sign up for. You can pick them any time in Pick your tools.',
              ['Next'],
              () => {},
            ),
          ];
    },
  },
  {
    id: 'pipeline',
    t: 'Pipeline',
    href: 'pipeline',
    qs: () => [
      gText(
        'company',
        () =>
          (gActive().length
            ? `You’re tracking ${gActive().length} role${gActive().length > 1 ? 's' : ''}. `
            : '') + 'Let’s add a role you’re going after. Which company? Say skip when you have no more.',
        (v) => {
          GD.tmp = { company: String(v).slice(0, 120) };
        },
        { skipEnds: 1 },
      ),
      gText('role', 'What’s the role?', (v) => {
        GD.tmp.role = String(v).slice(0, 120);
      }),
      gPick('stage', 'Where are you with it?', STAGES, (v) => {
        GD.tmp.stage = v;
      }),
      gText(
        'next',
        'When should you follow up? Say a date, “in 3 days”, “Friday”, or skip.',
        (v) => {
          const d = gDate(v);
          if (!d) return 'I couldn’t read that date. Try “2027-01-15”, “Friday” or “in 3 days”, or say skip.';
          GD.tmp.next = d;
          gCommitJob();
        },
        { onSkip: gCommitJob },
      ),
      gPick('more', 'Added. Another role?', ['Yes, another', 'No, that’s all'], (v, i) =>
        i === 0 ? { again: 1 } : { end: 1 },
      ),
    ],
  },
  {
    id: 'prep',
    t: 'Interview prep',
    href: 'interview',
    qs: () => {
      const jobs = gActive(),
        opts = jobs.slice(0, 8).map(gJobLab).concat(['All my roles']);
      return [
        gPick(
          'role',
          'Let’s get you ready for interviews. Which role should we prepare for?',
          opts,
          (v, i) => {
            GD.tmp.rid = i < jobs.length && i < 8 ? jobs[i].id : '';
          },
        ),
        {
          k: 'docs',
          kind: 'file',
          purpose: 'lib',
          accept: '.pdf,.docx,.txt,.md,.csv,.json,.html,.htm',
          multiple: 1,
          ask: 'Anything else the prep agent may read, like a project write-up, a bio or the job posting? Attach as many as you like (each is checked first), then press Done.',
          opts: ['Done'],
          set: () => {},
        },
        gPick(
          'run',
          'Shall I write 8 likely questions with draft answers now? Opened from claude.ai this asks Claude through your account and sends your profile, pipeline and the documents you ticked. Your Where am I answers are never sent. In the downloaded file it copies a prompt for you instead.',
          ['Yes, write them', 'Not now'],
          async (v, i) => {
            if (i !== 0) return;
            if (GD.tmp.runAsked) return;
            GD.tmp.runAsked = 1;
            if (DEMO) {
              toast(DEMO_OFF);
              return;
            }
            await runIV(8, GD.tmp.rid || '');
            if (S.iv.length) gSaved('Interview prep: ' + S.iv.length + ' questions ready in Prep.');
          },
          { strict: 1 },
        ),
        gPick(
          'practice',
          () =>
            S.iv.length
              ? 'Want to practise answering them out loud now? I’ll read each question and you answer.'
              : 'When you have questions in Prep, you can practise them out loud there. Ready to move on?',
          () => (S.iv.length ? ['Practise now', 'Later'] : ['Next']),
          (v, i) => {
            if (S.iv.length && i === 0 && !DEMO) voiceOpen('iv');
          },
        ),
      ];
    },
  },
  {
    id: 'interviews',
    t: 'Interviews',
    href: 'pipeline',
    qs: () => {
      const jobs = gActive();
      if (!jobs.length)
        return [
          gPick(
            'none',
            'Once you have roles in your pipeline, I can help you log interviews. Next?',
            ['Next'],
            () => {},
          ),
        ];
      return [
        gPick(
          'job',
          'Do you have an interview coming up?',
          jobs.slice(0, 8).map(gJobLab).concat(['Not yet']),
          (v, i) => {
            if (i >= Math.min(jobs.length, 8)) return { end: 1 };
            GD.tmp.job = jobs[i].id;
          },
        ),
        gText('when', 'When is it?', (v) => {
          const d = gDate(v),
            j = S.jobs.find((x) => x.id === GD.tmp.job);
          if (!d) return 'I couldn’t read that date. Try “Tuesday” or “2027-01-12”.';
          if (j) {
            if (STAGES.indexOf(j.stage) < STAGES.indexOf('Interview')) j.stage = 'Interview';
            j.next = d;
            j.nextNote = 'Interview';
            gSaved('Interview logged: ' + gJobLab(j) + ' on ' + fmt(d) + '.');
          }
        }),
        gText('who', 'Who will you meet, if you know? Names and roles help the prep.', (v) => {
          const j = S.jobs.find((x) => x.id === GD.tmp.job);
          if (j) j.notes = ((j.notes ? j.notes + '\n' : '') + 'Interviewers: ' + String(v)).slice(0, 4000);
        }),
      ];
    },
  },
  {
    id: 'feedback',
    t: 'After the interview',
    href: 'pipeline',
    qs: () => {
      const jobs = S.jobs.filter((j) => ['Screen', 'Interview', 'Offer'].includes(j.stage));
      const q = [];
      if (jobs.length) {
        q.push(
          gPick(
            'job',
            'Want to debrief an interview while it’s fresh?',
            jobs.slice(0, 8).map(gJobLab).concat(['No debrief now']),
            (v, i) => {
              if (i >= Math.min(jobs.length, 8)) {
                GD.tmp.skipDebrief = 1;
                return;
              }
              GD.tmp.job = jobs[i].id;
            },
          ),
          gText(
            'asked',
            () =>
              GD.tmp.skipDebrief
                ? 'Okay. Anything you want to note for next time? Or say skip.'
                : 'What did they ask you?',
            (v) => {
              GD.tmp.asked = String(v).slice(0, 2000);
            },
            { long: 1 },
          ),
          gText(
            'well',
            'What went well, and what would you change next time?',
            (v) => {
              const j = S.jobs.find((x) => x.id === GD.tmp.job);
              if (!j) return;
              j.notes = (
                (j.notes ? j.notes + '\n' : '') +
                'Debrief ' +
                today() +
                ': ' +
                (GD.tmp.asked ? 'They asked: ' + GD.tmp.asked + '. ' : '') +
                'Reflection: ' +
                String(v)
              ).slice(0, 4000);
              gSaved('Debrief saved in the notes for ' + gJobLab(j) + '.');
            },
            { long: 1 },
          ),
        );
      }
      q.push(
        gPick(
          'app',
          'Last thing: is there anything about Next Gig itself you’d change? I can open a feedback note for you to read and send, or not.',
          ['Open a feedback note', 'No thanks'],
          (v, i) => {
            if (i === 0) fbDialog('', '');
          },
        ),
      );
      return q;
    },
  },
  {
    id: 'coffee',
    t: 'Coffee asks',
    href: 'coffee',
    qs: () => [
      gText(
        'name',
        'Name one person you could ask for ten minutes of advice over a coffee. Say skip if no one comes to mind.',
        (v) => {
          GD.tmp.name = String(v).slice(0, 80);
        },
        { skipEnds: 1 },
      ),
      gText('role', 'What do they do?', (v) => {
        S.mentors.push({
          id: uid(),
          name: GD.tmp.name,
          role: String(v).slice(0, 120),
          where: '',
          status: 'Idea',
        });
        gSaved('Coffee asks: added ' + GD.tmp.name + '.');
      }),
    ],
  },
  {
    id: 'done',
    t: 'All set',
    qs: () => [
      gPick(
        'end',
        () =>
          'That’s the whole tour. ' +
          (GD.saved.length ? 'Here is what I saved for you.' : 'You skipped everything, which is fine.') +
          (FILE ? ' Save your data file to keep it.' : '') +
          ' What next?',
        ['Go to Today', 'Start over', 'Close the guide'],
        (v, i) => {
          if (i === 1) {
            gStart(GD.voice, 0);
            return { hold: 1 };
          }
          gStop();
          location.hash = i === 0 ? 'today' : 'start';
          return { hold: 1 };
        },
      ),
    ],
  },
];
function gMsg(me, t) {
  GD.msgs.push({ me, t: String(t).slice(0, 700) });
  if (GD.msgs.length > 40) GD.msgs.shift();
}
const gq = () => GD && GD.qs && GD.qs[GD.qi];
const gAskText = (q) => (typeof q.ask === 'function' ? q.ask() : q.ask);
const gOpts = (q) => (typeof q.opts === 'function' ? q.opts() : q.opts || []);
function gStart(voice, at) {
  micStop();
  stopSay();
  GD = {
    i: Math.max(0, Math.min(GSTEPS.length - 1, at || 0)),
    qi: 0,
    qs: null,
    voice: !!voice,
    msgs: [],
    tmp: {},
    saved: [],
    busy: false,
  };
  if (voice && !GD.i) GD.i = 1;
  if (location.hash !== '#guide') location.hash = 'guide';
  gEnter();
}
function gStop() {
  micStop();
  stopSay();
  GD = null;
}
function gEnter() {
  const st = GSTEPS[GD.i];
  if (st.skip && st.skip()) return gNextStep(true);
  GD.tmp = {};
  GD.qs = st.qs();
  GD.qi = 0;
  if (!DEMO) {
    S.guide = { at: st.id };
    save();
  }
  gAsk();
}
function gAsk() {
  const q = gq();
  if (!q) return gNextStep();
  const t = gAskText(q);
  q.shown = t;
  gMsg(0, t);
  render();
  gSpeak(t);
}
function gNextStep(silent) {
  const st = GSTEPS[GD.i];
  if (!silent && st.done) {
    try {
      st.done();
    } catch (e) {}
    save();
  }
  if (GD.i >= GSTEPS.length - 1) {
    gStop();
    render();
    return;
  }
  GD.i++;
  gEnter();
}
async function gSpeak(t) {
  if (!GD || !GD.voice) return;
  micStop();
  // A question that was skipped or replaced while it was read must not open the microphone.
  if (!(await say(t))) return;
  if (GD && GD.voice && view === 'guide' && !dlg.open && !DEMO) gListen();
}
function gListen() {
  const b = document.getElementById('vmic');
  if (listening) return;
  micStart((txt) => {
    const s = String(txt).trim(),
      box = document.getElementById('g-ans');
    if (/^(send|done|that'?s it|submit)\.?$/i.test(s)) {
      gSend();
      return;
    }
    if (/^(skip|back|stop|pause)\.?$/i.test(s)) {
      gAnswer(s.replace(/\.$/, ''));
      return;
    }
    if (box) box.value = (box.value ? box.value.trim() + ' ' : '') + s;
  });
  if (b) b.textContent = listening ? 'Stop listening' : 'Answer by voice';
}
function gSend() {
  const box = document.getElementById('g-ans'),
    q = gq();
  if (!q) return;
  const v = box ? box.value.trim() : '';
  let picked = null;
  if (q.kind === 'tools' && !v) {
    picked = [...document.querySelectorAll('[data-gt]')].filter((x) => x.checked).map((x) => x.dataset.gt);
  }
  gAnswer(v, null, picked);
}
async function gAnswer(v, idx, picked) {
  const q = gq();
  if (!q || GD.busy) return;
  v = String(v || '').trim();
  micStop();
  stopSay();
  const cmd = idx == null && !picked ? v.toLowerCase().replace(/[.!]$/, '') : '';
  if (/^(stop|pause|quit)$/.test(cmd)) {
    gMsg(1, v);
    gStop();
    render();
    toast('Guide paused. Pick it up any time from Get started.');
    return;
  }
  if (cmd === 'back') {
    gMsg(1, v);
    if (GD.qi > 0) {
      GD.qi--;
      gAsk();
    } else if (GD.i > 0) {
      GD.i--;
      gEnter();
    } else gAsk();
    return;
  }
  if (/^(skip|pass|next|not now)$/.test(cmd) || (!v && idx == null && !picked && q.kind !== 'signups')) {
    gMsg(1, v || '(skipped)');
    if (q.onSkip) {
      q.onSkip();
      save();
    }
    if (q.skipEnds) return gNextStep();
    GD.qi++;
    return gAsk();
  }
  let label = v;
  if (q.kind === 'choice' || q.kind === 'file') {
    const opts = gOpts(q);
    if (idx == null && !q.strict) {
      const k = esPick(v, opts);
      if (k >= 0) idx = k;
    }
    if (idx == null) idx = gPickIdx(v, opts, q.strict);
    if (idx < 0 || idx >= opts.length) {
      gMsg(1, v);
      gMsg(0, 'Please choose one of: ' + opts.join(', ') + '. Or say skip.');
      render();
      gSpeak('Please choose one of: ' + opts.join(', '));
      return;
    }
    label = opts[idx];
  }
  if (q.kind === 'tools' && picked) label = picked.join(', ') || '(none ticked)';
  gMsg(1, label || '(done)');
  GD.busy = true;
  render();
  let r;
  try {
    r = await q.set(label, idx, picked);
  } catch (e) {
    r = 'Sorry, that didn’t work. Try again, or say skip.';
  }
  if (!GD) return;
  GD.busy = false;
  if (typeof r === 'string') {
    gMsg(0, r);
    render();
    gSpeak(r);
    return;
  }
  save();
  if (r && r.hold) return;
  if (r && r.again) {
    GD.qs = GSTEPS[GD.i].qs();
    GD.qi = 0;
    return gAsk();
  }
  if (r && r.end) return gNextStep();
  GD.qi++;
  gAsk();
}
async function gFiles(t) {
  const q = gq();
  if (!q || q.kind !== 'file') return;
  const fs = [...t.files];
  t.value = '';
  for (const f of fs) {
    gMsg(1, 'Attached ' + f.name);
    parseBusy = 'Checking ' + f.name + ' for anything unsafe…';
    render();
    let r = null;
    try {
      r = await safeFile(f, q.purpose);
    } catch (e) {
      parseBusy = '';
      gMsg(0, 'I couldn’t read ' + f.name + '. Try another copy, or say skip.');
      render();
      continue;
    }
    parseBusy = '';
    if (!r) {
      gMsg(
        0,
        f.name +
          ' was blocked by the safety check and not opened. Try a plain PDF or Word copy, or say skip.',
      );
      render();
      continue;
    }
    if (r.text.trim().length < 40) {
      gMsg(0, 'I found no text in ' + r.name + '. If it is a scanned picture, attach a text version.');
      render();
      continue;
    }
    gMsg(
      0,
      r.name +
        ': ' +
        SCAN_LAB[r.scan.verdict] +
        '.' +
        (r.scan.verdict === 'warn' ? ' See the notes below.' : ''),
    );
    if (q.purpose === 'lib') {
      const it = {
        id: uid(),
        name: r.name.slice(0, 120),
        text: r.text.slice(0, 60000),
        ok: true,
        d: today(),
      };
      LIB.unshift(it);
      libSave(it);
      gSaved('Library: added ' + it.name + ' for interview prep.');
      gMsg(0, 'Added ' + it.name + ' to your interview library. Attach another, or press Done.');
      render();
    } else {
      await smartParse(r.text, r.name);
      gMsg(0, 'Here’s what I found. Untick anything wrong, edit freely, then press Looks right, or Discard.');
      render();
      gSpeak('Here’s what I found. Check each field, then press Looks right.');
      break;
    }
  }
}
V.guide = () => {
  if (!GD) {
    const at = S.guide && GSTEPS.findIndex((s) => s.id === S.guide.at);
    return `<h2>A call with Fo</h2><p class="lede">One question at a time, by voice or typing, through every part of Next Gig: your data file, where you are, your story, profile and plan. On Wajo, the interview is a real phone call Fo places.</p><p>Use the Next Gig guide below on this device, or <a href="#setup">connect to Fo on Wajo</a> for a call. Every file you attach here is checked for anything unsafe before it is read.</p>
<section class="panel" style="margin-bottom:12px"><h3 style="margin-top:0">What we’ll cover</h3><ol>${GSTEPS.slice(
      1,
      -1,
    )
      .map((s) => `<li>${esc(s.t)}</li>`)
      .join(
        '',
      )}</ol><div class="row"><button class="pri" data-a="gstart" data-v="0">Start by typing</button><button class="pri" data-a="gstart" data-v="1">Start with my voice</button>${at > 1 && at < GSTEPS.length - 1 ? `<button data-a="gresume" data-i="${at}">Pick up at ${esc(GSTEPS[at].t)}</button>` : ''}</div><p class="note" id="vnote">${esc(voiceNote())}</p></section>${DEMO ? '<p class="small">In the sample walkthrough the guide saves nothing, and voice and files are off.</p>' : ''}`;
  }
  const st = GSTEPS[GD.i],
    q = gq(),
    opts = q ? gOpts(q) : [];
  const steps = `<nav aria-label="Guide steps" class="row gsteps" style="gap:4px;margin:8px 0 10px;flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px">${GSTEPS.slice(
    1,
  )
    .map(
      (s, k) =>
        `<button class="mini ${k + 1 === GD.i ? 'pri' : 'ghost'}" data-a="ggo" data-i="${k + 1}" ${k + 1 === GD.i ? 'aria-current="step"' : ''}>${esc(s.t)}</button>`,
    )
    .join('')}</nav>`;
  const last = GD.msgs[GD.msgs.length - 1],
    hist = q && last && !last.me && last.t === String(q.shown).slice(0, 700) ? GD.msgs.slice(0, -1) : GD.msgs;
  const chat = `<section class="panel gchat" role="log" aria-label="Conversation so far" style="margin-bottom:12px;max-height:32vh;overflow:auto">${hist.map((m) => `<p class="gmsg ${m.me ? 'me' : ''}"><b>${m.me ? 'You' : 'Guide'}:</b> ${esc(m.t)}</p>`).join('')}${GD.busy || parseBusy || ivBusy ? `<p class="small" role="status">${esc(parseBusy || 'Working on it…')}</p>` : ''}</section>`;
  let ctl = '';
  if (q) {
    if (q.kind === 'choice' || q.kind === 'file')
      ctl += `<div class="row" style="margin-bottom:8px">${opts.map((o, k) => `<button class="${k === 0 && q.kind === 'choice' ? 'pri' : ''}" data-a="gpick" data-i="${k}" ${GD.busy ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
    if (q.kind === 'file')
      ctl += `<label>Attach a file<input type="file" class="gfile" accept="${esc(q.accept || '')}" ${q.multiple ? 'multiple' : ''} ${DEMO ? 'disabled' : ''}></label>`;
    if (q.kind === 'tools') {
      const cats = [...new Set(TOOLS.map((t) => t.c))];
      ctl += cats
        .map(
          (c) =>
            `<fieldset style="border:0;padding:0;margin:0 0 6px"><legend class="small"><b>${esc(c)}</b></legend><div class="row" style="gap:2px 14px">${TOOLS.filter(
              (t) => t.c === c,
            )
              .map(
                (t) =>
                  `<label class="chk" style="margin:0"><input type="checkbox" data-gt="${esc(t.n)}" ${(tuOf(t.n) || {}).use === 'yes' ? 'checked' : ''}><span>${esc(t.n)}</span></label>`,
              )
              .join('')}</div></fieldset>`,
        )
        .join('');
    }
    if (q.kind === 'signups')
      ctl += `<div class="two">${q.tools.map((n) => `<label>${esc(n)}<select data-su="${esc(n)}">${SU.map((o) => `<option ${o === (S.signups[n] || 'Not yet') ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`).join('')}</div><p class="small"><a href="#tools">Open guided sign-up</a> in a new step when you’re ready; the guide keeps your place.</p>`;
    ctl += `<label for="g-ans" class="small" style="margin-top:8px">${q.kind === 'choice' || q.kind === 'file' ? 'Or type or say your answer' : 'Your answer'}</label><textarea id="g-ans" rows="${q.long ? 4 : 2}" ${q.k === 'email' ? 'inputmode="email" autocomplete="email"' : ''}></textarea>
<div class="row sp" style="margin-top:8px"><div class="row"><button class="pri" data-a="gsend" ${GD.busy ? 'disabled' : ''}>Send</button><button id="vmic" data-a="gmic">${listening ? 'Stop listening' : 'Answer by voice'}</button>${GD.voice ? '<button data-a="gagain">Read it again</button>' : ''}</div><div class="row"><button class="ghost" data-a="gback">Back</button><button class="ghost" data-a="gskip">Skip</button><button class="ghost" data-a="gstop">Stop</button></div></div>`;
  }
  const review = st.id === 'story' && PARSE ? reviewHtml() : '';
  const saved = GD.saved.length
    ? `<details class="panel" style="margin-top:12px" ${st.id === 'done' ? 'open' : ''}><summary><b>Saved so far (${GD.saved.length})</b></summary><ul>${GD.saved.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>`
    : '';
  return `<div class="row sp" style="align-items:center"><h2 style="margin:0">Guided interview</h2><span class="small">Step ${GD.i} of ${GSTEPS.length - 1}: ${esc(st.t)}${st.href ? ` · <a href="#${esc(st.href)}">open this page</a>` : ''}</span></div>${steps}${chat}${review}<section class="panel" aria-label="Your answer">${q ? `<p class="gq" aria-live="polite">${esc(q.shown || '')}</p>` : ''}${st.note ? `<p class="note" style="margin-top:0">${esc(st.note)}</p>` : ''}${ctl}<p class="note" id="vnote">${esc(voiceNote())}</p></section>${st.id === 'story' || st.id === 'prep' ? scanPanel() : ''}${saved}`;
};
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-a]');
  if (!b) return;
  const a = b.dataset.a;
  if ((a === 'applyparse' || a === 'dropparse') && GD && view === 'guide') {
    const q = gq();
    if (q && q.kind === 'file' && q.purpose === 'doc') {
      if (a === 'applyparse') gSaved('Load my story: applied what you checked from your file.');
      gMsg(1, a === 'applyparse' ? 'Looks right' : 'Discard');
      GD.qi++;
      gAsk();
    }
    return;
  }
  if (!/^g(start|resume|go|pick|send|skip|back|stop|mic|again)$/.test(a)) return;
  if (DEMO && (a === 'gmic' || (a === 'gstart' && b.dataset.v === '1'))) {
    toast(DEMO_OFF);
    return;
  }
  if (a === 'gstart') {
    gStart(b.dataset.v === '1', 0);
    return;
  }
  if (a === 'gresume') {
    gStart(false, +b.dataset.i || 1);
    return;
  }
  if (!GD) return;
  if (a === 'ggo') {
    micStop();
    stopSay();
    GD.i = Math.max(1, Math.min(GSTEPS.length - 1, +b.dataset.i || 1));
    gEnter();
    return;
  }
  if (a === 'gpick') return gAnswer('', +b.dataset.i);
  if (a === 'gsend') return gSend();
  if (a === 'gskip') return gAnswer('skip');
  if (a === 'gback') return gAnswer('back');
  if (a === 'gstop') return gAnswer('stop');
  if (a === 'gagain') {
    const q = gq();
    if (q) gSpeak(q.shown || gAskText(q));
    return;
  }
  if (a === 'gmic') {
    if (listening) {
      micStop();
      b.textContent = 'Answer by voice';
    } else {
      stopSay();
      gListen();
    }
  }
});
document.addEventListener('keydown', (e) => {
  if (e.target && e.target.id === 'g-ans' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    gSend();
  }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.classList && t.classList.contains('gfile') && t.files && t.files.length && !DEMO) gFiles(t);
});
window.addEventListener('hashchange', () => {
  if (location.hash !== '#guide' && GD) {
    micStop();
    stopSay();
  }
});
function gAfter() {
  const c = document.querySelector('.gchat');
  if (c) c.scrollTop = c.scrollHeight;
  const n = document.querySelector('.gsteps [aria-current]');
  if (n && n.scrollIntoView) n.scrollIntoView({ block: 'nearest', inline: 'center' });
  const a = document.getElementById('g-ans');
  if (
    a &&
    !dlg.open &&
    (document.activeElement === document.body ||
      document.activeElement === main ||
      (document.activeElement &&
        document.activeElement.closest &&
        document.activeElement.closest('#main [data-a^="g"]')))
  )
    a.focus({ preventScroll: true });
}
