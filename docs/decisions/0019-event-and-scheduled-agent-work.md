# ADR 0019: Agents start on GitHub events and a few capped schedules

- Status: Proposed
- Date: 2026-12-15
- Deciders: Bob Rapp (maintainer)
- Supersedes: ADR 0010's "no standing agent sessions" rule (the rest of ADR 0010 stands)
- Amends: ADR 0011 (adds one opt-in daily check)
- Plan: [docs/agents/full-automation-plan.md](../agents/full-automation-plan.md)

## Context

Bob asked (Dec 15) how Next Gig could be fully automated with a Devin agent, a Claude agent and
Wajo's Fo. He chose (Dec 15) Level 1 (agents start on GitHub events) and Level 2 (a few capped
schedules), and asked Devin to review the plan first.

ADR 0010 says changes come from member feedback, with no standing agent sessions. ADR 0011 has Fo
pause after every stage and run nothing recurring. Both kept agents bounded, but every step needed a
person to start an agent by hand, so tickets waited.

## Decision

1. **Agents may start on GitHub events**, each with a per-session cap set in the Devin Automation:

   | Event | Agent and action | Cap |
   | --- | --- | --- |
   | A maintainer adds `ready:lite`, `ready`, `ready:ultra` or `fix-approved` | Devin (`worker:devin`) runs playbook `next-gig-ticket`; Claude takes `worker:claude` | 1 ACU lite, 2 ready, 10 ultra |
   | A required check fails on a PR or on `main` | Devin pushes one fix to that PR, or opens one fix PR for `main` | 1 ACU |
   | An issue is labelled `bulk-intake` | Devin splits the attached list into one issue per item. No code | 1 ACU |
   | A PR is merged to `main` | Claude republishes the claude.ai artifact and the shared file | none |

2. **Three schedules are allowed, and no others:**

   | Schedule | What runs | Cap |
   | --- | --- | --- |
   | Nightly | Devin triage of new issues: suggests `worker:` and `area:`, flags duplicates. Never adds a start label, never writes code | 1 ACU a night |
   | Weekly | Devin dependency sweep: at most one bump PR when OSV or Dependabot reports something | 2 ACU a week |
   | Daily, opt-in, per member | The member's own Fo checks their inbox for replies about tracked roles (stage 5 of the Fo plan) and reports changes. It never replies, applies or sends | The member's own Wajo |

   Scheduled Devin runs together stay under 40 ACU a month. Scheduled re-checks of vendor sites stay
   out (ADR 0010).

3. **What does not change.** Only a maintainer adds a start label. Humans merge, under the
   `protect-main` ruleset. Fo still pauses after every stage and asks before any password, terms,
   code, payment, submit or send (ADR 0011). The app itself runs nothing on a timer and never talks
   to Wajo except when the member presses a button. Agents get synthetic data only; Devin never sees
   a member's data.

4. **Kill switches.** The `claude-paused` issue label stops Claude. Turning an Automation off in
   Devin's settings stops it. A member stops their daily check by telling Fo "stop the daily check".

## Consequences

- A ticket goes from a start label to a reviewed PR without anyone starting an agent by hand.
- Spend is bounded per run and per month, and each Devin PR reports its ACUs in the Receipt section
  of the PR template.
- Setting up Devin Automations and their caps is Bob's job in Devin's settings; Claude can't change
  them.
- PRs opened in Bob's name still can't carry his own approving review until a second maintainer has
  a GitHub account on the repo.
- The member's daily check runs in Wajo under Wajo's terms, and only for members who ask for it.
