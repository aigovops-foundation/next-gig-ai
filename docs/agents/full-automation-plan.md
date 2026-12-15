# Full automation plan: Devin, Claude and Fo

- Status: Proposed, for Bob's review (ADR 0019)
- Date: 2026-12-15
- Builds on: [claude-devin-squad-plan.md](claude-devin-squad-plan.md), ADR 0010, ADR 0011
- Bob chose (Dec 15): Level 1 (events) and Level 2 (capped schedules), after a Devin review
- Devin reviewed it (Dec 15, 2 ACU cap): 6 must-fix findings and 2 suggestions, all folded in below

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

Two human touches move a ticket to `main`: a start label and a merge. Republishing the claude.ai
artifact (trigger 7) still starts when Bob asks Claude in a project thread, so the live artifact
needs that third touch until Claude has a trigger of its own. GitHub Pages updates on merge.
Next Gig tickets live in this repo, so every trigger watches `aigovops-foundation/next-gig-ai`
only.

```text
Intake (voice or bulk) -> Issue (triage suggests worker + area) -> Bob adds start label
  -> Devin or Claude builds one PR -> CI + Devin Review + cross-review
       red check -> Devin pushes one capped fix -> back to CI
       green     -> Bob merges -> Claude republishes artifact + shared file
```

| # | Trigger | Agent and action | Cap | Set up by |
| --- | --- | --- | --- | --- |
| 1a | `ready:lite` added by a maintainer, issue has `worker:devin` | Devin Automation, `lite` mode, playbook `next-gig-ticket` | 1 ACU (2 if it runs Playwright) | Bob, Devin settings |
| 1b | `ready` or `fix-approved` added by a maintainer, issue has `worker:devin` | Devin Automation, `normal` mode, same playbook | 3 ACU | Bob, Devin settings |
| 1c | `ready:ultra` added by a maintainer | Devin Automation, `ultra` mode, same playbook. Always Devin, no worker label needed | 10 ACU | Bob, Devin settings |
| 1d | Start label with `worker:claude` | Claude, in a project thread | none | on today |
| 2 | PR opened or marked ready | Devin Review (already on). Claude reviews Devin's PRs in a thread | review only; set a per-PR spend limit | on today |
| 3 | A named required check (`app check …`, `smoke`) fails on a repo-owned branch | Devin Automation pushes one fix, or opens one fix PR for `main` | 2 ACU, 1 run at a time | Bob, Devin settings |
| 4 | Issue labelled `bulk-intake` | One Devin session parses the list, removes duplicates against open issues and files every item. No code, no per-item sessions | 1 ACU, `lite` | Bob, Devin settings |
| 5 | Nightly (Level 2) | Devin triage: suggests `worker:` and `area:`, flags duplicates. A preflight skips nights with no new issues | 1 ACU a night | Bob, Devin settings |
| 6 | Weekly (Level 2) | Devin dependency sweep, at most one bump PR. A preflight skips quiet weeks | 3 ACU a week | Bob, Devin settings |
| 7 | PR merged to `main` | Claude rebuilds `next-gig.html`, republishes the artifact, syncs the shared file, checks it in the viewer | none | Bob asks in a thread |
| 8 | Bob tags `v*` | Claude drafts release notes from CHANGELOG | none | GOVERNANCE |

Unlabelled `ready:lite` and `ready` issues wait for nightly triage to add a worker label; nothing
defaults to Devin.

### Guards on every Devin Automation (from Devin's review)

- **Who can start it.** Triggers 1a to 1c check the label event's sender against the maintainers'
  GitHub logins (`bobrapp`, and Ken's once added) and ignore bots, so "only a human adds a start
  label" is enforced, not just written down.
- **No fan-out.** Bulk intake runs as one session. A preflight that returns items would start one
  session per item, each with its own cap.
- **No fix loops.** Trigger 3's preflight skips a run when the failing commit was authored by Devin,
  or when it already tried that head commit (kept in the Automation's state file). It ignores PRs
  from forks: on a public repo, a stranger's failing PR must not start a session.
- **No Wajo.** The Devin org has Wajo MCP servers (`wajo-4d81`, `wajo-fo-69dc`) attached to sessions
  by default. Every Next Gig Automation deselects both, so Next Gig sessions have no Wajo access.
- **No personal details.** Bulk intake and triage stop and flag a maintainer, without copying the
  text into new issues, if an issue or message seems to hold a member's personal details.
- **Spend and rate.** Each Automation sets its per-session cap, a low rate limit (for example 10
  runs a day instead of the default 50 an hour) and, for triggers 3, 5 and 6, one run at a time.
  Devin has no monthly cap on an Automation, so the monthly figure below is an estimate watched in
  Devin's usage page.
- **No race with autofix.** Devin Review's "automatically fix findings" setting stays off, so it
  doesn't race trigger 3.

Devin Automations support GitHub issue, PR, review, check-run and push triggers, schedules,
per-session ACU limits, run rate limits and a preflight step that can skip an event
([Devin docs: Automations](https://docs.devin.ai/product-guides/automations.md)).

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

- **Caps.** Per-session ACU limits as above. Scheduled Devin runs cost at most 46 ACU in a 31-day
  month (31 nights at 1, 5 weeks at 3), and less when the preflights skip quiet runs.
- **One issue, one PR.** A session that finds more files `discovered` issues and stops.
- **Kill switches.** `claude-paused` stops Claude; turning off an Automation stops Devin; "stop"
  stops Fo.
- **No member data to agents.** Synthetic personas only. Devin's org holds a `MCP_WAJO_API_KEY`
  secret behind its Wajo MCP servers, which other org workflows may use. Keep it only if those
  workflows need it and it belongs to a bot or test Wajo account, not a person's; otherwise remove
  the secret and both servers. Either way, Next Gig Automations deselect them.
- **Enforced, not just written.** The `protect-main` ruleset requires only the `app check` job and
  no approvals today. Add `smoke`, `advisories` and `mobile` as required checks now, and one required
  approval once a second maintainer is on the repo.
- **No keys in the app.** A Claude GitHub Action, if added later, uses a separate Anthropic workspace
  key with a monthly spend cap.
- **Who pays.** Devin: the Foundation's Devin plan. Claude: Bob's plan. Fo: each member's own Wajo.
  Bob's Wajo referral stays disclosed and out of pod invites.
- **Open gap.** PRs opened in Bob's name can't carry his own approval until a second maintainer has
  a GitHub account on the repo.

## 6. Rollout

1. Done: Devin reviewed this plan (read-only, 2 ACU cap) and the findings are folded in.
2. Bob accepts ADR 0019 and merges this PR. Claude has created the `bulk-intake`, `fix-approved` and
   `claude-paused` labels; the `next-gig-ticket` playbook already exists in Devin.
3. Bob, in Devin's settings:
   1. Settings > Connections > GitHub > the connection > General: set **Automation scope** to
      **All connected repos**. Devin's GitHub connection covers private repos only by default, and
      Next Gig is public.
   2. Create seven Automations (1a, 1b, 1c, 3, 4, 5, 6) with the caps, guards and preflights above.
      On each: run as the organization, set the cap and rate limit, and deselect both Wajo MCP
      servers.
   3. Check that Devin Review's autofix is off and set its per-PR spend limit.
   4. Decide whether `MCP_WAJO_API_KEY` stays (see section 5).
4. Bob, in GitHub: add `smoke`, `advisories` and `mobile` to `protect-main`'s required checks.
5. Claude builds, one PR each with tests and Spanish strings: one-tap send and read-back, the Fo
   voice link and the opt-in daily check (PR 103); then the zip or folder drop. Voice gets a
   real-phone test.
6. Persona end-to-end tests join CI as the last gate.
7. After two weeks, review time from label to merge, ACUs per merged PR, findings caught before Bob
   looks, and red runs on `main`.
