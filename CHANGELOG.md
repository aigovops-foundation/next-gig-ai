# Changelog

## 0.1.0 (unreleased, incubating)

- App v8: guided sign-up for each tool. Each tool card lists the questions that tool asks when you
  sign up, with the member's own answers ready to copy from Me and a new private "Sign-up answers"
  kit (phone, work authorization, sponsorship, workplace, salary floor, start date, links, contract
  rate). Every member signs up with their own email; nothing is sent to any tool for them, and
  voluntary demographic (EEO) questions are never stored.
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
