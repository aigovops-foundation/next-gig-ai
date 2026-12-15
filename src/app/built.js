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
V.built =
  () => `<h2>How I built this</h2><p class="lede">I built Next Gig in five days, working with three AIs. I set the goal, made the calls and pressed merge. Claude, Devin and Wajo.ai did the heavy lifting, and checked each other’s work. Everything here is in the <a href="${BUILT_REPO}" target="_blank" rel="noopener">public repository</a>, so you can check it.</p><p class="small" style="margin-top:-8px">— Bob Rapp, AIGovOps Foundation</p>
<div class="grid" style="margin-bottom:16px">${BUILT_FACTS.map(([n, l]) => `<section class="panel"><b style="font-size:22px">${n}</b><br><span class="small">${l}</span></section>`).join('')}</div>
<h3>The stars</h3><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr));margin-bottom:16px">${BUILT_STARS.map(([n, r, d, u]) => `<section class="panel"><h3 style="margin-top:0">${n}</h3><p class="small" style="margin-top:0">${r}</p><p>${d}</p><a href="${u}" target="_blank" rel="noopener">About ${n}</a></section>`).join('')}</div>
<section class="panel" style="margin-bottom:16px;border:2px solid var(--acc)"><h3 style="margin-top:0">A big thank-you</h3><p style="margin:0">To <b>Cory Christmas</b> at <a href="https://cognition.ai" target="_blank" rel="noopener">Cognition</a>, the company that makes Devin.</p></section>
<h3>Five days, in order</h3><ol class="list" style="margin-bottom:16px">${BUILT_DAYS.map(([d, t, x]) => `<li class="panel" style="margin-bottom:10px;display:block"><span class="small">${d}</span><h4 style="margin:2px 0 6px">${t}</h4><p style="margin:0">${x}</p></li>`).join('')}</ol>
<section class="panel"><h3 style="margin-top:0">How the work flows</h3><ul style="margin:0;padding-left:20px"><li>A person asks for something, or a member sends feedback from the app.</li><li>Claude (or a Devin session) opens a pull request, with a decision record for anything big.</li><li>Devin’s bot reviews it, CI runs the checks and browser tests, and the author fixes what they find.</li><li>A person merges. No agent merges on its own, and nothing runs on a schedule.</li></ul><p class="small">Want to build on it? The code is Apache-2.0: start with <a href="${BUILT_REPO}/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener">CONTRIBUTING.md</a>. Next Gig offers steps that improve your odds; no outcome is guaranteed.</p></section>`;
