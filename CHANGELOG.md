# Changelog

## 0.1.0 (unreleased, incubating)

- **More ways to start stays open** while you use it. Ticking a walkthrough step, or searching Gmail or Google Drive for a resume, used to fold the section and hide the result.
- Next Gig names Fo as the assistant across onboarding, interview prep, the daily brief and the walkthrough. Each step names the work Fo does and the decision you keep (#113).

- **Humans helping humans.** The step-by-step walkthrough now leads with people, not portals: Where am I before any tactics, then your story, target roles, then tools; networking (coffee chats, a weekly ten-minutes-of-wisdom ask, five conversations a week asking for referrals, pods of 4 to 6) comes before the target list. Referred candidates reach interview 40% of the time; cold applicants 3% (Ashby). Get started’s first visit adds Where am I as an optional first step. Spanish included.
- **Drafts say only what you entered.** The Me page no longer writes a layoff story, a certification date or a claim you did not give it. Missing facts show as [bracketed] prompts, and a certification in progress is never presented as held.
- **Resumes read better without Claude**: job title, years, field, results, skills, certifications and work history are found on the device, and the review says which main facts were not found.
- **Follow-up message matches the date**: moving a role to Applied keeps a follow-up date you set and says so; a due "Apply" reminder becomes a follow-up in 5 days.
- **Answer bank works without Claude**: paste your AI assistant's reply, or type a question and answer.
- A line at the top, on phones too, says what the app is for.
- New official claude.ai link. The earlier one was deleted, and data saved there does not carry over; a data file or backup does.
- New **What does it pay?** page (More, `#pay`): the Levels.fyi 2026 pay report as a new item, official pay sources for nine countries, six more for the rest of the world, and for each one what it counts, how fresh it is, how it is gathered and what to watch out for. It also covers comparing pay between countries, where employers must show a pay range, and turning it into your own number. Links and fixed text only; nothing is sent. Spanish included.
- New **Spot a job scam** page (More, `#scams`): the red flags, the job scams going around now (from FTC and FBI IC3 alerts), four made-up sample scam messages with their red flags marked, an **Ask before you answer** message in English and Spanish that asks a recruiter for the company, role, pay, location and their own identity before you share anything, polite checks that trip up automated scam chats, and what to do if you were scammed. It replaces the short scam checklist on Pipeline, which now links to it. Spanish included.
- The frozen hosted template (`floot-app/`, frozen Dec 10) and the never-built phone wrapper (`mobile/`, with `scripts/check-mobile.mjs` and its CI job) are removed from `main`. Phones use Add to Home Screen or the offline `next-gig.html`. Both folders stay available on the branch `archive/floot-app-and-mobile-2026-12` (aigovops-foundation/aigovops#121).
- **Automate with Fo** (`#autogig`, in More and the footer): the whole job hunt with Wajo's Fo in seven stages (find, position, apply, track, network, interview to offer, land), 33 plays each with what Fo does, what stays yours, a brief to copy for Fo and a tip, plus the safety rules and an honest note on Wajo Pro (coming soon). Adapted from Wajo's "The Next Gig Program" guide with personal details removed. Copy only; nothing is sent.
- A warmer voice: the guided interview's fixed questions and the ten Just talk questions are read in a recorded ElevenLabs voice that ships with the app, instead of the device's own voice. The page only plays the files; it never contacts ElevenLabs. Other text, and Spanish, still use Claude's or the device's voice (ADR 0020, `tests/voice.mjs`).
- Talk it through with Fo reads the call link from Wajo's `joinUrl` field, checked against a live Wajo reply on Dec 17; the Fo test uses Wajo's real reply shapes (`turns` with `role: assistant`, `joinUrl`).
- Pick your tools lists **EarnIn careers** (earnin.com/careers) under Search, apply and track. It needs no account, so it shows an Open site link and a note on what its Greenhouse application form asks, and it is never put in a sign-up request for Fo.
- **How I built this** (`#built`) now includes the full "Never search alone: how Next Gig got built, and who keeps it running" story alongside the five-day build log, stats, and Cory Christmas thank-you.
- Picking several resume files at once now shows each one for review in turn, with a note that more are waiting; before, only the last file was reviewed and the others were dropped (#105).
- Tests: three fictional personas go from first visit to hired (`tests/personas.mjs`): by voice inside Claude, in bulk with Wajo's update line and three library files at once, and by typing in the downloaded file with no AI. `--video` records each step with captions, and `personas-demo.mjs` builds a step-by-step demo page. Runs in Chromium and iPhone WebKit (`--webkit`). Claude, Wajo and speech are stand-ins; nothing is sent anywhere.
- Fo in one tap, inside Claude: **Send the plan to my Fo**, **Tell Fo "go"**, **Get Fo's latest update** (opens Fo's newest update line in Pipeline for review) and **Talk it through with Fo** (a one-time voice-call link). An optional box asks Fo for a read-only daily inbox check from stage 5 on. Outside Claude, Copy works as before (ADR 0019, `tests/fo.mjs`).
- Agent automation plan (proposed): Devin, Claude and Fo lanes, agents started by GitHub events and three capped schedules, a `bulk-intake` issue form and an agent Receipt in the PR template (`docs/agents/full-automation-plan.md`, ADR 0019). The app itself is unchanged.
- Easier to review: `src/app/app.js` is split into 16 section files inlined by the build, and the source is formatted with Prettier, checked in CI (#64). The app itself is unchanged.
- **Español**: a Spanish edition, switched from the header and kept in this browser. Claude translated it, and a note asks Spanish speakers to send fixes through Send feedback. What you type and save is never translated (#68, ADR 0018).
- Phone comfort and screen readers: small buttons are 44 px tall, checkboxes 24 px with 44 px rows, bottom bar labels 14 px; Delete, Close, Remove and Keep nothing here now ask in a real dialog (announced as an alert dialog, focus on Cancel, Escape does nothing); error messages are announced at once and stay longer (#67).
- Two-tap confirm buttons (Remove from this browser, Close the data file, Keep only in my data file, Delete a job) go back to normal after 4 seconds if not confirmed, like Delete all my data (#59).
- Lighter on phones: the GitHub Pages build opens at about 250 KB gzipped (with the Spanish edition) instead of 1.2 MB. The PDF and Word readers load from `vendor/` (pinned by SRI hashes) only when you import a resume, and a small service worker keeps the app working offline, asking before it updates. `next-gig.html` is the whole app in one file for the claude.ai artifact, the download and the phone wrapper (#66, ADR 0017).
- The browser now enforces "nothing is sent anywhere": a Content-Security-Policy with `connect-src 'none'` and hash-pinned scripts, computed by `scripts/build.mjs` (#65, ADR 0016).
- When the safety check blocks a resume (for example an old .doc), the dialog offers to paste the resume text instead, which goes to the same review (#61).
- Update from email skips Gmail Promotions, Social and Forums, no longer matches a bare "offer", and ignores newsletters, webinars and sales mail (#57).
- Buddy search warns in the last three days before its lists delete themselves (30 days after loading), says so once they are gone, and PRIVACY.md documents the 30 days (#58).
- Data file passphrase: a live strength hint (too short, weak, OK, strong) and a **Suggest a passphrase** button that makes five random words on the device (#60).
- Two-tap confirm buttons (Remove from this browser, Close the data file, Keep only in my data file, Delete a job) go back to normal after 4 seconds if not confirmed, like Delete all my data (#59).
- New **How I built this** page (More, and a footer link, `#built`): the five-day story of building Next Gig with Claude, Devin and Wajo.ai, from the repository's own history, with a thank-you to Cory Christmas at Cognition.
- Once the three first-run steps are done, Get started invites feedback in one line, which opens the feedback box for Get started (#62 part 3, ADR 0015).
- Send feedback has an **Email it** option, so members without a GitHub account can send feedback from their own email app to the Foundation inbox (#53).
- `floot-app/` is marked frozen at its Dec 10 state, with a list of the features it lacks, so nobody deploys it thinking it matches the app (#56).
- Features that need Claude (interview sit-down, Tailor, Gmail and Drive search, email tracking, Plan my day) now say "Works best in Claude" outside Claude, and what happens instead (#62 part 2, ADR 0015).
- Data file: a file locked with a supported non-default number of rounds keeps that number when saved again, so it still opens (#79).
- Get started now leads with "Start in 10 minutes": three steps (your story, your target role, your
  first move), then an offer to save your data file. The sample walkthrough, guided interview, Where
  am I, Load my story and the step-by-step walkthrough sit under "More ways to start". The Fo and
  Wajo cards moved to Pick your tools (#62 part 1, #52, ADR 0015).
- Accessibility: salary tags on Roles meet contrast, the Today "+1" buttons say "+1" in their spoken names, and the sideways-scrolling Pipeline and mentor boards can be reached and scrolled by keyboard. The axe check now fails on serious as well as critical problems.
- Autofill bookmark: now always asks before filling when Next Gig doesn't know the service's own
  site, and clears your clipboard after filling where the browser allows; Pick your tools has a
  Clear my clipboard button. Drag the bookmark button again to get the new version (#54).
- When this browser cannot save (usually out of room), a message and a banner with Download backup
  and Save my data file now say so at once; the banner goes when saving works again (#51).
- Signed-in saves are written at once when the page is hidden or closed, instead of waiting 500 ms
  (#50).
- ADR 0015 (Accepted): a 10-minute first run on Get started (#62).
- README matches the current app: size, main tabs and More, the data file, and the `src/` build (#55).
- Phone data-loss safeguards (#49, ADR 0014): creating the data file on a first visit now keeps a
  browser copy by default; file-only mode shows how long changes are unsaved and reminds you when
  you come back to the page; the app asks the browser to keep its data; Your data explains Safari's
  7-day clearing on iPhone and iPad.
- Guided interview (More, Guided interview, and a card on Get started): a step-by-step conversation
  through the whole app: data file, Where am I, Load my story, profile, Pick your tools, sign-ups,
  pipeline, interview prep, interviews, debriefs and coffee asks. Type or talk (questions read aloud,
  answers by voice; say "skip", "back", "stop" or "send"). Attach files when it asks. It saves only
  what you answer, keeps your place, and runs nothing on a schedule. ADR 0013.
- File safety check on every upload (resume, LinkedIn PDF, interview library, contacts, Gmail
  attachments): real type by magic bytes, size limits, risky or disguised names, PDF scripts, launch
  actions, embedded files, submitting and XFA forms, Word macros, ActiveX, embedded objects, remote
  templates, DDE fields, RTF objects and zip bombs are blocked before anything is read. Extracted
  text loses hidden characters and lines aimed at an AI. The interview library now also takes PDF
  and Word files. Tests: `tests/filescan.mjs` (unit) and `tests/guide.mjs` (browser).
- Safe-text check: a new test plants HTML, script and `javascript:` links in every stored text
  field of a full sample member and opens all 18 views. It fails if any of them becomes an element,
  a link or a running script. It runs in CI. The house rule now says exactly how stored text may be
  drawn. See ADR 0012.
- End-to-end plan for Fo: Get started can copy one plan for your own Wajo chat. Fo works through 7
  stages (story, sign-ups, find roles, apply, track replies, follow-ups, interviews), pauses after
  each until you reply "go", asks before passwords, terms, codes, payment, submits and sends, and
  runs nothing on a schedule. Fo's NEXTGIG-UPDATE line can be pasted into Pipeline, where each
  change is checked before it is saved. See ADR 0011.
- Send feedback: a footer button on every page, plus "This question changed?" on each guided sign-up,
  opens a box that builds a pre-filled `member-feedback` GitHub issue (or copies the text). The app
  sends nothing and attaches none of the member's data. Changes now come from this feedback, one
  maintainer-approved fix at a time, with no scheduled re-checks or standing agent runs. See
  `docs/feedback-loop.md` and ADR 0010.
- Update my pipeline from email: with a ticked OK each time, Pipeline searches the member's Gmail
  (last 30 days, job emails only) through their own connector. It suggests stage changes and new
  roles, classified on the device, and nothing changes until they apply. Previews are not saved and
  not sent to Claude. There is no background checking. ADR 0009.
- One-click autofill without Wajo: Pick your tools has a "Next Gig autofill" bookmark to drag to the
  bookmarks bar, plus "Copy autofill answers" per service. On a sign-up page the bookmark reads the
  copied answers (clipboard or paste), fills matching empty fields and outlines them. It never fills
  passwords, never ticks boxes, never submits, and makes no requests itself. It asks first on any site
  other than the service's own. The bookmark itself holds no answers.
- One-step sign-up answers from a resume: Load my story and Pick your tools now also find your full
  name, phone, location and portfolio or GitHub link, and show them under "Sign-up answers" in the
  same review. Nothing is saved until you tick and apply. The review says which answers a resume
  can't give (work authorization, salary, start date, workplace).
- The Fo card on Get started now leads with a highlighted, gently pulsing **Open the ready-made Fo
  prompt** button (arrows on both sides; still for reduced motion). It opens Bob's shared Wajo prompt,
  which has Fo read your resume, fill your profile, draft your profile text for review and answer
  sign-up questions, keeping sign-ups free and holding every submission for your go-ahead. The note
  beside it says running it shares your documents with Wajo.
- ADR 0001 accepted: Next Gig AI is a Foundation incubation project.
- ADR 0004 accepted: the app will move to source files in `src/` built into the one `index.html`.
  Nothing changes yet; the first build must produce a byte-identical `index.html`.
- Let Fo do your sign-ups: Get started now opens with an optional card for Wajo's assistant Fo.
  It has Bob's disclosed referral link (until Jan 1, 2027), a plain no-referral link beside it, and
  what Fo can and can't do (it stops for passwords, terms, codes and payment). Pick your tools adds
  "Copy a sign-up request for Fo", which copies the chosen services and answers to the clipboard
  for the member to paste into their own Wajo chat. Next Gig sends nothing. The card is hidden in
  the walkthrough and the referral stays out of pod invites.
- Pick your tools (`#setup`): right after creating your data file, choose the services you will use
  and see what each one asks at sign-up. For each, pick "Use my saved answers" or "Copy and paste
  each time", fill the answers you reuse once, and optionally give one service a different answer.
  Email is always your own, and passwords are never asked for or kept. Guided sign-up follows your
  choices. Choices are saved with the rest of your data (only in your locked file by default).
  ADR 0008.
- Data file first: on a first visit, Get started offers to create your data file before anything
  else (Create my data file, I already have one, or Skip for now). You pick a passphrase, type it
  again, and tick a box confirming it can't be recovered: it is never stored or sent anywhere and is
  used only on your device to lock the file. "Only in my data file" is the default, so nothing is
  kept in the browser. Skip is remembered on that device. `tests/datafile.mjs` covers it. ADR 0007.
- My data file: save everything you have entered (profile, pipeline, contacts, check-ins, sign-up
  answers, interview library, buddy lists) as one file locked with your passphrase (PBKDF2-SHA256,
  600,000 rounds, AES-256-GCM, locked and opened on your device). Open it next time, on any device, to
  pick up where you left off. With "keep a copy" off, nothing is written to the browser or account,
  and Close and forget leaves nothing behind. New `tests/datafile.mjs` covers encryption, wrong
  passphrases, changed files, hostile contents, signed-in isolation and the walkthrough. ADR 0007.
- Sample walkthrough: eight guided steps with Jordan, a made-up job seeker, from Where am I to hired
  (Get started, Your data, or `#demo`). It runs in memory only: the member's own data is set aside
  untouched, nothing is saved, Claude features, voice, delete, restore, backups, sharing, uploads and Wajo are off, and
  Exit or Finish removes it. It replaces "Load sample data", which overwrote the member's data.
  Guide with screenshots in `docs/walkthrough/`; ADR 0006.
- Privacy: signed-in buddy lists are kept per login, so two people on one browser don't see each
  other's contacts, and Delete all my data removes this person's keys only. New `tests/privacy.mjs` checks
  that nothing is sent without a click, signed-in reads and writes stay under the member's own
  `data/users/<id>/`, and the walkthrough never touches the member's data. PRIVACY.md states the
  guarantee.
- App v8: guided sign-up for each tool. Each tool card lists the questions that tool asks when you
  sign up, with the member's own answers ready to copy from Me and a new private "Sign-up answers"
  kit (phone, work authorization, sponsorship, workplace, salary floor, start date, links, contract
  rate). ADR 0005. Every member signs up with their own email; nothing is sent to any tool for them, and
  voluntary demographic (EEO) questions are never stored.
- Release roles recorded: Bob Rapp is Project Steward, and Bob and Ken Johnston are the Review
  Circle. GOVERNANCE.md defines a release and its checklist; the README and the app footer label
  the Pages site a preview until v0.1.0 ships (#11).
- Where am I and PRIVACY.md now separate browser storage, Claude account storage and use in a
  Claude prompt, name the "what's next" copy-to-profile exception, and note that backups include
  the check-in (#5).
- An unknown link fragment such as `#constructor` now opens the default view instead of showing
  `[object Object]`, and CI checks the route lookup (#12).
- NOTICE and THIRD_PARTY_LICENSES.md credit the Lucide icon shapes (ISC, with MIT for
  Feather-derived icons); LICENSE-DOCS and NOTICE say `floot-app/` and `mobile/` are Apache-2.0 (#14).
- README links the claude.ai app directly and SUPPORT.md uses the full issue-chooser link, so both
  work outside GitHub (#13).
- CI runs browser smoke tests (first visit, every view, job persistence, synthetic PDF and Word
  import with no off-origin requests, Delete all my data) and checks the mobile copy step; the
  mobile README runs `copy-web` before `cap add` (#10).
- PDF reader upgraded from PDF.js 2.16.105 to 6.5.438 (legacy build) and Word reader from
  mammoth.js 1.6.0 to 1.13.1, clearing GHSA-wgrm-67xf-hhpq and GHSA-rmjr-87wv-gf87. New
  `scripts/check-advisories.mjs` checks every locked library against OSV in CI and weekly (#8).
- An installed home-screen icon now opens the same first screen as a web visit (Get started until
  you add a job), and the README says the icon needs a connection while a downloaded file works
  offline (#9).
- The page no longer loads Google Fonts; Red Hat Display and Red Hat Text are built into the page
  (hash-pinned in `scripts/vendor-lock.json`), so opening it contacts no third party. PRIVACY.md has a new "What loads automatically" section and CI checks it (#7).
- Voice mode says which service turns speech into text, and that typing works instead;
  PRIVACY.md lists voice processing (#6).
- New look from the Floot design: off-white page with white cards, compact phone header, a
  light/dark switch, and a phone tab bar with icons. The page can be installed on phones
  (manifest and icons). Optional `mobile/` Capacitor wrapper and a `floot-app/` hosted template
  that others can deploy (ADR 0003).
- App v7: a new first step, Where am I (private check-in, values, interests, what's next, free
  self-assessments, American Job Centers and support lines; never sent to Claude or Wajo), and
  self-organizing wording throughout the app.
- State the operating model: self-organizing. The Foundation shares the app, resources and code and
  hosts or manages nothing (ADR 0002, README, GOVERNANCE, PRIVACY, new SUPPORT.md).
- First public cut of Next Gig as an AiGovOps Foundation incubation project.
- Start here walkthrough (prepare, search, interview, get hired), Today with Autopilot, Load my
  story (LinkedIn PDF, resume PDF/DOCX), Buddy search, Coffee asks, Pod and tool sign-up checklist.
- Security fixes from the December 2026 red-team review (see SECURITY.md): escaped and validated
  backup restore, inlined hash-pinned PDF.js and mammoth.js, honest data notices, complete delete,
  disclosed referral link.
- Fixes from the automated PR review: share links built from the current choices (no employer after
  opt-out), Buddy Search names never sent to Claude, restore keeps old data if the backup fails to
  render, delete lists and awaits every cloud doc and reports failures, Google Contacts CSV email
  parsing, referral link only next to its disclosure, and "this goes to Claude/Wajo" notices on
  every action that sends text.
- Simpler navigation, a hired flow, scam checks, tailoring to a posting and Autopilot follow-ups.
- Foundation repo standards: licenses, code of conduct, security policy, governance, CI with
  SHA-pinned actions, Dependabot, issue and PR templates.
