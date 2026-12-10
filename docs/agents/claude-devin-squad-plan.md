# Claude + Devin squad plan for Next Gig AI

- Status: Proposed, for Bob's review
- Date: 2026-12-10
- Scope: `aigovops-foundation/next-gig-ai` and the agents that work on it
- Snapshot: `main` at `bea533a`; open PRs #1 and #15 to #25

## The short version

Next Gig already has most of what a two-agent team needs. The Foundation runs a work queue with
start labels, a Devin/Claude worker split, nightly triage and human-only merges
(`aigovops-foundation/aigovops`, `queue/WORK.md`). Devin has also built a six-role review squad in
`bobrapp/next-gig-ai-squad-pilot`. What's missing is the wiring between them. Next Gig is not
enrolled in the queue, `main` has no branch protection, and all of the app lives in one 2.8 MB
file, so any two agents working at once collide.

The plan does four things:

1. **Clear the backlog and lock `main`** (this week, no Devin spend). Merge the 11 green PRs in
   order and turn on the protection that CONTRIBUTING.md already claims.
2. **Enroll Next Gig in the Foundation queue.** Use the same labels and rulebook. Claude takes
   `ready:lite` and `ready` tickets, Devin takes `ready:ultra` and the infrastructure work, and
   whichever one writes a PR, the other reviews it.
3. **Split the source, keep the single file.** Move the app into `src/` modules and real vendor
   files, and have a dependency-free build script produce the same single `index.html`. Agents
   can then work in parallel without merge conflicts, and reviewers see readable diffs.
4. **Make the squad a review gate, not a third worker.** The six specialist reviewers run on
   demand on PRs labelled `squad-review`, read-only, and post one report.

Bob still does exactly two things: he starts work (adds a start label) and he merges. Nothing in
this plan spends Devin ACUs or touches the live site without his OK.

---

## 1. Current architecture

| Part | What it is today | Evidence |
|---|---|---|
| App | One static file, `index.html`, 2,823,782 bytes. 147 KB of app JavaScript in one inline script, 11.7 KB of CSS, and 2.66 MB (94%) of base64: PDF.js, mammoth and (after PR 19) fonts | Measured on `bea533a` |
| Storage | Browser `localStorage` (`aigovops-nextgig-v1`, `-lib-v1`). When opened as the claude.ai artifact, a per-person store in the signed-in person's Claude account | README, PRIVACY.md |
| Vendored libraries | Base64 blobs in `IBS={...}`, each pinned by SHA-256 in `scripts/vendor-lock.json` | `scripts/check-app.mjs` |
| CI | One workflow, `ci.yml`, one job: `node scripts/check-app.mjs` (page basics, SRI and lock hashes, honesty rules, secrets, repo files). Actions pinned to SHAs. PR 23 adds an OSV advisory scan. PR 24 adds Playwright smoke tests and a mobile copy check | `.github/workflows/ci.yml` |
| Design | Floot is the design source (ADR 0003). `floot-app/` keeps the hosted-edition template: React 19, TypeScript, serverless endpoints, Postgres. It is not built in CI | `floot-app/README.md` |
| Mobile | Installable PWA (manifest and icons, no service worker). `mobile/` holds an optional Capacitor wrapper of the same file, not built in CI | `mobile/README.md` |
| Hosts | GitHub Pages from `main` (live, public since Dec 10), and the claude.ai artifact, which adds sign-in storage and Claude features | Memory notes, README |
| Governance | ADR 0001 (Proposed), 0002 (Accepted), 0003 (Proposed). CODEOWNERS `@bobrapp`. #11 (name the Project Steward and Review Circle) still open | `docs/decisions/` |

### How agents work on it today

```text
Bob ──asks──> Claude thread ──PR──> Devin Review bot ──comments──> Claude fixes ──> Bob merges
                                                            (devin-ai-integration[bot])
Devin (separate) ── nightly triage of 10 other Foundation repos (not Next Gig)
Devin (separate) ── squad pilot in bobrapp/next-gig-ai-squad-pilot, waiting on a model credential
```

- Claude threads wrote PRs #15 to #25 (fixes for review issues #5 to #14, plus app v8 and a
  walkthrough). All 11 are green and `mergeable_state: clean`. The Devin bot reviewed 9 of them
  and left 4 inline comments in all.
- Devin's recent sessions (read through the Devin API, which costs nothing) include nightly queue
  triage, the squad scaffold (pilot PR 1), a verified one-line fix for #12 (`Object.hasOwn`),
  and an open session that's asking for an Anthropic key so the squad can run on Claude.
- Devin's org has one playbook ("Hi, I'm Devin"), **no knowledge notes**, and two secrets
  (`GITHUB_DIGEST_TOKEN`, `MCP_WAJO_API_KEY`).

## 2. Weak points

Ranked by how much they slow down or endanger agent work.

1. **`main` is unprotected.** The API reports "Branch not protected" and there are no rulesets,
   but CONTRIBUTING.md says every change needs an approving review and green CI. Today every gate
   is advisory. With two autonomous workers, this is the first thing to fix.
2. **Merging is the bottleneck.** 11 PRs are open, all green. Several edit the same CHANGELOG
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
   releasing. #11 (Steward, Review Circle, release approval) is still open.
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

## 4. Squad structure and how work is split

### Who does what

| Member | Is | Takes | Never |
|---|---|---|---|
| **Bob** (and Ken once named) | Maintainers | Starts tickets with a label, makes product calls, merges, tags releases | Hand-edits blobs |
| **Claude** (project threads and the hourly queue worker) | Builder for product work | `ready:lite` and `ready` tickets: app features and UX in `src/app`, copy and privacy wording, content JSON, docs, ADR drafts, fixes from review comments, artifact publishing. Reviews Devin's PRs | `ready:ultra`; secrets, settings, merges |
| **Devin** (Automations and on-demand sessions) | Builder for platform and risky work | `ready:ultra` tickets: the build split, CI and release workflows, dependency upgrades after Dependabot, security and data-handling changes, unknown root causes, anything that spans repos. Nightly triage. The Devin Review bot on every PR | Product copy decisions; merges |
| **Squad** (bradygaster/squad, 6 reviewers, read-only) | Review panel | PRs labelled `squad-review`: architect, security-privacy, accessibility, test-engineer, docs-governance, release. Posts one report comment through a human or worker | Writing code, writing to GitHub on its own, polling |

**Cross-review rule:** whoever writes a PR, the other agent reviews it. Claude's PRs already get
the Devin Review bot. For Devin's PRs, the hourly Claude worker (or a Claude thread) posts a review
before Bob is asked to merge.

### Routing guide

| Kind of task | Rung | Worker | Extra gate |
|---|---|---|---|
| Copy, docs, one-file fix, content JSON | `ready:lite` | Claude | none |
| App feature or bug inside `src/app` with a test | `ready` | Claude | `squad-review` if it touches storage or anything that leaves the device |
| UI change | `ready` | Claude | Screenshots at desktop and phone width; axe check |
| Build system, CI, Pages workflow, rulesets proposal | `ready:ultra` | Devin | Claude review + Bob |
| Library upgrade (PDF.js, mammoth), lock file, advisories | `ready:ultra` | Devin | `squad-review` (security-privacy, release) |
| Storage, privacy, connectors, anything that sends data | `ready:ultra` | Devin | ADR + `squad-review` + Bob |
| Floot template typecheck, Capacitor wrapper | `ready` | Devin | none |
| Flaky test, unknown root cause | `ready:ultra` | Devin | none |

A `ready` ticket that fails three times escalates to `ready:ultra` and passes to Devin, exactly as
`WORK.md` already says.

### Handoff: issues, labels, playbooks

- **Enroll the repo.** One PR in `aigovops-foundation/aigovops` adds Next Gig to the scope list in
  `TRIAGE.md` and to `estate-repos.json`. The labels that rulebook uses are created in Next Gig:
  `queue`, `ready:lite`, `ready`, `ready:ultra`, `worker:claude`, `worker:devin`, `in-progress`,
  `blocked`, `discovered`, `automerge`, `hold`.
- **Next Gig labels.** `area:app`, `area:content`, `area:ci`, `area:docs`, `area:floot`,
  `area:mobile`, `squad-review`, `needs-adr`.
- **Issue templates.** Add the queue's Outcome, Where and Proof fields to the existing bug and
  feature forms, so any ticket can be started without asking a question.
- **AGENTS.md.** Link `queue/WORK.md`, the routing guide above and the build commands. Every agent
  reads it first.
- **Devin knowledge** (free to write, read by every session): repo facts, the house rules, "never
  edit `index.html` directly, edit `src/` and run the build" (after phase 2), and the lock-file
  procedure.
- **Devin playbook `next-gig-ticket`:** lock the ticket, read AGENTS.md, branch
  `devin/<time>-issue-<n>`, build, run check-app and the smoke tests, open a PR whose body follows
  the PR template's Evidence list, post a Receipt, and stop.
- **Squad charters** stay in the pilot repo until phase 3. Then they move to `.squad/` in Next Gig,
  with `governance.md` unchanged (read-only, human-gated, synthetic data only).

### Review gates

| Gate | Passes when | Enforced by |
|---|---|---|
| G0 CI | check-app, build `--check`, smoke tests and advisories are green | Ruleset (required checks) |
| G1 Cross-agent review | The other agent's review is posted and every finding is answered or fixed | PR template checkbox; Bob checks it |
| G2 Squad | For `squad-review` PRs: no open red findings in the squad report | Label + report comment |
| G3 Human | One CODEOWNER approval, then merge | Ruleset |
| G4 Release | Bob or the Steward tags `v*`; Pages and the artifact are published from that tag | Pages workflow + #11 |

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
2. On the Mac, run:
   ```sh
   claude mcp add -s user -t http devin https://mcp.devin.ai/mcp \
     -H "Authorization: Bearer $(op read 'op://Devin/claude-code/credential')"
   ```
   With an enterprise service-user key or a personal token, also add
   `-H "X-Org-Id: <org id from Settings > Devin API>"`.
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
| 0. Stabilize | Dec 10 to 13 | Merge #16, #15, #21, #22, #18, #19, #20, then #23 and #24 (CI), then #25 and #17 (features), rebasing CHANGELOG as you go. Turn on the ruleset. Answer #11. Close #1 or merge it. | Bob merges; Claude rebases | none |
| 1. Wire up | Dec 14 to 18 | Enrollment PR in `aigovops`, labels, issue templates, AGENTS.md update, Devin knowledge notes and the `next-gig-ticket` playbook. One pilot `ready:ultra` ticket with a cap of 5 ACUs: draft ADR 0004 and a build-split spike | Claude writes the docs; Devin runs the pilot | about 5 ACUs, with Bob's OK |
| 2. Split | Dec 19 to Jan 5 | Devin builds `src/` and `scripts/build.mjs`, with a byte-identical first build. Claude moves content to JSON and the Floot template to import it. Add typecheck, axe and `cap sync` jobs | Devin (ultra) and Claude (ready), reviewing each other | capped per ticket |
| 3. Squad gate and release channel | Jan 5 to the Jan 2027 session | Bring the squad into the repo as the `squad-review` gate. Pages deploys from tags. Artifact publishing joins the release checklist. Code freeze one week before the session | Devin (CI); Claude (docs, artifact) | capped |
| 4. Steady state | After the session | Nightly triage covers Next Gig, Claude checks hourly, retro every two weeks with the squad's retrospective ceremony | All | per ticket |

### Measures to watch

- Time from start label to merge, and the number of PRs open longer than 48 hours (target under 3).
- Review findings per PR, and how many were caught before Bob looked.
- Escalations from `ready` to `ready:ultra`, and `blocked` tickets.
- ACUs per merged Devin PR, reported in the Receipt comment.
- CI red rate on `main` (target zero, which the ruleset guarantees).

## 7. Decisions for Bob

1. Spend Devin ACUs on the phase 1 pilot, capped at 5? Nothing runs before you say yes.
2. Enroll Next Gig in the Foundation work queue (recommended), or keep it thread-driven?
3. Accept the `src/` plus build-to-one-file approach, to be written up as ADR 0004?
4. Where should the squad run: Claude Code on your Mac (no new key), or Devin's machine with a
   capped Anthropic workspace key?

## Guardrails that don't change

- The rules in AGENTS.md and CONTRIBUTING.md hold for every agent: no server, analytics, secrets or
  invented outcomes, and nothing public without a human.
- Only synthetic data in prompts, tests and squad runs. Never a real member's resume, contacts or
  check-in.
- No agent merges, changes settings or secrets, or tags a release.
- The pause switch in `WORK.md` (an issue labelled `claude-paused`) stops Claude. Devin's
  Automations can be turned off in Devin's settings.
