# ADR 0010: Changes are driven by member feedback, not standing automation

- Status: Proposed
- Date: 2026-12-11
- Deciders: Bob Rapp (maintainer)

## Context

Sign-up forms change, and members find bugs. One option was a weekly agent run that re-checks
every tool. Bob decided (Dec 11) that the work must "not be going forever": changes should come from
customer feedback via direct comments in the app.

## Decision

- Add an in-app **Send feedback** box: in the footer, on each guided sign-up ("This question
  changed?") and in Pick your tools. It builds an issue for the member to review. The member opens it
  as a GitHub issue (`member-feedback` template) or copies it. The app sends nothing and attaches
  only its build tag.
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
- **The repository must be public** for members' issue links to work. Until then, Open as a GitHub
  issue only works for people with repository access. The app says so and offers Copy.
