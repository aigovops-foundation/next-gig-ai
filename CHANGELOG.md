# Changelog

## 0.1.0 (unreleased, incubating)

- Sample walkthrough: eight guided steps with Jordan, a made-up job seeker, from Where am I to hired
  (Get started, Your data, or `#demo`). It runs in memory only: the member's own data is set aside
  untouched, nothing is saved, delete, restore, backups, sharing, uploads and Wajo are off, and
  Exit or Finish removes it. It replaces "Load sample data", which overwrote the member's data.
  Guide with screenshots in `docs/walkthrough/`.
- Privacy: signed-in buddy lists are kept per login, so two people on one browser don't see each
  other's contacts; Delete all my data removes every Next Gig key. New `tests/privacy.mjs` checks
  that nothing is sent without a click, signed-in reads and writes stay under the member's own
  `data/users/<id>/`, and the walkthrough never touches the member's data. PRIVACY.md states the
  guarantee.

- CI runs browser smoke tests (first visit, every view, job persistence, synthetic PDF and Word
  import with no off-origin requests, Delete all my data) and checks the mobile copy step; the
  mobile README runs `copy-web` before `cap add` (#10).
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
