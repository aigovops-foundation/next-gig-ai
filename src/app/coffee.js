/* ---------- coffee asks ---------- */
const MST = ['Idea', 'Asked', 'Met', 'Thanked'];
function coffeeAsk(name) {
  const p = S.profile,
    c = S.coffee;
  return `Hi ${String(name || 'there').split(' ')[0]}, I'm in a job search for ${p.target || 'my next'} roles${p.city ? ' here in ' + p.city : ''}, and I'm learning from people I respect. Could you spare 10 minutes for one piece of wisdom? My question: ${c.q || 'what is one thing you wish every job seeker knew?'} Coffee or tea is on me${c.spot ? ' at ' + c.spot : ''}, plus a big thank you. A quick call works too.${p.name ? ' — ' + p.name : ''}`;
}
function coffeeThanks(m) {
  const p = S.profile;
  return `Thank you, ${String(m.name).split(' ')[0]}, for the ten minutes${m.met ? ' on ' + fmt(m.met) : ''}. ${m.wisdom ? 'Your advice, "' + m.wisdom + '", is already changing how I search. ' : ''}I'll let you know where I land, and if I can ever return the favour, just ask.${p.name ? ' — ' + p.name : ''}`;
}
function wisdomPost(m) {
  return `One piece of wisdom from my job search this week, from ${m.name}: "${m.wisdom}"\n\nTen minutes and a cup of coffee can change a job seeker's week. If someone asks you for ten minutes, say yes.\n\n#AIGovOps #NeverSearchAlone`;
}
const SENIOR = /director|vp|vice president|head|chief|principal|founder|partner|lead|manager|cto|ceo/i;
function mentorSuggest() {
  return merged()
    .filter((x) => SENIOR.test(x.t || '') && !S.mentors.some((m) => m.name === x.n))
    .sort((a, b) => b.ph + b.li - (a.ph + a.li))
    .slice(0, 8);
}
const MF2 = [
  { k: 'name', l: 'Name', req: 1 },
  { k: 'role', l: 'What they do' },
  { k: 'where', l: 'How you know them, or where you found them' },
  { k: 'status', l: 'Status', t: 'select', o: MST },
  { k: 'spot', l: 'Coffee spot' },
  { k: 'when', l: 'When', t: 'date' },
  { k: 'wisdom', l: 'Their one piece of wisdom', t: 'area', w: 1 },
];
function editMentor(id) {
  const it = id ? S.mentors.find((x) => x.id === id) : null;
  openForm(
    (it ? 'Edit ' : 'Add ') + 'mentor',
    MF2,
    it || { status: 'Idea', spot: S.coffee.spot },
    (o) => {
      if (it) {
        if (o.status !== 'Idea' && !it.asked) o.asked = today();
        if ((o.status === 'Met' || o.status === 'Thanked') && !it.met) o.met = o.when || today();
        Object.assign(it, o);
      } else {
        if (o.status !== 'Idea') o.asked = today();
        S.mentors.unshift(Object.assign({ id: uid() }, o));
      }
    },
    it
      ? () => {
          S.mentors = S.mentors.filter((x) => x !== it);
        }
      : null,
  );
}
V.coffee = () => {
  const p = S.profile,
    c = S.coffee,
    mo = today().slice(0, 7),
    met = S.mentors.filter(
      (m) => (m.status === 'Met' || m.status === 'Thanked') && (m.met || '').slice(0, 7) === mo,
    ).length,
    goal = 4,
    sug = mentorSuggest(),
    loc = encodeURIComponent(p.city || ''),
    kw = encodeURIComponent((p.target || 'AI governance') + ' ' + (p.city || ''));
  const wis = S.mentors.filter((m) => m.wisdom);
  return `<h2>Coffee asks: ten minutes of wisdom</h2><p class="lede">The smallest favour that changes a job seeker's week. Ask one person near you for ten minutes and one piece of advice. You bring the coffee or tea and a big thank you. Do it weekly and you build a little local pod of people rooting for you. You find the person and arrange it between you; nobody matches or introduces you.</p>
<div class="g2"><section class="panel"><h3>Your ask</h3><div class="two"><label>Your city or area<input id="cf-city" data-pf="city" value="${esc(p.city)}" placeholder="Seattle"></label><label>Favourite coffee spot<input id="cf-spot" data-cf="spot" value="${esc(c.spot)}" placeholder="the café near the station"></label></div><label>The one question you want wisdom on<input id="cf-q" data-cf="q" value="${esc(c.q)}" placeholder="How would you break into AI governance from operations?"></label><div class="out" id="cfout">${esc(coffeeAsk(''))}</div><div class="row"><button class="pri mini" data-a="cfcopy">Copy the ask</button><button class="mini" data-a="cfwajo">Have Wajo book the coffee</button></div><p class="note">Have Wajo book sends the ask, the person’s name and your coffee spot to your own Wajo assistant. It checks with you before sending or booking.</p></section>
<section class="panel"><h3>This month's coffee pod</h3><div class="meter ${met >= goal ? 'done' : ''}"><div class="row sp"><span><b>${met}</b> of ${goal} mentors met this month</span></div><div class="bar"><i style="width:${Math.min(100, (met / goal) * 100)}%"></i></div></div>
<h3 style="margin-top:14px">Find people near you</h3><div class="row"><a class="btn mini" target="_blank" rel="noopener" href="https://www.linkedin.com/search/results/people/?keywords=${kw}">LinkedIn, near you</a><a class="btn mini" target="_blank" rel="noopener" href="https://www.meetup.com/find/?keywords=artificial%20intelligence${loc ? '&location=' + loc : ''}">AI meetups</a><a class="btn mini" target="_blank" rel="noopener" href="https://luma.com/aigovops">AIGovOps events</a></div>
${
  sug.length
    ? `<p class="small" style="margin:12px 0 4px">Senior people already in your contacts</p><ul class="list">${sug
        .slice(0, 5)
        .map(
          (x) =>
            `<li><span><b>${esc(x.n)}</b><br><span class="small">${esc(x.t)}${x.c ? ', ' + esc(x.c) : ''}</span></span><button class="mini" data-a="cfadd" data-n="${esc(x.n)}" data-r="${esc((x.t || '') + (x.c ? ', ' + x.c : ''))}">Add</button></li>`,
        )
        .join('')}</ul>`
    : `<p class="small" style="margin-top:12px">Load your contacts in <a href="#buddies">Buddy search</a> and senior people you already know show up here.</p>`
}</section></div>
<div class="row sp" style="margin:18px 0 10px"><h3 style="margin:0">Your mentors</h3><button class="pri mini" data-a="cfnew">Add a mentor</button></div>
<div class="kan" role="region" tabindex="0" aria-label="Mentor board, scroll sideways" style="grid-auto-columns:minmax(200px,1fr)">${MST.map(
    (st) => {
      const ms = S.mentors.filter((m) => (m.status || 'Idea') === st);
      return `<section class="col" style="min-height:140px"><h3>${st === 'Idea' ? 'To ask' : st} <span>${ms.length}</span></h3>${ms.map((m) => `<div class="card"><h4>${esc(m.name)}</h4><p>${esc(m.role || m.where || '')}</p>${m.wisdom ? `<p style="color:var(--ink)">“${esc(m.wisdom)}”</p>` : ''}<div class="row">${st === 'Idea' ? `<button class="mini pri" data-a="cfask" data-id="${esc(m.id)}">Copy ask</button>` : ''}${st === 'Met' ? `<button class="mini pri" data-a="cfthank" data-id="${esc(m.id)}">Copy thank-you</button>` : ''}${st !== 'Thanked' ? `<button class="mini" data-a="cfnext" data-id="${esc(m.id)}">${MST[MST.indexOf(st) + 1]} ›</button>` : ''}<button class="mini ghost" data-a="cfedit" data-id="${esc(m.id)}">Edit</button></div></div>`).join('') || '<p class="small">None yet</p>'}</section>`;
    },
  ).join('')}</div>
${
  wis.length
    ? `<section class="panel" style="margin-top:16px"><h3>Wisdom wall</h3><ul class="list">${wis
        .slice(0, 8)
        .map(
          (m) =>
            `<li><span>“${esc(m.wisdom)}”<br><span class="small">${esc(m.name)}</span></span><button class="mini" data-a="cfpost" data-id="${esc(m.id)}">Share it</button></li>`,
        )
        .join('')}</ul></section>`
    : ''
}
<p class="note">Keep it small and specific: ten minutes, one question, their choice of place or a call. Always send the thank-you the same day.</p>`;
};

const FEEL = ['Rough', 'Low', 'Okay', 'Good', 'Strong'];
let RF = { feel: 0, energy: 0 };
const REFTOOLS = [
  [
    'Where you stand and what fits',
    [
      [
        'O*NET Interest Profiler',
        'https://onetinterestprofiler.org/',
        'US Department of Labor. 30 quick questions on what you like doing, matched to careers. Free, no sign-up.',
      ],
      [
        'CareerOneStop Work Values and Skills Matchers',
        'https://www.careeronestop.org/Toolkit/Careers/careers.aspx',
        'US Department of Labor. Rate what matters to you at work and the skills you have, then see careers that match. Free.',
      ],
      [
        'VIA Character Strengths survey',
        'https://www.viacharacter.org/survey',
        '15 minutes, ranks your 24 character strengths. The survey and basic report are free; paid reports are optional.',
      ],
      [
        'Career Values Card Sort',
        'https://www.colorado.edu/career/career-values-card-sort',
        'University of Colorado Boulder. Sort work values into must-have and nice-to-have. Free.',
      ],
      [
        'Job Bank career quizzes (Canada)',
        'https://www.jobbank.gc.ca/career-planning/quizzes',
        'Government of Canada. Abilities, work preferences, data-people-things and work values quizzes. Free.',
      ],
      [
        'WorkBC career discovery quizzes (Canada)',
        'https://careerdiscoveryquizzes.workbc.ca/form/work-preferences-quiz',
        'Province of British Columbia. Short quizzes on work preferences and abilities. Free.',
      ],
      [
        'What Color Is Your Parachute?',
        'https://www.penguinrandomhouse.com/books/743579/what-color-is-your-parachute-job-hunters-workbook-seventh-edition-by-richard-n-bolles/9781984863607/',
        'Richard N. Bolles’s classic, and its Job-Hunter’s Workbook with the Flower Exercise. Paid book; most public libraries lend it free.',
      ],
    ],
  ],
  [
    'People who help, free',
    [
      [
        'American Job Centers (US)',
        'https://www.careeronestop.org/LocalHelp/AmericanJobCenters/american-job-centers.aspx',
        'Free local career counsellors, workshops and, after a layoff, possible dislocated-worker training funds.',
      ],
      [
        'Job Bank: get to know yourself (Canada)',
        'https://www.jobbank.gc.ca/career-planning',
        'Career planning guides and links to provincial employment services.',
      ],
    ],
  ],
];
const SUPPORT = [
  [
    '988 Suicide & Crisis Lifeline (US)',
    'https://988lifeline.org/',
    'Call or text 988, any time. Free and confidential, for any kind of emotional distress, not only suicide.',
  ],
  [
    '9-8-8 Suicide Crisis Helpline (Canada)',
    'https://988.ca/',
    'Call or text 9-8-8, 24/7, in English or French.',
  ],
  [
    'Crisis Text Line (US)',
    'https://www.crisistextline.org/',
    'Text HOME to 741741, any time. Free and confidential.',
  ],
  [
    'NAMI HelpLine (US)',
    'https://www.nami.org/helpline',
    'Not a crisis line: information, support and referrals for mental health, from people who get it.',
  ],
  [
    'Mental health support (Canada)',
    'https://www.canada.ca/en/public-health/services/mental-health-services/mental-health-get-help.html',
    'Government of Canada list of free services by province and need.',
  ],
];
V.reflect = () => {
  const R = S.reflect,
    last = R.checks[0],
    low = last && last.feel <= 2 && last.d >= addDays(today(), -6);
  const scale = (k, lab) =>
    `<p style="margin:10px 0 4px"><b>${lab}</b></p><div class="row" role="group" aria-label="${lab}">${FEEL.map((f, i) => `<button class="mini ${RF[k] === i + 1 ? 'pri' : ''}" data-a="rfpick" data-k="${k}" data-v="${i + 1}" aria-pressed="${RF[k] === i + 1}">${k === 'energy' ? ['Empty', 'Low', 'Some', 'Good', 'Full'][i] : f}</button>`).join('')}</div>`;
  const link = ([n, u, d]) =>
    `<li><span><a href="${esc(u)}" target="_blank" rel="noopener"><b>${esc(n)}</b></a><br><span class="small">${esc(d)}</span></span></li>`;
  const sup = `<section class="panel" id="support" style="${low ? 'border-color:var(--acc);' : ''}grid-column:1/-1"><h3>Support when it’s heavy</h3><p class="small" style="margin-top:0">A layoff is a real loss: grief, anger and worry are normal. Next Gig is not a therapist or counsellor, but these free services are staffed by people who can help. If you or someone else is in danger right now, call 911.</p><ul class="list">${SUPPORT.map(link).join('')}</ul><p class="note">Pods and coffee mentors are peers, not counsellors. It is fine to say “this week was rough” in your pod; it is also fine to keep this page to yourself.</p></section>`;
  return `<h2>Where am I?</h2><p class="lede">Before the search, take a few honest minutes on where you stand, how you feel and what’s next. Until your attitude is right, the search can’t be right, so start here and come back weekly. What you write here is private to you. It is saved in this browser on this device or, when you’re signed in from the claude.ai link, in your own Claude account’s private storage. Next Gig never puts it into a Claude prompt and never sends it to Wajo. The one exception is your “what’s next” sentence, and only if you press the button to copy it into your profile. Backups you download include this check-in.</p><p class="small">Ten honest minutes stay private to you. Fo files the summary in your data file and never quotes it to anyone.</p>
${low ? sup : ''}
<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))">
<section class="panel"><h3>1 · How I’m doing this week</h3>${scale('feel', 'How I feel')}${scale('energy', 'My energy')}<label style="margin-top:10px">Money runway, in months<input id="rf-runway" inputmode="decimal" placeholder="6"></label><label>One thing on my mind<textarea id="rf-note" placeholder="Worried about the mortgage. Excited about the governance roles."></textarea></label><button class="pri mini" data-a="rfsave">Save check-in</button>
${
  R.checks.length
    ? `<ul class="list" style="margin-top:10px">${R.checks
        .slice(0, 6)
        .map(
          (c) =>
            `<li><span>${esc(fmt(c.d))}: feel <b>${esc(FEEL[c.feel - 1])}</b>, energy ${esc(['Empty', 'Low', 'Some', 'Good', 'Full'][c.energy - 1])}${c.runway ? ', runway ' + esc(c.runway) + ' mo' : ''}${c.note ? `<br><span class="small">${esc(c.note)}</span>` : ''}</span><button class="mini ghost" data-a="rfdel" data-id="${esc(c.id)}">Remove</button></li>`,
        )
        .join('')}</ul>`
    : ''
}</section>
<section class="panel"><h3>2 · What matters to me</h3><p class="small" style="margin-top:0">Pick up to five. Your next role should honour them.</p><div class="row" style="gap:6px">${RVALS.map((v) => `<button class="mini ${R.values.includes(v) ? 'pri' : ''}" data-a="rfval" data-v="${esc(v)}" aria-pressed="${R.values.includes(v)}">${esc(v)}</button>`).join('')}</div></section>
<section class="panel"><h3>3 · What I enjoy doing</h3><p class="small" style="margin-top:0">Most of us lean toward working with people, data, things or ideas. Pick any that light you up.</p>${RLIKES.map(([k, l]) => `<label class="chk"><input type="checkbox" data-rl="${k}" ${R.likes.includes(k) ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}<label>Three best days at work. What were you doing?<textarea data-rf="best" placeholder="Shipped the model review with the clinical team…">${esc(R.best)}</textarea></label><label>Skills I want to use more<input data-rf="more" value="${esc(R.more)}"></label><label>Skills I’m done with<input data-rf="done" value="${esc(R.done)}"></label></section>
<section class="panel"><h3>4 · What’s next</h3><p class="small" style="margin-top:0">One sentence: what you want to do, with whom, where, and why.</p><label>My next step<textarea data-rf="next" placeholder="Next I want to lead AI governance work with a health-tech team in Seattle or remote, because I want my work to make AI safer for patients.">${esc(R.next)}</textarea></label><div class="row"><button class="mini" data-a="rfuse">Use as “what I want” in my profile</button></div><p class="note">This sentence goes into your profile only when you press the button. Profile text can be used by Claude features you choose to run.</p></section>
${REFTOOLS.map(([h, l]) => `<section class="panel"><h3>${esc(h)}</h3><ul class="list">${l.map(link).join('')}</ul></section>`).join('')}
${low ? '' : sup}
</div>`;
};
V.startAll = () =>
  (DEMO || FILE
    ? ''
    : (vfOffer()
        ? '<section class="panel" role="region" aria-label="Your data file" style="margin-bottom:16px;border:2px solid var(--blue)"><h3 style="margin:0">Start with your own data file</h3><p style="margin:6px 0">Everything you enter here can live in one file that only you hold, locked with a passphrase only you know. Next time, on any device, open the file to pick up where you left off. Nothing needs to stay on this computer.</p><p class="small" style="margin:0 0 8px">Your passphrase is never stored or sent anywhere, and it can’t be recovered. Lose it and the file can’t be opened, by anyone.</p><div class="row"><button class="pri" data-a="vfnew">Create my data file</button><button data-a="vfopen">I already have one</button><button class="ghost" data-a="vfskip">Skip for now</button></div></section>'
        : '<section class="panel" style="margin-bottom:16px"><h3 style="margin:0">Coming back?</h3><p class="small" style="margin:4px 0 8px">Open your Next Gig data file and its passphrase to pick up where you left off. It opens on this device only.</p><button class="mini pri" data-a="vfopen">Open my data file</button></section>') +
      '<section class="panel" style="margin-bottom:16px"><h3 style="margin:0">See how it works first</h3><p class="small" style="margin:4px 0 8px">Follow Jordan, a made-up job seeker, from Where am I to hired in eight short steps. Nothing is saved, and your own data is set aside untouched. Exit any time to remove the sample.</p><button class="mini" data-a="demostart">Start the sample walkthrough</button></section>') +
  `<section class="panel" role="region" aria-label="A call with Fo" style="margin-bottom:16px;border:2px solid var(--blue)"><h3 style="margin:0">A call with Fo</h3><p class="small" style="margin:4px 0 8px">${FO_GUIDE_INTRO}</p><a class="btn mini pri" href="#guide">Talk to Fo</a></section><section class="panel" style="margin-bottom:16px"><h3 style="margin:0">First, where are you?</h3><p class="small" style="margin:4px 0 8px">Ten honest minutes on how you feel, what matters to you and what’s next. Private to you.</p><a class="btn mini pri" href="#reflect">Check where I am</a></section>` +
  V.load() +
  '<div style="margin-top:32px">' +
  V.journey() +
  '</div>';
// ADR 0015: a first visit leads with a short numbered list; everything else folds under More ways to start (issue #62).
// Where am I is step 1 and optional: later steps stay open if it is skipped.
V.start = () => {
  if (DEMO) return V.startAll();
  const p = S.profile,
    R = S.reflect || {},
    d0 = !!(
      (R.checks && R.checks.length) ||
      (R.values && R.values.length) ||
      (R.best && String(R.best).trim()) ||
      (R.next && String(R.next).trim())
    ),
    d1 = !!(p.former || p.domain || p.wins || (S.kit && (S.kit.fullname || S.kit.phone))),
    d2 = !!p.target,
    d3 = S.jobs.some((j) => j.next),
    all = d0 && d1 && d2 && d3;
  const st = (n, done, title, mins, body) =>
    `<li class="frstep" style="margin:0 0 14px"><h3 style="margin:0">${done ? '<span aria-hidden="true">✓ </span>' : ''}${title} <span class="small">${done ? '(done)' : '(about ' + mins + ' min)'}</span></h3>${done ? '' : body}</li>`;
  const pick = ROLES.slice(0, 6)
    .map(
      (r, i) =>
        `<button class="mini${p.target === r.n ? ' pri' : ''}" data-a="target" data-i="${i}" aria-pressed="${p.target === r.n}">${esc(r.n)}</button>`,
    )
    .join('');
  const save =
    d1 && (d2 || d3) && !FILE && vfAsk()
      ? `<section class="panel" role="region" aria-label="Save your progress" style="margin-bottom:16px"><h3 style="margin:0">Save your progress</h3><p class="small" style="margin:4px 0 8px">Keep everything in one file locked with a passphrase only you know, and open it on any device later.</p><div class="row"><button class="mini pri" data-a="vfnew">Create my data file</button><button class="mini ghost" data-a="vfskip">Not now</button></div></section>`
      : '';
  return (
    `<section class="panel" role="region" aria-label="Start in 10 minutes" style="margin-bottom:16px;border:2px solid var(--blue)"><h2 style="margin:0 0 4px">${all ? 'You are set up' : 'Start in 10 minutes'}</h2><p class="small" style="margin:0 0 12px">${all ? '<a href="#today">Today</a> has your plan. When you want to, <a href="#reflect">check where you are</a>: a private check-in.<br>How was getting started? <button class="mini ghost" data-a="fb" data-k="Idea or comment" data-n="Get started">Tell us in a minute</button>' : 'Four steps. Each one is saved as you go.' + (FILE ? '' : ' Already have a data file? <button class="mini ghost" data-a="vfopen">Open it</button>')}</p>` +
    (all
      ? ''
      : `<ol style="padding-left:20px;margin:0">` +
        st(
          1,
          d0,
          'Where am I',
          2,
          `<p class="small" style="margin:4px 0 8px">Before any tactics: how you feel, what you want, what is next. Can you name three things you want in a next role, or are you just escaping the last one?</p><a class="btn mini pri" href="#reflect">Check where I am</a>`,
        ) +
        st(
          2,
          d1,
          'Your story, loaded by Fo',
          3,
          `<p class="small" style="margin:4px 0 8px">Tell Fo where your resume lives, or drop it in. Fo reads it, fills your fact sheet, and you check every field before it is kept.</p><a class="btn mini pri" href="#start" data-a="frmore" data-n="story-load">Let Fo load my story</a> <label class="btn mini ghost" style="cursor:pointer">Upload my resume<input type="file" class="rfile" accept=".pdf,.docx,.doc,.txt,.md,.rtf,application/pdf" style="position:absolute;opacity:0;width:1px;height:1px"></label> <a class="btn mini ghost" href="#start" data-a="frmore">Other ways: paste text, LinkedIn, voice</a><p class="note" style="margin:6px 0">Manual upload reads your file on this device first. In the Claude artifact, its text goes to Claude to sort into fields; it does not go to Fo.</p>`,
        ) +
        st(
          3,
          d2,
          'Where you are headed',
          2,
          `<p class="small" style="margin:4px 0 8px">Pick the role you want next. You can change it any time. Not sure which? Fo reads your fact sheet and narrows the list with you.</p><div class="row">${pick}</div><p class="small" style="margin:6px 0 0"><a href="#roles">See all AI roles</a></p>`,
        ) +
        st(
          4,
          d3,
          'Your first move',
          5,
          `<p class="small" style="margin:4px 0 8px">Add one role you will go after, with a date to follow up. Fo files it in your pipeline, writes the tracker row, and keeps the follow-up moving.</p><button class="mini pri" data-a="addjob">Add my first role</button>${S.jobs.length ? ' <a class="small" href="#pipeline">Or add a follow-up date to a role you have</a>' : ''}`,
        ) +
        '</ol>') +
    `</section>` +
    save +
    `<details id="frmore" ${all || PARSE || parseBusy ? 'open' : ''} style="margin-top:8px"><summary style="cursor:pointer;font-weight:600;padding:8px 0">More ways to start: sample walkthrough, A call with Fo, Where am I, Load my story and the step-by-step walkthrough</summary><div style="margin-top:12px">` +
    V.startAll() +
    `</div></details>`
  );
};
V.data =
  () => `<h2>Your data</h2><p class="lede">${mode === 'cloud' ? 'You are signed in. Your entries are saved privately to your own Claude login. No one else can see them, the AIGovOps Foundation included.' : 'Your entries are saved in this browser on this device. Open the app from its claude.ai link and sign in to keep a private copy you can reach anywhere. On iPhone and iPad, Safari can clear a site’s saved data after 7 days without a visit: save your data file now and then, or add Next Gig to your Home Screen.'} Export a backup to move devices or share with a coach.</p><p class="small">When you use a built-in feature powered by Claude (resume import, Autopilot drafts or interview prep), the text it needs is sent to Claude. Hand to Wajo sends that task to Fo in your Wajo account. Contact lists in Buddy search stay in this browser.</p><p class="small">The data file stays yours and portable. The tracker sheet and fact sheet are the record Fo keeps current.</p>
<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))">
<section class="panel" style="grid-column:1/-1;border-color:var(--blue)"><h3>My data file: everything in one locked file</h3><p class="small" style="margin-top:0">Save one file with all your data, locked with a passphrase only you know. Next time, on any device, open the file to pick up where you left off. You can keep nothing in this browser or account at all: your file is your copy.</p><div class="row"><button class="pri" data-a="vfsave" ${vfBusy ? 'disabled' : ''}>${FILE ? 'Save my data file' : 'Lock and save my data file'}</button><button data-a="vfopen">Open my data file</button></div><p class="note">The file is locked on this device with AES-256 before it is saved, and opened on this device; it is never uploaded. If you forget the passphrase, nobody can open it.</p></section>
<section class="panel"><h3>Back up</h3><p class="small" style="margin-top:0">Backups include your profile, pipeline, contacts, pod and answers. They don't include interview library documents or buddy lists.</p><div class="row"><button class="pri" data-a="export">Download backup</button><button data-a="copyjson">Copy backup</button><button data-a="copycsv">Copy pipeline as CSV</button></div><p class="note">${storeOk ? 'Saving automatically in this browser.' : 'This browser is not saving. Copy a backup before you close the page.'}</p></section>
<section class="panel"><h3>Restore</h3><label>Backup file<input type="file" id="imp" accept=".json,application/json"></label><label>Or paste a backup<textarea id="impt" placeholder='{"v":1,...}'></textarea></label><button data-a="importtxt">Restore from pasted text</button></section>
<section class="panel"><h3>Community</h3><label>Community name<input id="cm-name" data-pf="community" value="${esc(S.profile.community)}"></label><label>Community link (https)<input id="cm-url" data-pf="communityUrl" value="${esc(S.profile.communityUrl)}" placeholder="https://"></label></section>
${mode === 'cloud' && LOCAL_HAS ? `<section class="panel"><h3>Data from this device</h3><p class="small" style="margin-top:0">This browser has entries saved before you signed in.</p><button data-a="pulllocal">Copy them into my account</button></section>` : ''}<details class="panel"><summary style="cursor:pointer;font-weight:700">What changed</summary><ul style="margin:8px 0 0;padding-left:20px;font-size:15px"><li>Dec 10, v9: a sample walkthrough with Jordan, a made-up job seeker, that never touches your own data; buddy lists kept per login on shared browsers.</li><li>Dec 10, v8: guided sign-up for each tool, with the questions it asks and your own answers ready to copy.</li><li>Dec 10, v7: new Where am I step (feelings check-in, values, what you enjoy, what’s next, free self-assessment tools, support lines); made clear that pods and coffee asks are self-organizing and AIGovOps hosts, matches and stores nothing.</li><li>Dec 10, v6: fixes from the open-source code review (share links, restore, delete, Google Contacts import, data notices).</li><li>Dec 10, v5: security and privacy fixes from the red team; simpler navigation; Hired step; posting tailor; scam checklist.</li><li>Dec 10, v4: Autopilot, Hand to Wajo, hired story, Coffee asks.</li><li>Dec 10, v3: Load my story, buddy search, voice mode.</li><li>Dec 10, v2: sign-in, step-by-step walkthrough, interview prep agent.</li><li>Dec 10, v1: first release.</li></ul></details><section class="panel"><h3>Start over</h3><p class="small" style="margin-top:0">${S.sample ? 'You are on sample data.' : 'Your own data is loaded.'}</p><div class="row"><button data-a="clear" data-step="0">Delete all my data</button><button class="ghost" data-a="wipelocal" data-step="0">Remove from this browser</button><button class="ghost" data-a="demostart">Try the sample walkthrough</button></div></section></div>`;
