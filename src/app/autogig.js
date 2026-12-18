/* ---------- Automate your next gig with Wajo and Fo (#autogig) ----------
   A static guide page: every line is fixed text written here, nothing stored is shown and
   nothing is sent. The only action copies one of the fixed briefs below to the clipboard,
   for the member to paste into their own Fo chat. Adapted from Wajo's public playbook
   "The Next Gig Program: 50 ways Wajo Pro runs a job hunt" (Dec 17, 2026), with the
   personal details taken out. No outcomes are promised. */
const AG_SRC = 'https://wajo.ai';
// [stage, one line on what Fo carries in it, plays: [title, what Fo does, what stays yours, brief, tip]]
const AG_STAGES = [
  [
    'Find the gig',
    'Fo reads the job mail and watches the career pages, so nothing worth your time gets lost.',
    [
      [
        'Turn job digests into a live pipeline',
        'Reads every posting in a forwarded digest and adds one row per posting to your tracker, marked fit, pending or skipped with a reason.',
        'You read a one-line summary of what is worth your time.',
        'Every job digest email I forward: log each posting into my pipeline sheet with date seen, company, role, posting URL, pay, status, evidence or blocker, and the digest it came from. Mark anything below my target level as skipped and say why. Then give me a one-line summary.',
        'The “why skipped” column becomes your filter. Feed it back and the sorting sharpens every week.',
      ],
      [
        'A standing watch on your target companies',
        'Watches the career pages of the companies you name and texts you only when a new, qualifying role posts.',
        'You name the companies and the bar a role has to clear.',
        'Watch these companies’ career pages for [level and kind of role] roles: [company list]. Text me only when a new posting appears, with the role title, location and link.',
        'Watch the role, not the company. “Director-or-above AI governance” filters better than “anything at a big name”.',
      ],
      [
        'Check the pay band before you spend an evening',
        'Reads the posted band and compares it with the floor you gave once.',
        'You state your floor once, in writing.',
        'My pay floor is [amount]. For any posting I send you, read the listed band and tell me in one line: in range, stretch, or below floor.',
        'State the floor once. Fo screens every posting against it and stops bothering you with the ones that fail.',
      ],
      [
        'Never apply twice by accident',
        'Checks your tracker and confirmation emails when you ask “did I already apply to X?”.',
        'You ask before you start a form.',
        'Before I start an application, check my pipeline sheet and my confirmation emails: did I already apply to [company, role]? Give me the date, the status and the confirmation if there is one.',
        'Ask before you burn an evening on the form. Duplicates read as disorganization.',
      ],
      [
        'Recruiter emails answered the day they arrive',
        'Drafts a reply in your voice, interested but specific, and leaves it in your drafts.',
        'You approve; it sends from your own email.',
        'Draft a reply to this recruiter email in my voice: interested, specific about fit, and asking for the band and the next step. Leave it as a draft for my OK.',
        'Reply inside 24 hours. Recruiters triage by response speed.',
      ],
    ],
  ],
  [
    'Position yourself',
    'One fact sheet feeds every resume, letter and profile, so the story never drifts.',
    [
      [
        'One master fact sheet, many tailored resumes',
        'Writes a resume variant for a posting where every claim traces back to your fact sheet, and saves it to your resumes folder.',
        'You keep the fact sheet true.',
        'Using my master fact sheet, tailor my resume for this posting for a [target title] role. Keep every claim sourced from the sheet. Save it in my resumes folder with today’s date.',
        'Variants are cheap; truth drifts are expensive. One source of truth beats five half-kept resumes.',
      ],
      [
        'A check that catches what tired eyes drop',
        'Compares an edited resume with the fact sheet and lists every claim that changed, drifted or vanished.',
        'You fix or accept each flag.',
        'Compare this resume with my master fact sheet. List every claim that changed, drifted or disappeared.',
        'Never send a variant Fo has not checked. The flag costs a minute; a wrong resume costs the role.',
      ],
      [
        'Headline and LinkedIn that match the resume',
        'Drafts a headline, an About section and three experience lines from the fact sheet.',
        'You approve the words and paste them into LinkedIn yourself.',
        'From my fact sheet, draft a LinkedIn headline, an About section and three experience lines that match my resume’s positioning. I will paste them myself.',
        'LinkedIn is the one place you paste yourself. Fo writes, you press the button, and the voice stays yours.',
      ],
      [
        'Cover letters written from the posting’s own words',
        'Maps your evidence onto each stated requirement, using one letter you like as the voice anchor.',
        'You approve before anything is sent.',
        'Here is a posting and one cover letter I like. Draft a letter that answers each stated requirement with evidence from my fact sheet, in the voice of my sample. Do not send it.',
        'One letter you would actually sign beats any template.',
      ],
    ],
  ],
  [
    'Apply',
    'Fo fills the forms; the review page is the gate, and nothing submits without your yes.',
    [
      [
        'Accounts where you have none',
        'Signs in, or creates a candidate account with the email you named, and fills the application.',
        'You authorize account creation once, in writing, naming the email.',
        'For job sites where I have no account, create my candidate account with [my main email], complete the application from my fact sheet, and stop at the review page for my approval.',
        'One written sentence naming the email unblocks dozens of career portals.',
      ],
      [
        'The review page is the gate',
        'Fills the form completely and sends you a screenshot of the review page.',
        'One yes, and it submits. No yes, nothing goes.',
        'Fill this application completely, then send me a screenshot of the review page and wait. Submit only after I say “go”.',
        'Your yes covers that one application, including any fee it shows. No second ask, no surprise.',
      ],
      [
        'Batch the prep, keep the yes per send',
        'Preps a list of applications in parallel, each stopping at its own review page.',
        'You approve each one.',
        'Prep these applications: [list]. Stop each at its own review page and give me a status table: ready for my go, blocked, or submitted.',
        'Batching is where the hours come back. The approval stays per send, so nothing goes out you did not see.',
      ],
      [
        'Screening questions in your voice',
        'Drafts answers to each screening question from your fact sheet.',
        'You edit the long answers that carry judgment.',
        'Draft answers to these screening questions from my fact sheet. Mark the ones that need my judgment and do not submit anything.',
        'Let Fo do short answers at speed and keep your voice on the long ones. That split is where authenticity survives.',
      ],
      [
        'The same-day follow-up note',
        'Drafts a three-sentence note to the recruiter on submit, as a reply on the existing thread.',
        'You approve it.',
        'I just applied to [role at company]. Draft a three-sentence note to the recruiter: name the role, one line of fit, one line of availability. Reply on our existing thread, as a draft for my OK.',
        'Three sentences. Anything longer reads as form mail.',
      ],
    ],
  ],
  [
    'Track and follow up',
    'One tracker is the record, and every chase is scheduled once, not nagged.',
    [
      [
        'The tracker is the record, not memory',
        'Adds a row for every application action: date, company, role, link, pay, status, confirmation.',
        'You start the sheet and tell Fo it is the record.',
        'This sheet is my job-search record. Every application action you take adds or updates its row: date, company, role, posting URL, pay, status, evidence or blocker, confirmation.',
        'When you and Fo disagree about a fact, the record wins. Update the sheet, not the chat.',
      ],
      [
        'Chases that do not become nagging',
        'Schedules one follow-up for a pending application, and reports the silence if none comes back.',
        'You choose the next move: a different channel or a different person.',
        'For each application pending more than [number] days, schedule one follow-up for my OK. If there is still no reply, tell me instead of sending again.',
        'One chase per cycle. After that, change the channel or the person, never resend the same email.',
      ],
      [
        'A weekly digest of open loops',
        'Reads your mail and calendar once a week and reconciles the tracker.',
        'You pick the slot and act on the to-do options.',
        'Every [day and time], read my mail and calendar, reconcile my pipeline sheet, and send me a short digest: submitted this week, who is quiet, what is blocked, and my to-do options.',
        'Same time every week. The habit is the value.',
      ],
      [
        'Know what stays yours',
        'Maps which steps need your identity, presence or signature, does the rest, and hands you each of those steps ready to go.',
        'You do the steps marked yours.',
        'For this task, list which steps need me personally (identity, signature, being there). Do everything else and hand me my steps, ready to go.',
        'Automate the ninety percent and name the ten percent. Half-automated is worse than either.',
      ],
    ],
  ],
  [
    'Network and community',
    'Fo keeps people warm and logistics moving, and every ask still goes out in your voice.',
    [
      [
        'Warm re-intros, on a schedule',
        'Checks your last contact with someone, drafts a re-intro and proposes two times that fit your calendar.',
        'You approve.',
        'Draft a re-intro to [name] in my voice, mentioning when we last spoke, and propose two times that are free on my calendar. Draft only.',
        'Re-intro within ninety days of the last contact, or lead with something new you can give them.',
      ],
      [
        'Intro requests you would be proud to send',
        'Lists the warm paths it can actually see into a target company and drafts the ask.',
        'You pick the path; the draft goes out as yours.',
        'Who do I know at [company]? List the warm paths you can see in my mail and contacts, and draft an intro ask for the one I pick.',
        'Never name someone who has not agreed to it. The ask is warm only when the warmth is real.',
      ],
      [
        'Coffee-meeting briefs',
        'Builds a one-page brief on the person from what they have published, with sources.',
        'You read it in four minutes.',
        'Brief me on [name] before [day]: one page, from what they have published and posted recently, each point with its link.',
        'Cite the post, not the profile. What someone recently wrote tells you more than their headline.',
      ],
      [
        'Posts written from receipts',
        'Drafts a LinkedIn post anchored to a real piece of your work, hook first.',
        'You approve or edit, and post it yourself.',
        'Draft a short LinkedIn post about [link to a real piece of work], hook first, specific facts only, no adjectives about myself.',
        'Write from receipts, not adjectives.',
      ],
    ],
  ],
  [
    'Interview to offer',
    'Fo preps, schedules and drafts; the numbers and the final words are yours.',
    [
      [
        'The company brief, the night before',
        'Builds a page per interview: what the company shipped, what the interviewers published, and the posting’s keywords mapped to your stories.',
        'You read it the night before and skim it in the morning.',
        'Build me an interview brief for [company, round]: what they shipped recently, what my interviewers have published, and the posting’s keywords mapped to my stories. Link every claim.',
        'Memorized briefs sound rehearsed. Read, then skim.',
      ],
      [
        'Mock interviews from the actual posting',
        'Ranks likely questions with a STAR story for each from your fact sheet, and marks the three to rehearse hardest.',
        'You rehearse the top three out loud.',
        'From this posting, build a mock interview: fifteen questions ranked by likelihood, a STAR story for each from my fact sheet, and mark the three I should rehearse hardest.',
        'Depth on the likely killers beats shallow coverage of all fifteen.',
      ],
      [
        'Panel scheduling across time zones',
        'Proposes two or three options per panelist and protects your prep time.',
        'Holds land on your yes.',
        'Here are the panelists and their windows: [list]. Propose two or three options per person, keep 30 minutes free before round one, and hold nothing until I say yes.',
        'Thirty protected minutes before round one are worth more than an extra mock.',
      ],
      [
        'Thank-you notes the same evening',
        'Drafts one note per interviewer, each naming one specific thing that person said.',
        'You approve, and they go.',
        'I just finished the [company] round with [names]. Draft one thank-you note per person, each naming one specific thing they said. Drafts for my OK.',
        'One specific detail per note. A generic thank-you proves you were not listening.',
      ],
      [
        'Offers on one table',
        'Puts base, band, bonus, equity, time off and remote policy side by side, with the gaps against your floor flagged.',
        'You set the target and the walk-away.',
        'Put these offers in one table: base, band, bonus, equity, time off, remote policy. Flag every gap against my floor of [amount].',
        'Compare against the floor you set in week one, not the mood of the week you are having.',
      ],
      [
        'Negotiation drafts where you own the numbers',
        'Drafts the counter, citing the posting’s own band and market sources.',
        'You approve the words and the numbers together. Nothing commits without your explicit yes.',
        'My target is [amount] and my walk-away is [amount]. Draft a counter email citing the posting’s listed band and sourced market ranges. Do not send it.',
        'Fo looks things up; you commit. Keep it that way and you will never send something you did not mean.',
      ],
    ],
  ],
  [
    'Land and juggle',
    'Fo carries the paperwork and the rest of life, so the new job starts well and your evenings stay yours.',
    [
      [
        'A first-90-days plan before day one',
        'Drafts a reading list, a map of who matters and a 30/60/90 plan from the offer and the org context.',
        'You mark the three bets that matter.',
        'From this offer and what I know about the org, draft a 30/60/90-day plan, a reading list and a map of the people I should meet first.',
        'Write your day-one questions before day one.',
      ],
      [
        'Paperwork and checks, chased once',
        'Lists what the background-check and start-date paperwork needs from you, and schedules one reminder each.',
        'You send what only you can send.',
        'Here are the background-check and onboarding requests. List what is needed from me with due dates, and set one reminder for each.',
        'One reminder each, not three.',
      ],
      [
        'The announcement, done right',
        'Drafts the announcement post and personal thank-yous to the people who actually helped.',
        'You approve each one.',
        'I signed. Draft a short announcement post, and personal thank-you notes to [names], each naming something real that person did. Drafts only.',
        'Thank the five who actually helped, personally, not the five hundred generically.',
      ],
      [
        'Delegate the errands, keep the search',
        'Runs recurring life admin with the same ask-first rules.',
        'Your evenings stay yours.',
        'Take over these recurring errands with the same rules as my job search, asking me before any payment or send: [list].',
        'Burned-out candidates interview like burned-out candidates.',
      ],
    ],
  ],
];
const AG_PRO =
  'Own my job pipeline: watch my target career pages, log every posting to my tracker, prep applications to the review page, and ask me before any send. Stay draft-only for the first week.';
// The order here is the order the Copy buttons are drawn in: every stage's plays, then Pro.
const AG_BRIEFS = AG_STAGES.flatMap((s) => s[2].map((p) => p[3])).concat(AG_PRO);
const AG_RULES = [
  [
    'Fo looks things up and drafts; you commit.',
    'Every send, submit, payment and signature waits for your yes.',
  ],
  [
    'One record.',
    'Your tracker sheet is the truth. Next Gig’s Pipeline takes Fo’s update line, and you check each change.',
  ],
  [
    'Start draft-only.',
    'Trust Fo with sends only after a week of clean reviews, and loosen one permission at a time.',
  ],
  [
    'One chase, then change tactic.',
    'No repeat emails, no nagging, and every watch ends at the first reply.',
  ],
  [
    'Your voice on what carries judgment.',
    'Long answers, LinkedIn, the last slide and the final numbers stay yours.',
  ],
  ['Real people only.', 'Never name someone in an ask who has not agreed to it.'],
];
V.autogig = () => {
  let n = 0;
  const brief = (b) => {
    const i = n++;
    return `<blockquote class="small" style="margin:8px 0;padding:8px 12px;border-left:3px solid var(--acc)">${esc(b)}</blockquote><button type="button" class="mini ghost" data-a="agcopy" data-i="${i}">Copy this brief for Fo</button>`;
  };
  return `<h2>Automate your next gig with Wajo and Fo, end to end</h2><p class="lede">Fo, the assistant at <a href="${AG_SRC}" target="_blank" rel="noopener">Wajo.ai</a>, can carry most of the legwork of a job hunt: reading job mail, tailoring resumes, filling applications, keeping the record, chasing once, prepping interviews and drafting the offer reply. You keep every decision. This page is the whole journey in seven stages, with a brief for each play that you can paste into your own Fo chat.</p>
<section class="panel" style="margin-bottom:16px;border:2px solid var(--acc)"><h3 style="margin-top:0">Start in three steps</h3><ol style="margin:0;padding-left:20px"><li><b>Get Fo.</b> Join <a href="${esc(WAJO)}" target="_blank" rel="noopener">Wajo</a>${WAJO_OFFER ? '' : ' (wajo.ai)'} and connect your email, calendar and a spreadsheet for your tracker.${WAJO_OFFER ? `<br><span class="small">${esc(WAJO_NOTE)} Or use the plain link: <a href="https://wajo.ai" target="_blank" rel="noopener">wajo.ai</a>.</span>` : ''}</li><li><b>Hand Fo the whole plan.</b> In <a href="#setup">Pick your tools</a>, use <i>Copy the end-to-end plan for Fo</i>. Fo works through the stages and pauses after each one until you reply “go”. From the claude.ai link with Wajo connected, you can send it, say “go”, read Fo’s update and start a voice call with Fo from there.</li><li><b>Add the plays you want.</b> Pick plays below and paste their briefs to Fo. Fill in the [brackets] first. Fo’s updates come back into <a href="#pipeline">Pipeline</a>, where you check each change.</li></ol></section>
<h3>The rules that make it safe</h3><p>Enforced, not promised: these rules describe how Fo already behaves.</p><p>These rules apply in Wajo; Next Gig cannot enforce Wajo permissions. Check your settings and keep approval required for every send.</p><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr));margin-bottom:16px">${AG_RULES.map(([h, d]) => `<section class="panel"><b>${esc(h)}</b><p class="small" style="margin:4px 0 0">${esc(d)}</p></section>`).join('')}</div>
<nav class="panel" aria-label="Stages on this page" style="margin-bottom:16px"><b>The seven stages:</b> ${AG_STAGES.map(([t], i) => `<button type="button" class="mini ghost" data-a="agjump" data-i="${i}">${i + 1}. ${esc(t)}</button>`).join(' ')}</nav>
${AG_STAGES.map(([t, d, plays], i) => `<section id="ag-${i}" style="margin-bottom:18px"><h3 tabindex="-1" style="font-size:20px;margin:6px 0 4px"><span class="small">${String(i + 1).padStart(2, '0')}</span> ${esc(t)}</h3><p class="small" style="margin:0 0 10px">${esc(d)}</p>${plays.map(([pt, fo, you, b, tip]) => `<article class="panel" style="margin-bottom:10px"><h4 style="margin:0 0 6px">${esc(pt)}</h4><p style="margin:0 0 4px"><b>Fo does:</b> ${esc(fo)}</p><p style="margin:0 0 4px"><b>You do:</b> ${esc(you)}</p>${brief(b)}<p class="small" style="margin:8px 0 0"><b>Tip:</b> ${esc(tip)}</p></article>`).join('')}</section>`).join('')}
<section class="panel" style="margin-bottom:16px"><h3 style="margin-top:0">What Wajo Pro adds</h3><p>Wajo lists Pro as coming soon. As Wajo describes it, Pro adds custom-built agents and heavier workloads. Everything above runs on today’s Wajo.</p><ul style="margin:0;padding-left:20px"><li><b>A custom pipeline agent.</b> One agent that owns your job pipeline: it watches target career pages, logs every posting, preps applications to the review page and asks before any send. Run it draft-only for a week, then loosen permissions once its record is clean.</li><li><b>Heavier workloads.</b> More portals at once and always-on watches, with the same one-yes-per-send rule.</li><li><b>Fo from your other AI tools.</b> Fo works inside other AI tools over MCP, so the same tracker updates wherever you start a task. Next Gig already uses this from its claude.ai link.</li></ul>${brief(AG_PRO)}</section>
<section class="panel"><h3 style="margin-top:0">Good to know</h3><ul style="margin:0;padding-left:20px"><li>Copy puts a brief on your clipboard only. Next Gig sends nothing to Wajo unless you press one of the Fo buttons in <a href="#setup">Pick your tools</a>, and runs nothing on a timer. Any schedule or watch above runs in your own Wajo account, under Wajo’s terms, until you tell Fo to stop.</li><li>Fo cannot post to LinkedIn or X for you, and some steps always need you: your identity, a signature, an interview.</li><li>The plays are adapted from Wajo’s own guide, <a href="${AG_SRC}" target="_blank" rel="noopener">The Next Gig Program: 50 ways Wajo Pro runs a job hunt</a>. Next Gig offers steps that improve your odds; no outcome is guaranteed.</li><li>Something here did not work for you? <button type="button" class="mini ghost" data-a="fb" data-n="Automate with Fo">Send feedback</button>.</li></ul></section>`;
};
