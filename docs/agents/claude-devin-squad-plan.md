# Claude + Devin squad plan for Next Gig AI

- Status: Proposed, for Bob's review
- Date: 2026-12-10
- Scope: `aigovops-foundation/next-gig-ai` and the agents that work on it
- Snapshot: `main` at `bea533a`; open PRs #1 and #15 to #25

## The short version

Next Gig already has most of what a two-agent team needs. The Foundation runs a work queue with
start labels, a Devin/Claude worker split, nightly triage and human-only merges
(`aigovops-foundation/aigovops`, `queue/WORK.md`). Devin has also built a six-role review squad in
`aigovops-foundation/next-gig-ai-squad-pilot`. What's missing is the wiring between them. Next Gig is not
enrolled in the queue, `main` has no branch protection, and all of the app lives in one 2.8 MB
file, so any two agents working at once collide.

The plan does four things:

1. **Clear the backlog and lock `main`** (this week, no Devin spend). Merge the ready PRs one at
   a time, rechecking each, and turn on the protection that CONTRIBUTING.md already claims.
2. **Enroll Next Gig in the Foundation queue.** Use the same labels and rulebook. Triage balances
   `ready:lite` and `ready` tickets between Claude and Devin, Devin takes every `ready:ultra`, and
   whichever one writes a PR asks the other for a review.
3. **Split the source, keep the single file.** Move the app into `src/` modules and real vendor
   files, and have a dependency-free build script produce the same single `index.html`. Agents
   can then work in parallel without merge conflicts, and reviewers see readable diffs.
4. **Make the squad a review panel, not a third worker.** The six specialist reviewers run
   read-only on a PR a human names, and a human posts their report, as the pilot's governance requires.

Bob still does exactly two things: he starts work (adds a start label) and he merges. Nothing in
this plan spends Devin ACUs or touches the live site without his OK.

---

## 1. Current architecture

| Part | What it is today | Evidence |
|---|---|---|
| App | One static file, `index.html`, 2,823,782 bytes. 147 KB of app JavaScript in one inline script, 11.7 KB of CSS, and 2.66 MB (94%) of base64 PDF.js and mammoth. Fonts still load from Google Fonts until PR 19 bundles them | Measured on `bea533a` |
| Storage | Browser `localStorage` (`aigovops-nextgig-v1`, `-lib-v1`). When opened as the claude.ai artifact, a per-person store in the signed-in person's Claude account | README, PRIVACY.md |
| Vendored libraries | Base64 blobs in `IBS={...}`, each pinned by SHA-256 in `scripts/vendor-lock.json` | `scripts/check-app.mjs` |
| CI | One workflow, `ci.yml`, one job: `node scripts/check-app.mjs` (page basics, SRI and lock hashes, honesty rules, secrets, repo files). Actions pinned to SHAs. PR 23 adds an OSV advisory scan. PR 24 adds Playwright smoke tests and a mobile copy check | `.github/workflows/ci.yml` |
| Design | Floot is the design source (ADR 0003). `floot-app/` keeps the hosted-edition template: React 19, TypeScript, serverless endpoints, Postgres. It is not built in CI | `floot-app/README.md` |
| Mobile | Installable PWA (manifest and icons, no service worker). `mobile/` holds an optional Capacitor wrapper of the same file, not built in CI | `mobile/README.md` |
| Hosts | GitHub Pages from `main` (live, public since Dec 10), and the claude.ai artifact, which adds sign-in storage and Claude features | Memory notes, README |
| Governance | ADR 0001 (Accepted), 0002 (Accepted), 0003 (Proposed). CODEOWNERS `@bobrapp`. #11 (name the Project Steward and Review Circle) still open | `docs/decisions/` |

### How agents work on it today

```text
Bob ──asks──> Claude thread ──PR──> Devin Review bot ──comments──> Claude fixes ──> Bob merges
                                                            (devin-ai-integration[bot])
Devin (separate) ── nightly triage of 10 other Foundation repos (not Next Gig)
Devin (separate) ── squad pilot in aigovops-foundation/next-gig-ai-squad-pilot, waiting on a model credential
```

- Claude threads wrote PRs #15 to #25 (fixes for review issues #5 to #14, plus app v8 and a
  walkthrough). All 11 are green; #17 and #25 are drafts. The Devin bot reviewed 9 of them
  and left 4 inline comments in all.
- Devin's recent sessions (read through the Devin API, which costs nothing) include nightly queue
  triage, the squad scaffold (pilot PR 1), an independent scratch test of a one-line fix for #12
  (the squad's own #12 run failed Copilot sign-in before any reviewer answered),
  and an open session that's asking for an Anthropic key so the squad can run on Claude.
- Devin's org has one playbook ("Hi, I'm Devin"), **no knowledge notes**, and two secrets
  (`GITHUB_DIGEST_TOKEN`, `MCP_WAJO_API_KEY`).

## 2. Weak points

Ranked by how much they slow down or endanger agent work.

1. **`main` is unprotected.** The API reports "Branch not protected" and there are no rulesets,
   but CONTRIBUTING.md says every change needs an approving review and green CI. Today every gate
   is advisory. With two autonomous workers, this is the first thing to fix.
2. **Merging is the bottleneck.** 11 PRs are open and green (9 ready, 2 drafts). Several edit the same CHANGELOG
   lines and the same regions of `index.html`, so each merge makes the rest go stale. More
   agents would make this worse, not better.
3. **The monolith blocks parallel work.** Every app change lands in one 2.8 MB file, 94% of which
   is base64. Diffs are hard to review for people and for the Devin bot, two agents editing at
   once almost always conflict, and agent context windows fill up on blobs.
4. **Three separate coordination systems.** Thread-driven Claude work, the Foundation queue (Next
   Gig isn't in `TRIAGE.md` scope or `estate-repos.json`) and the squad pilot (a separate repo
   with its own rules). Nothing routes tickets between them.
5. **Content is copied and drifts.** `floot-app/helpers/ngContent.tsx` (18 KB) is a hand port of
   the app's content. `floot-app/` and `mobile/` aren't built in CI, so they can rot without
   anyone noticing.
6. **The Devin connection is fragile and spreads credentials around.** There's no Devin connector
   in claude.ai, and the `devin connect` bridge to Bob's Mac keeps dropping (it changed hostname
   between runs). The squad pilot asked first for a Copilot token, then an Anthropic key. Every
   new credential is one more thing that can leak or bill by surprise.
7. **The two hosts aren't in step.** The Pages file and the claude.ai artifact are published by
   hand and can differ. PR 23's module-blob loading is untested under the artifact host's CSP.
8. **The release gate isn't defined.** Pages serves whatever is on `main`, so merging is
   releasing. #11 (record release approval and tell a live preview from a release) is still open.
9. **Reviews are one-sided.** The only second reviewer is a bot. Bob can't be a requested reviewer
   on PRs the integration opens in his name, so the human approval step isn't recorded.
10. **Devin has nothing written down about this repo.** No knowledge notes and no Next Gig
    playbook, so every Devin session rediscovers AGENTS.md, the lock file and the house rules.

## 3. Target architecture

Hold on to what makes Next Gig trustworthy: one static file, data on the device, no server, every
byte pinned. Change how the file is made.

```text
src/
  app/            one ES module per area: shell, today, pipeline, prep, me, load-story,
                  buddy-search, coffee, pod, where-am-i, storage, sanitize, router
  styles/         tokens.css (from Floot base.css), app.css
  content/        roles.json, tools.json, plan.json, journey.json, scam-checks.json
  vendor/         pdf.js, mammoth, fonts as real files (hash-locked)
scripts/
  build.mjs       Node built-ins only: inline src/ + vendor/ into index.html
  check-app.mjs   unchanged rules, run against the built file
index.html        built and committed, so Pages, downloads and the artifact still get one file
```

- **The build stays boring.** `scripts/build.mjs` only concatenates and base64-inlines, with no
  bundler and no npm dependencies. CI runs `node scripts/build.mjs --check` and fails if the
  committed `index.html` doesn't match `src/`. People who download the file notice no change, and
  ADR 0001's "no build step" still holds for them. This needs **ADR 0004**.
- **Content is data.** `src/content/*.json` feeds both `index.html` and `floot-app/` (the Floot
  template imports the JSON instead of keeping a hand-written copy). One edit updates both.
- **Storage sits behind one adapter.** `storage.js` has a `local` backend and a `claude-artifact`
  backend behind one interface with one sanitizer (`fixState`), plus unit tests. The artifact
  build switches backends with a flag, so it's no longer hand-edited.
- **CI tests what each job is responsible for.** check-app (exists), build `--check`, OSV advisories (PR 23),
  Playwright smoke tests at phone and desktop width (PR 24), axe accessibility checks, a
  `tsc --noEmit` typecheck of `floot-app/`, and a `cap sync` dry run of `mobile/`. Each runs only
  when its paths change.
- **Releases are explicit.** Pages deploys from a `v*` tag through a pinned Pages workflow, not
  on every push to `main`. That way `main` can move at agent speed while the public site changes
  only when Bob (or the Steward named in #11) tags a release. Publishing the artifact is part of
  the same release checklist.
- **The repository enforces the rules.** A ruleset on `main` requires the CI checks, one CODEOWNER
  approval, squash merges, a linear history and no force pushes. Bots can comment but can't satisfy
  the approval requirement.

### Build-split risks to plan for

- The first build must reproduce today's bytes exactly: fixed file order, LF line endings, and the
  vendor hashes and `check-app.mjs` checks unchanged.
- Splitting the source doesn't stop conflicts in the generated `index.html`. Rebuild after every
  rebase and never hand-merge the generated file.
- Later module changes can break inline scope, opening the file with `file://`, the PDF worker,
  the artifact host's CSP and storage, and the mobile copy. Keep the manifest and icons separate,
  and test each one with synthetic fixtures.

## 4. Squad structure and how work is split

### Who does what

| Member | Is | Takes | Never |
|---|---|---|---|
| **Bob** (and another maintainer once named) | Maintainers | Starts tickets with a label, makes product calls, merges, tags releases | Hand-edits blobs |
| **Claude** (project threads and the hourly queue worker) | Builder | `ready:lite` and `ready` tickets that triage gives it: app features and UX, copy and privacy wording, content, docs, ADR drafts, fixes from review comments, artifact publishing. Reviews Devin's PRs when asked | `ready:ultra`; secrets, settings, merges |
| **Devin** (Automations and on-demand sessions) | Builder | Every `ready:ultra` ticket, plus `ready:lite` and `ready` tickets that triage gives it. Nightly triage. Devin Review on PRs where it's turned on | Product copy decisions; merges |
| **Squad** (bradygaster/squad, 6 reviewers, read-only) | Review panel | A PR a human names: architect, security-privacy, accessibility, test-engineer, docs-governance, release. A human posts its report | Writing code, writing to GitHub, polling |

**Rung is separate from owner.** As `WORK.md` already says, the start label sets the rung, and
triage balances `worker:claude` and `worker:devin` by open load. Unlabelled tickets default to
Devin, and `ready:ultra` is always Devin's. Failures climb one rung at a time: lite → normal →
ultra → `blocked`, waiting for a human. The lock and Receipt rules are unchanged.

**Cross-review is requested, not assumed.** The hourly Claude worker picks up tickets, not
reviews, so a review of Devin's PR is asked for explicitly in a Claude thread. Devin Review covers
only the repos where it's configured. A bot's comment is never a CODEOWNER approval.

### Routing guide (by risk, not by kind)

| Kind of task | Rung | Extra gate |
|---|---|---|
| Copy, docs, one-file fix, content | `ready:lite` | none |
| App feature or bug that sends and stores nothing new, with a test | `ready` | none |
| UI change | `ready` | Screenshots at desktop and phone width; axe check |
| Routine dependency bump, Floot typecheck, Capacitor wrapper | `ready`, or `ready:ultra` if risky | Advisory scan green |
| Build system, CI, Pages workflow | `ready:ultra` (Devin) | Claude review + Bob |
| Storage, privacy, connectors, anything that sends data | `ready:ultra` (Devin) | ADR + squad review on request + Bob |
| Flaky test, unknown root cause | `ready:ultra` (Devin) | none |

### Handoff: issues, labels, playbooks

- **Enroll the repo.** Add Next Gig to `estate-repos.json`, and to the repository list in the
  nightly triage Automation's prompt (that's where triage's scope lives today; `TRIAGE.md` has no
  list of its own). Create the queue labels in Next Gig: `queue`, `ready:lite`, `ready`,
  `ready:ultra`, `worker:claude`, `worker:devin`, `in-progress`, `blocked`, `discovered`,
  `automerge`, `hold`.
- **Next Gig labels.** `area:app`, `area:content`, `area:ci`, `area:docs`, `area:floot`,
  `area:mobile`, `needs-adr`.
- **Issue templates.** Add the queue's Outcome, Where and Proof fields to the existing bug and
  feature forms.
- **Repo instructions first.** AGENTS.md links `queue/WORK.md`, the routing guide and the build
  commands, and it's the one place facts live. Devin reports that Knowledge is being deprecated, so
  don't rely on it.
- **Devin playbook `next-gig-ticket`,** chosen explicitly when a session or Automation starts:
  lock, read AGENTS.md, branch, build, check, open a PR with the template's Evidence list, post a
  Receipt, stop. Automations need their triggers, identity and limits set by Bob.
- **Squad.** It stays in the pilot repo under its current governance: a task a human supplies, and
  GitHub writes made only by humans. Any change to that governance, including a label-triggered
  gate, is Bob's decision.

### Review gates

| Gate | Passes when | Enforced by |
|---|---|---|
| G0 CI | Every required check is green | Ruleset |
| G1 Cross-agent review | The other agent's review was requested and every finding is answered | PR template; Bob checks |
| G2 Squad (on request) | A human ran the squad on the PR and no red findings remain open | Human |
| G3 Human | One approval from an eligible maintainer who isn't the author, then merge. PRs opened in Bob's name need a second maintainer | Ruleset |
| G4 Release | Bob or the Steward approves a release, recorded per #11 | Release process from #11 |


## 5. Setting up the Devin connection

You can set this up three ways. Use A now, and add B or C only when you want Claude to drive Devin
conversationally.

**A. Devin's REST API from Claude's cloud sessions (works today).** Claude sessions in this
project already reach `api.devin.ai` with the org's key, held by the proxy so Claude never sees
it. Reading sessions, playbooks and knowledge is free. Creating or messaging a session spends
ACUs, so Claude asks Bob first and sets `max_acu_limit` on every session it creates.

**B. Claude Code on Bob's Mac with the Devin MCP server.**

1. In Devin, go to Settings > Service users and create an **org-scoped service user** named
   `claude-code`, with a `cog_` key. An org-scoped key doesn't need `X-Org-Id`. Save it in
   1Password.
2. On the Mac, add the server with a placeholder, not the key itself. The single quotes keep the
   shell from expanding it, so the key never appears in a command line or in the config file;
   Claude Code expands `${DEVIN_API_KEY}` in MCP headers when it starts the server:
   ```sh
   claude mcp add -s user -t http devin https://mcp.devin.ai/mcp \
     -H 'Authorization: Bearer ${DEVIN_API_KEY}'
   ```
   With an enterprise service-user key or a personal token, also add
   `-H "X-Org-Id: <org id from Settings > Devin API>"`.
   Start Claude Code through 1Password so the key lives only in that process's environment:
   ```sh
   DEVIN_API_KEY='op://Devin/claude-code/credential' op run -- claude
   ```
3. Check it with `claude mcp list`, then ask Claude Code to "list my Devin sessions". You get
   `devin_session_create`, `devin_session_interact`, `devin_session_gather`, playbook, knowledge,
   schedule and review tools.
4. Use legacy `apk_` keys only for the wiki tools. The session tools reject them.

**C. A claude.ai custom connector.** In claude.ai Settings > Connectors > Add custom connector,
enter `https://mcp.devin.ai/mcp`. The earlier attempt stopped at the connect step. If the form
can't send a bearer header, don't fight it: A already covers cloud work, and B covers the Mac.

**Credential rules for the squad.** Don't paste a personal Anthropic key into Devin. If the squad
needs to run the Claude client on Devin's machine, create a separate Anthropic workspace key with
a monthly spend cap, store it as a Devin secret named `ANTHROPIC_API_KEY_SQUAD`, and revoke it when
the pilot ends. Otherwise, run the squad from Claude Code on the Mac, which uses Bob's existing
plan.

## 6. Phased rollout

| Phase | When | Work | Who | Devin cost |
|---|---|---|---|---|
| 0. Stabilize | Dec 10 to 13 | Merge the ready PRs one at a time, rechecking CI, review and draft state before each merge (#17 and #25 are drafts). Turn on branch protection separately from any release decision. Answer #11. Merge or close #1 | Bob merges; Claude rebases | none |
| 1. Pilot | Dec 10 (running) | Capped Devin session (5 ACUs, approved Dec 10): one review comment on PR 26 and a draft-only ADR 0004. No spike, no child sessions | Devin | 5 ACUs max |
| 1b. Wire up | Dec 14 to 18 | Enroll in the queue, add labels and issue templates, update AGENTS.md, add the `next-gig-ticket` playbook | Claude writes the docs, Bob sets up Automations | none |
| 2. Parity build | After ADR 0004 is accepted | `src/` and `scripts/build.mjs`. The first build must be byte-identical to today's `index.html`, with fixed ordering and line endings and unchanged vendor hashes | Devin (ultra), Claude reviews | capped per ticket |
| 3. Separate decisions | Each one when it's ready | Shared content with Floot, the storage adapter, squad gate changes, deploying Pages from tags. Each gets its own ADR or decision | As decided | as decided |
| 4. Steady state | After the Jan 2027 session | Nightly triage covers Next Gig, Claude checks hourly, retro every two weeks | All | per ticket |

Per-session ACU caps don't pool across sessions, so the pilot doesn't fan out into child
sessions.

### Measures to watch

- Time from start label to merge, and the number of PRs open longer than 48 hours (target under 3).
- Review findings per PR, and how many were caught before Bob looked.
- Escalations from `ready` to `ready:ultra`, and `blocked` tickets.
- ACUs per merged Devin PR, reported in the Receipt comment.
- CI red rate on `main` (target zero, which the ruleset guarantees).

## 7. Decisions for Bob

1. Done (Dec 10): a 5-ACU Devin pilot to review this plan and draft ADR 0004.
2. Enroll Next Gig in the Foundation work queue (recommended), or keep it thread-driven?
3. Done (Dec 10): Bob accepted ADR 0004 (`src/` plus build to one file). Phase 2, the parity build, can start once Bob approves its Devin budget.
4. Where should the squad run, and should its governance change: Claude Code on your Mac (no new key), or Devin's machine with a
   capped Anthropic workspace key?

## Open questions (from Devin's review of this plan)

- Which identity can open PRs independently of Bob, so his approval counts as a review?
- Which Devin Automations and Review settings are actually enabled for this repo?
- Who owns keeping the claude.ai artifact in step with Pages?
- Who approves changes to the squad pilot's governance?
- Settled: Claude's cloud sessions reach `api.devin.ai` through the proxy (checked Dec 10; this
  pilot was started that way). The nightly triage scope is set in the triage Automation's prompt.

## Guardrails that don't change

- The rules in AGENTS.md and CONTRIBUTING.md hold for every agent: no server, analytics, secrets or
  invented outcomes, and nothing public without a human.
- Only synthetic data in prompts, tests and squad runs. Never a real member's resume, contacts or
  check-in.
- No agent merges, changes settings or secrets, or tags a release.
- The pause switch in `WORK.md` (an issue labelled `claude-paused`) stops Claude. Devin's
  Automations can be turned off in Devin's settings.
