# ADR 0010: Changes are driven by member feedback, not standing automation

- Status: Proposed
- Date: 2026-12-11
- Deciders: Bob Rapp (maintainer)
- Superseded in part by: ADR 0019 (agents may start on GitHub events and three capped schedules)

## Context

Sign-up forms change, and members find bugs. One option was a weekly agent run that re-checks
every tool. Bob decided (Dec 11) that the work must "not be going forever": changes should come from
customer feedback via direct comments in the app.

## Decision

- Add an in-app **Send feedback** box: in the footer, on each guided sign-up ("This question
  changed?") and in Pick your tools. It builds an issue for the member to review. The member opens it
  as a GitHub issue (`member-feedback` template, prefilled through the link, so GitHub receives the
  typed text when the page opens), emails it from their own mail app to the Foundation inbox
  (added for #53, for members without GitHub), or copies it. The app attaches only its build tag, never the
  member's data.
- No scheduled re-checks of vendor sites and no standing agent sessions. The existing weekly OSV
  advisory scan of the pinned libraries stays. It is a CI check with no agent and no vendor traffic.
- A maintainer approves each fix with a `fix-approved` label. An agent run handles one issue and
  opens one PR, using about 1 ACU or less; anything larger needs the maintainer's OK first. The
  process is in `docs/feedback-loop.md`.

## Consequences

- Stale questions are fixed when a member notices them, not before. Guided sign-up already says
  "real forms change".
- Members need a GitHub account to file an issue directly. Others can copy the text to their pod or
  a maintainer.
- The repository is public (since Dec 10), so any member with a GitHub account can submit the issue.
