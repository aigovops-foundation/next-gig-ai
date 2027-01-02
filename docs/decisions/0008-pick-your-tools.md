# ADR 0008: Pick your tools, with reusable or copy-and-paste sign-up answers

- Status: Accepted (Bob Rapp, 2027-01-01)
- Date: 2026-12-10
- Deciders: Bob Rapp (maintainer)

## Context

Bob asked for each member to be asked, service by service, whether they want to use it, and to be
shown the questions it will ask. They can then choose to copy and paste each time, or set up answers
they reuse across services. The aim is to make sign-up much easier. ADR 0005 already lists each
tool's questions (`ASKS`) and pre-fills them from the member's own data. `docs/signup-questions.json`
(PR 32) records what each form was seen to ask.

## Decision

- A **Pick your tools** page (`#setup`) has three steps:
  1. **Use it or not, per service.** Each service shows the questions it asks, from `ASKS` and `QA`.
  2. **How to answer, per service.** "Use my saved answers" is the default. "Copy and paste each
     time" shows the questions with no saved values.
  3. **The answers to reuse.** Only the questions used by services set to saved answers are shown.
     They edit the same profile and sign-up kit fields as before, so nothing is duplicated.
- A member can set **a different answer for one service** (for example a different LinkedIn link
  or rate). **Email is excluded.** It is always the member's own profile email, keeping ADR 0005's
  rule that the app never fills in another address.
- Passwords and other fields with no `qa` key are never asked for or kept. The page says so.
- The page opens right after a member creates their data file on a first visit (ADR 0007). It is
  also linked from Tools.
- Choices are stored in the member's state as `tooluse`:
  `{ [tool name]: { use: 'yes'|'no'|'', how: 'saved'|'paste', ov: { [answer key]: string } } }`.
  They are stored like the rest of the state: in the locked data file only (the default for a new
  file), or in the browser or the member's own login if they chose that.
- `fix()` keeps only real tool names, known values and known answer keys (not email), and caps each
  answer at 300 characters.
- Nothing is sent to any service. The member still opens each sign-up page and pastes each answer.

- **Optional hand-off to Fo (Bob, Dec 10).** Get started opens with a card for Wajo's assistant Fo.
  The disclosed referral link (ADR-level honesty rule in `check-app.mjs`) sits beside a plain
  wajo.ai link. Pick your tools can copy a plain-text request (the services, their answers, and
  "stop and ask me" for passwords, terms, codes, payment and every submit) to the clipboard. The
  member pastes it into their own Wajo account. Next Gig never calls Wajo for members, and the
  Foundation does not run Wajo.

- **Autofill bookmark (Bob, Dec 11).** For members who don't use Wajo, a bookmarklet fills a sign-up
  form from answers the member copies for one service. The bookmark's code holds no personal data.
  Answers travel only by the member's clipboard (or a paste prompt), so they are never stored in
  bookmarks, which browsers may sync. It fills empty text, email, phone and URL fields only. It
  never fills passwords, never ticks boxes, never submits, and makes no network requests. The page it
  fills can read those fields, as with typing, so the copied answers carry the service's site and the
  bookmark asks before filling a page on another site. The member checks every outlined field and
  submits the form themselves.

- **Walkthrough copy: Connect Fo (Bob, Jan 1).** In Prep, after you pick a target role, the
  walkthrough step becomes **Connect Fo**:

  > One connected assistant replaces the stack: the agent, the tracker, the coach and the watch.
  > Connect your email, calendar and tracker sheet; Fo runs the plays from there.

  This is a copy change that points members to the existing Automate with Fo guide. Connecting
  services happens in the member's Wajo account, not in Pick your tools. The Pick your tools page and
  its `tooluse` storage are unchanged. Nothing is sent to any service by the picker, and this change
  causes no new data to leave the device.

## Consequences

- Guided sign-up stays copy and paste. There is still no autofill or automation (ADR 0005).
- If `ASKS` changes (PR 32), the picker follows automatically. A tool with no confirmed questions
  says so.
- `tests/datafile.mjs` covers the flow, file-only storage, the round trip through a locked file, and
  sanitizing.
