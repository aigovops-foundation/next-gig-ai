# Full automation plan: Devin, Claude and Fo

- Status: Proposed, for Bob's review (ADR 0019)
- Date: 2026-12-15
- Builds on: [claude-devin-squad-plan.md](claude-devin-squad-plan.md), ADR 0010, ADR 0011
- Bob chose (Dec 15): Level 1 (events) and Level 2 (capped schedules), after a Devin review

Next Gig can run almost hands-off with three agents in fixed lanes. Devin builds and guards the
code, Claude writes, reviews and publishes, and Fo acts in each member's own accounts. Humans keep
three switches: start a ticket, merge, and approve anything sent in a member's name.

Taken literally, "fully automated" would break rules already accepted: ADR 0002 (the Foundation
hosts and runs nothing), ADR 0011 (Fo asks before any send, submit or payment) and the `protect-main`
ruleset (humans merge). So this plan automates everything between those checkpoints.

| Level | Running the project | Member journey | Rule changes |
| --- | --- | --- | --- |
| 1. Events (chosen) | Devin Automations fire on GitHub events. Claude publishes after each merge | One-tap send to Fo and one-tap read-back; voice and bulk filing | ADR 0019 |
| 2. Capped schedules (chosen) | Nightly Devin triage, weekly dependency sweep | Opt-in daily inbox check by the member's own Fo | ADR 0019 |
| 3. Literal autopilot (not chosen) | Agents merge on green | Fo submits and sends without asking | Would break the ruleset and ADR 0011 |

## 1. Who does what

| Who | Lane | Started by | Does | Never |
| --- | --- | --- | --- | --- |
| Devin | Code builder and guard | A Devin Automation on a GitHub event or schedule, or a capped session Claude starts through api.devin.ai with Bob's OK | `ready:ultra` tickets and the `ready` ones triage gives it; Devin Review on every PR; fixes red checks; splits bulk intake; nightly triage; weekly dependency sweep | Touches member data, merges, changes settings or secrets |
| Claude | Writer, reviewer, publisher; in-app helper | Bob in a project thread | `ready:lite` and `ready` tickets, copy, Spanish strings, ADRs; reviews Devin's PRs; republishes the artifact and shared file after each merge. In the app: reads resumes, drafts the story, polishes drafts, interview practice | Merges without Bob's words; tags releases |
| Fo (Wajo) | The member's own doer | The member: pasted plan, one-tap send, voice call, email or text | Sign-ups, role search, application prep, inbox tracking, follow-ups, scheduling, calls, from the member's own Wajo account | Acts in anyone else's account; sends, submits, pays or accepts terms without asking |
| Bob and Ken | Maintainers (Steward and Review Circle) | Themselves | Start labels, product calls, merges, release tags | Hand-edit generated files |
| Each member | Their own checkpoint | Themselves | Say "go" after each Fo stage; apply each update in Pipeline | Share data with the Foundation (it holds none) |

## 2. Running the project: issue to release

Two human touches move a ticket from intake to the live app: a start label and a merge.

```text
Intake (voice or bulk) -> Issue (triage suggests worker + area) -> Bob adds start label
  -> Devin or Claude builds one PR -> CI + Devin Review + cross-review
       red check -> Devin pushes one capped fix -> back to CI
       green     -> Bob merges -> Claude republishes artifact + shared file
```

| # | Trigger | Agent and action | Cap | Set up by |
| --- | --- | --- | --- | --- |
| 1 | Issue gets `ready:lite`, `ready`, `ready:ultra` or `fix-approved` | Devin Automation (GitHub issue trigger) runs `next-gig-ticket` when triage set `worker:devin`; Claude takes `worker:claude` | 1 / 2 / 10 ACU | Bob, Devin settings |
| 2 | PR opened or marked ready | Devin Review (already on). Claude reviews Devin's PRs in a thread | review only | on today |
| 3 | A required check fails | Devin Automation (check-run trigger) pushes one fix, or opens one fix PR for `main` | 1 ACU | Bob, Devin settings |
| 4 | Issue labelled `bulk-intake` | Devin Automation; its preflight splits the list into items, one issue each. No code | 1 ACU | Bob, Devin settings |
| 5 | Nightly (Level 2) | Devin triage: suggests `worker:` and `area:`, flags duplicates | 1 ACU a night | Bob, Devin settings |
| 6 | Weekly (Level 2) | Devin dependency sweep, at most one bump PR | 2 ACU a week | Bob, Devin settings |
| 7 | PR merged to `main` | Claude rebuilds `next-gig.html`, republishes the artifact, syncs the shared file, checks it in the viewer | none | Claude |
| 8 | Bob tags `v*` | Claude drafts release notes from CHANGELOG | none | GOVERNANCE |

Devin Automations support GitHub issue, PR, review, check-run and push triggers, schedules,
per-session ACU limits, run rate limits and a preflight step that can skip an event or split it into
items ([Devin docs: Automations](https://docs.devin.ai/product-guides/automations.md)). Set each
Automation's run rate low (about 10 runs a day).

The persona end-to-end tests being built separately become the last gate once they run in CI;
trigger 3 then covers them.

## 3. The member journey

Fo does the outside-world work, Claude does the thinking and writing inside the app, and the member
says "go" between stages.

| Stage | Claude, in the app | Fo, in the member's Wajo | Member's checkpoint |
| --- | --- | --- | --- |
| 0. Where am I | None. Reflect data is never sent to Claude or Wajo | None | Private, on the device |
| 1. Your story | Reads the resume or LinkedIn PDF (after the file check), drafts headline, About, pitch, layoff story | Can do the same from an emailed resume | Edits and keeps the drafts |
| 2. Sign-ups | Fills sign-up answers from the resume | Signs up to each chosen service as the member | Approves each password, terms page and code |
| 3. Find roles | Tailors to a posting | Shortlists up to 10 roles with links | Picks which to apply to |
| 4. Apply | Tailors resume and answers | Prepares each application, stops before submit | Approves each submit |
| 5. Track replies | Reads Gmail replies into Pipeline, with an OK each time (ADR 0009) | Checks the inbox; Level 2: optionally once a day | Applies the update in Pipeline |
| 6. Follow-ups | Autopilot drafts, polished by Claude | Sends only approved drafts | Approves each send |
| 7. Interviews | Interview practice by voice or text; coffee asks | Suggests times from the calendar | Approves each reply or invite |
| 8. Hired | Mark hired, story card | None | Chooses whether to share |

Changes that remove the copy and paste:

1. **One-tap send to Fo.** In the claude.ai artifact, the Fo plan goes through the member's own Wajo
   connector (as "Hand to Wajo" already does). Downloads and Pages keep the copy button.
2. **One-tap read-back.** The app fetches Fo's latest reply in that conversation, finds the
   `NEXTGIG-UPDATE v1` line and opens the existing review list. Nothing is saved until the member
   applies it.
3. **Stage reminders, not timers.** Today shows which Fo stage is waiting for the member's "go"
   when they open the app.
4. **Opt-in daily inbox check (Level 2).** A box in the Fo panel adds one line to the plan asking
   Fo to run stage 5 once a day, read-only, until the member says "stop the daily check".

## 4. Filing by voice and bulk documents

| Agent | By voice | Bulk documents |
| --- | --- | --- |
| Fo, for members | A one-time voice-call link to Fo (no phone number, expires in 10 minutes), from a "Talk it through with Fo" button. Fo also takes email, texts and Slack | Email Fo the resume, LinkedIn PDF, letters and posting links in one message. Check with Fo which attachment types it reads |
| Claude, for members | The guided interview and interview practice take dictation and read answers aloud (Web Speech fallback). Needs a real-phone test | Load my story and the Library already take several files at once, each through the file check. To add: a zip or folder drop that sorts files |
| Claude, for maintainers | Bob talks to the Claude app in the project; Claude files labelled issues | Notes, screenshots or a CSV in project files; Claude removes duplicates and files labelled issues |
| Devin, for maintainers | A dictated message in a Slack channel Devin watches, turned into an issue, not code | One `bulk-intake` issue with a list; Devin splits it into one issue per item |

Every uploaded file goes through the app's file check before Claude reads it, and nothing a member
files reaches Devin.

## 5. Guardrails and costs

- **Caps.** Per-session ACU limits as above; scheduled Devin runs under 40 ACU a month.
- **One issue, one PR.** A session that finds more files `discovered` issues and stops.
- **Kill switches.** `claude-paused` stops Claude; turning off an Automation stops Devin; "stop"
  stops Fo.
- **No member data to agents.** Synthetic personas only. Devin's org holds a `MCP_WAJO_API_KEY`
  secret; use it only for synthetic test accounts, or remove it.
- **No keys in the app.** A Claude GitHub Action, if added later, uses a separate Anthropic workspace
  key with a monthly spend cap.
- **Who pays.** Devin: the Foundation's Devin plan. Claude: Bob's plan. Fo: each member's own Wajo.
  Bob's Wajo referral stays disclosed and out of pod invites.
- **Open gap.** PRs opened in Bob's name can't carry his own approval until a second maintainer has
  a GitHub account on the repo.

## 6. Rollout

1. Devin reviews this plan (read-only, 2 ACU cap). Claude folds in the findings.
2. Bob accepts ADR 0019 and merges this PR.
3. Bob creates the Devin Automations (triggers 1, 3, 4, 5, 6) with the caps above.
4. Claude builds, one PR each with tests and Spanish strings: one-tap send and read-back, the Fo
   voice link, the opt-in daily check, the zip or folder drop. Voice gets a real-phone test.
5. Persona end-to-end tests join CI as the last gate.
6. After two weeks, review time from label to merge, ACUs per merged PR, findings caught before Bob
   looks, and red runs on `main`.
