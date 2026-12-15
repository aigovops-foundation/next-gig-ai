# AGENTS.md

Coding agents (Claude Code, Devin, Codex, Copilot, Cursor and others): the app ships as static
files built from `src/` (ADR 0004, ADR 0017). Edit `src/`, run `node scripts/build.mjs`, and commit both source and generated
output (`index.html`, `next-gig.html`, `sw.js`, `vendor/`). Resolve conflicts in `src/` and regenerate rather than hand-merging generated files.

Fast facts:
- Checks (Node 20+): `node scripts/build.mjs --check` and `node scripts/check-app.mjs`. CI also runs `tests/smoke.mjs`, `tests/privacy.mjs` and `tests/datafile.mjs` (Playwright) and
  `scripts/check-mobile.mjs`; see CONTRIBUTING.md.
- `src/app/app.js` is the core; sections are separate files in `src/app/` inlined at `/*{{module:…}}*/` markers.
  Format with Prettier before committing (command in CONTRIBUTING.md); CI checks it.
- Read the house rules in [CONTRIBUTING.md](CONTRIBUTING.md) before changing the app.
- Never weaken a check in `scripts/check-app.mjs` to pass it.
- Never add analytics, tracking, a server, secrets or API keys.
- Never add claims of guaranteed jobs, outcomes or certification, or invented testimonials.
- Anything public (releases, Pages changes to visibility) needs a human's approval first.

## Work queue (Claude, Devin and humans)

This repo is part of the AiGovOps Foundation work queue. Follow
[queue/WORK.md](https://github.com/aigovops-foundation/aigovops/blob/main/queue/WORK.md) for every
ticket labelled `queue`: lock with `in-progress`, branch `<worker>/<unix-time>-issue-<n>`, open one PR
whose body starts "Fixes aigovops-foundation/<issue-repository>#<n>", naming the repository that
holds the ticket (often `aigovops`, not this one), then post a Receipt and stop.

- Start labels: `ready:lite` (copy, docs, one-file fix), `ready` (a change with a test),
  `ready:ultra` (build, CI, storage, privacy, connectors, unknown root cause; always Devin).
  Only a human adds them. Triage sets `worker:claude` or `worker:devin`.
- Areas: `area:app`, `area:content`, `area:ci`, `area:docs`, `area:floot`, `area:mobile`.
  `needs-adr` means no code until an ADR in `docs/decisions/` is accepted.
- Cross-review: whoever writes a PR asks the other agent to review it. A bot's review is never a
  maintainer approval.
- The plan behind this: [docs/agents/claude-devin-squad-plan.md](docs/agents/claude-devin-squad-plan.md).
- Event and scheduled runs, caps and lanes: [docs/agents/full-automation-plan.md](docs/agents/full-automation-plan.md) (ADR 0019).
  `bulk-intake` issues are split into one issue per item; no code.
