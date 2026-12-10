# AGENTS.md

Coding agents (Claude Code, Devin, Codex, Copilot, Cursor and others): this repo is one static
file, `index.html`, plus docs. There is no build.

Fast facts:
- Check: `node scripts/check-app.mjs` (Node 20+). CI also runs `tests/smoke.mjs` and `tests/privacy.mjs` (Playwright) and
  `scripts/check-mobile.mjs`; see CONTRIBUTING.md.
- Read the house rules in [CONTRIBUTING.md](CONTRIBUTING.md) before changing the app.
- Never weaken a check in `scripts/check-app.mjs` to pass it.
- Never add analytics, tracking, a server, secrets or API keys.
- Never add claims of guaranteed jobs, outcomes or certification, or invented testimonials.
- Anything public (releases, Pages changes to visibility) needs a human's approval first.
