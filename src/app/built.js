/* ---------- How I built this (#built) ----------
   A static story page: every line is fixed text written here, nothing stored is shown.
   Keep it to facts from the repository's history; no invented quotes or numbers. */
const BUILT_REPO = 'https://github.com/aigovops-foundation/next-gig-ai';
const BUILT_STARS = [
  [
    'Claude',
    'Anthropic’s AI, working as a coding agent',
    'Built the app from the first version to today: every screen, the data file, the file safety check, the guided interview and the tests. Wrote the decision records (ADRs) and fixed the issues from each review. Claude also ran the council and red-team reviews before the code went public.',
    'https://www.anthropic.com/claude',
  ],
  [
    'Devin',
    'Cognition’s AI software engineer',
    'Devin’s review bot reads every pull request before it is merged. Devin sessions built the src/ build that turns the source into one file (PR 44), added iPhone WebKit and accessibility tests (PR 75), and drew the architecture map (PR 77). That map found a real bug: a data file saved with non-default settings could not be opened again (issue 79, fixed in PR 80).',
    'https://devin.ai',
  ],
  [
    'Wajo.ai',
    'Fo, the assistant that gets things done',
    'Fo is the agent inside Next Gig: Hand to Wajo, Have Wajo book the coffee, and the Fo plan that walks the whole job hunt stage by stage. Fo checks every draft with you before anything is sent, and asks again before passwords, payments and submits.',
    'https://wajo.ai',
  ],
];
const BUILT_DAYS = [
  [
    'Dec 10',
    'From prototype to open source',
    'The first versions went up in one day. A council review and a red-team review found problems to fix before sharing (an injection path through restored backups, unpinned scripts, a wrong “nothing is sent” promise, an incomplete delete). Those were fixed first; then the code moved to a public repository with the foundation’s licences, security policy and CI.',
  ],
  [
    'Dec 10',
    'Devin joins the team',
    'Devin’s review bot started reading every pull request, and the Claude + Devin squad plan set out who does what. Lesson learned the hard way: merging before Devin’s review finished missed two real findings, so now every PR waits for the review.',
  ],
  [
    'Dec 11',
    'One source, one file',
    'Devin split the single 3 MB page into src/ modules with a build that produces the same file byte for byte (ADR 0004). The Fo end-to-end plan and the guided interview with a file safety check followed.',
  ],
  [
    'Dec 12',
    'A joint review',
    'Claude and Devin reviewed the whole project together: 13 fixes and 7 improvements, filed as issues 49 to 68. The top one, losing data on a phone, was fixed first (ADR 0014). Every P0 and P1 issue was closed that day.',
  ],
  [
    'Dec 12–14',
    'Polish from the list',
    'Smaller fixes from the review, now in review themselves: clearer resets, passphrase hints, buddy-list expiry warnings, email-tracking filters and a paste fallback for blocked resumes.',
  ],
];
const BUILT_FACTS = [
  ['Dec 10–14, 2026', 'five days, start to now'],
  ['58', 'pull requests opened; 53 merged by Dec 14'],
  ['15', 'decision records (ADRs) in docs/decisions'],
  ['5', 'pull requests written by Devin sessions'],
];
const BUILT_STORY = [
  [
    'The kit hands every searcher the plan',
    [
      'Next Gig is a single web page that acts like a career coach who never sleeps. Its first week is stabilization, not panic: file for unemployment, read the separation agreement before signing it, note when health coverage ends, set your runway, and take a two-minute check-in on how you actually are. Days 8 to 30 rebuild your signal: rewrite your headline and About around target-role outcomes, build one proof-of-work artifact, finish one credential the target employers actually name, and set up your agents.',
      'Then it does the part software usually forgets: people. Searchers join pods of four to six with a weekly 45-minute stand-up and a shared tracker, write a one-line target, and ask everyone in their network for three introductions. The foundation runs no servers for the kit and holds no data; pods and coffee asks are organized by the people in them, and no one from the foundation will ever ask a member for payment or a password in a direct message. It is free to share, and it changes from members’ feedback.',
    ],
  ],
  [
    'Claude wrote the first working page',
    [
      'The kit’s official link is a <a href="https://claude.ai/artifact/CDGJ3qaNFpi51WZoGndX3w" target="_blank" rel="noopener">Claude artifact</a>. The playbook, the day-by-day plan, the pod stand-up, the ten-question story profile: drafted in conversation with Claude, until what came out was not a slide deck but a working page a stranger can open and use today. That is the first lesson for anyone building for a community: a frontier model can hold the whole plan in one artifact, and the plan can ship the same week it was written.',
    ],
  ],
  [
    'Devin keeps it alive between releases',
    [
      'A page that serves a community has to keep up with that community. Feedback arrives as tickets in the foundation’s site repository, and Cognition’s Devin, an AI software engineer, picks them up from there: it reads the ticket, makes the change, opens a pull request, and comments and closes the loop. A human still presses merge, on purpose. The current page is a version 0.1.0 preview, and it will keep changing for exactly this reason, because the fastest maintenance loop in open source is a text message away.',
    ],
  ],
  [
    'Wajo runs the playbook, and Pro gives the assistant a phone and a wallet',
    [
      'A kit tells you what to do. Doing it, every day, is the hard part, and that is where <a href="https://wajo.ai" target="_blank" rel="noopener">Wajo.ai</a> comes in. Wajo is the AI executive assistant running Next Gig’s playbook for one of the people who built it: three times a day it screens every lead that lands, from role digests to LinkedIn alerts to recruiter mail. It checks each promising posting on the employer’s own site before trusting what an aggregator claims about pay or location. It applies on the company’s portal. It parks anything that needs a human answer instead of guessing. And it logs every miss with a one-line reason, so the searcher can always see why nothing was wasted on it. In its first days on the job it submitted three applications and put every rejection on the record next to the hits, on a tracker and dashboard the searcher can audit line by line.',
      'Wajo Pro, the upcoming tier, turns that from an assistant into a full-service run with two pieces that matter most in the interview stretch. The first is a fixed phone line: the assistant carries its own real phone number, so recruiters and interview coordinators call and text a line that belongs to the assistant. It answers, schedules the interview slots, confirms the details, and sends the reminders, and your personal cell stays yours. The second is a virtual credit card: when a step needs money, a booking, a deposit, a subscription, the assistant pays through a card it mints for that purchase, inside a limit you set, and your card number never reaches the vendor. For the two weeks when interviews pile up and someone has to call three offices before noon, an assistant with its own phone and its own capped wallet is the difference between managing the process and drowning in it.',
    ],
  ],
  [
    'What the three together say to the global community',
    [
      'The story the three tools tell together is bigger than one kit. Claude showed a frontier model can hold a complete playbook in a single artifact anyone can open. Devin showed an AI engineer can turn community feedback into reviewed changes without a release cycle. Wajo showed an assistant can carry a multi-week, real-world workflow of screen, verify, apply, track and follow up, and stay auditable the whole way; with Pro, it holds the phone and the budget too. Each stayed in its lane, and the seams held. For anyone building AI for real work, that combination is a template: build the plan with one model, let an engineer agent maintain it, and put an accountable agent with its own phone and wallet on the daily execution.',
    ],
  ],
  [
    'The press paragraph, ready to lift',
    [
      'Wajo.ai, the AI executive assistant built by a team of ex-DeepMind researchers, is the operator layer of Next Gig, a free and open-source job-hunt kit from the AIGovOps Foundation that was written with Claude and is maintained by Cognition’s Devin. With Wajo Pro, the assistant gets its own fixed phone line and its own virtual credit card capped at a limit the user sets: recruiters and interview coordinators call a real line that belongs to the assistant, which schedules the interviews, confirms the details and sends the reminders, and every authorized purchase runs through a card minted for that purchase, never the user’s card number. It is a working example of agentic AI that follows through for weeks, makes real calls, pays only what it was authorized to pay, and never uses its user’s data to train third-party models.',
    ],
  ],
  [
    'The invitation',
    [
      'Next Gig is free to share, and it is built from members’ feedback: if something changed or did not work, <a href="https://aigovops-foundation.github.io/next-gig-ai/" target="_blank" rel="noopener">tell the foundation</a>. And if you are searching right now, keep the kit’s first rule. Never search alone.',
    ],
  ],
];
V.built =
  () => `<h2>How I built this</h2><p class="lede">I built Next Gig in five days, working with three AIs. I set the goal, made the calls and pressed merge. Claude, Devin and Wajo.ai did the heavy lifting, and checked each other’s work. Everything here is in the <a href="${BUILT_REPO}" target="_blank" rel="noopener">public repository</a>, so you can check it.</p><p class="small" style="margin-top:-8px">— Bob Rapp, AIGovOps Foundation</p>
<div class="grid" style="margin-bottom:16px">${BUILT_FACTS.map(([n, l]) => `<section class="panel"><b style="font-size:22px">${n}</b><br><span class="small">${l}</span></section>`).join('')}</div>
<article class="panel" style="margin-bottom:16px"><h3 style="margin-top:0">Never search alone: how Next Gig got built, and who keeps it running</h3><p>Most job hunts fail quietly, one unopened tab at a time. The AIGovOps Foundation’s answer is Next Gig, a free, open-source job-hunt kit that walks a searcher from the hardest first week through applications, networking and follow-through, on one rule: never search alone. What most people will not guess is how it was made. Three AI agents built this kit, each doing a different job, and the third one just showed what the next tier of that job looks like.</p>${BUILT_STORY.map(([h, ps]) => `<h4 style="margin:18px 0 6px">${h}</h4>${ps.map((p) => `<p style="margin:0 0 10px">${p}</p>`).join('')}`).join('')}</article>
<h3>The stars</h3><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr));margin-bottom:16px">${BUILT_STARS.map(([n, r, d, u]) => `<section class="panel"><h3 style="margin-top:0">${n}</h3><p class="small" style="margin-top:0">${r}</p><p>${d}</p><a href="${u}" target="_blank" rel="noopener">About ${n}</a></section>`).join('')}</div>
<section class="panel" style="margin-bottom:16px;border:2px solid var(--acc)"><h3 style="margin-top:0">A big thank-you</h3><p style="margin:0">To <b>Cory Christmas</b> at <a href="https://cognition.ai" target="_blank" rel="noopener">Cognition</a>, the company that makes Devin.</p></section>
<h3>Five days, in order</h3><ol class="list" style="margin-bottom:16px">${BUILT_DAYS.map(([d, t, x]) => `<li class="panel" style="margin-bottom:10px;display:block"><span class="small">${d}</span><h4 style="margin:2px 0 6px">${t}</h4><p style="margin:0">${x}</p></li>`).join('')}</ol>
<section class="panel"><h3 style="margin-top:0">How the work flows</h3><ul style="margin:0;padding-left:20px"><li>A person asks for something, or a member sends feedback from the app.</li><li>Claude (or a Devin session) opens a pull request, with a decision record for anything big.</li><li>Devin’s bot reviews it, CI runs the checks and browser tests, and the author fixes what they find.</li><li>A person merges. No agent merges on its own, and nothing runs on a schedule.</li></ul><p class="small">Want to build on it? The code is Apache-2.0: start with <a href="${BUILT_REPO}/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener">CONTRIBUTING.md</a>. Next Gig offers steps that improve your odds; no outcome is guaranteed.</p></section>`;
