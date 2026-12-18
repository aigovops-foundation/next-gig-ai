# Feedback loop: changes come from members, one bounded fix at a time

Changes start from members' own comments in the app (ADR 0010). Agents start on GitHub events and
on three capped schedules (ADR 0019), never on a member's data. Nothing re-checks vendor sites on a
schedule.

## How feedback arrives

1. In the app, a member presses **Send feedback**. It is in the footer of every page, and each
   guided sign-up has a "This question changed?" link.
2. They pick a kind (a sign-up question changed, something didn't work, or an idea), name the tool or
   page if any, and write what they noticed. The box asks them not to include personal details.
3. **Open as a GitHub issue** opens GitHub's new-issue page with the `member-feedback` form filled
   in. Opening that page sends the typed text to GitHub as part of the link; the member then reviews
   and submits the issue with their own GitHub account, and the form adds the `member-feedback`
   label. Text too long for a link is not opened; the box suggests **Copy** instead.
   **Email it** (#53) opens the member's own email app with the text addressed to
   bob.rapp@aigovops.community (the Foundation's feedback inbox; security reports still go to the
   address in SECURITY.md), for members without a
   GitHub account; nothing is sent until they press send. The box stays open with the text, in case
   no email app opens. A maintainer files emailed product feedback as a `member-feedback` issue,
   leaving out the sender's address. Anything that reports a security problem is handled privately
   under SECURITY.md and never filed as a public issue.
   **Copy** gives them the text to share any other way. The app adds only its build tag; it never
   attaches their data.

## How a fix happens

- A maintainer reads new `member-feedback` issues when they choose to. There is no SLA and no help
  desk (SUPPORT.md, ADR 0002).
- For a fix worth making, the maintainer adds one label:
  - `fix-approved`: any contributor (human, Claude or Devin) may open one PR for that issue.
  - For **A sign-up question changed**, that PR updates `docs/signup-questions.json` and the
    matching `ASKS` entry, after a fresh check of the form. It stops before any account-creating step.
- Each agent run is **one issue, one PR, about 1 ACU or less**. Anything bigger needs the
  maintainer's OK in the issue first.
- The usual rules apply: cross-review, CI green, and a human merges.

## What we don't do

- No weekly or nightly re-checks of vendor sites. The only scheduled agent runs are the three in
  ADR 0019 (nightly triage, weekly dependency sweep, a member's own opt-in Fo inbox check).
- No feedback collection server, analytics or tracking.
- No fixes without a maintainer's label.
