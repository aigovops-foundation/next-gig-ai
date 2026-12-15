# Contributing to Next Gig AI

Thanks for being here. Many of the people who use this app are having a hard month. Build for them.

## The shortest version

- Use it. Break it. Tell us what you found.
- Open an issue first if you're not sure.
- Send a small PR. Small PRs get merged.
- Be kind. See [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).

## How changes land

- **`main` is protected.** Every change goes through a pull request that needs one approving review
  from a maintainer and a green CI run. Signed commits where possible.
- Every GitHub Action is pinned to a full commit SHA with the version in a comment. Dependabot
  proposes bumps; a maintainer reviews them.
- Bigger things (sending data somewhere new, a new connector, storing data longer) start with an
  ADR in [`docs/decisions/`](docs/decisions/).

## Source layout and formatting

`src/app/app.js` is the core; each section lives in its own file in `src/app/` and is inlined at
its `/*{{module:name}}*/` marker (see `MODULES` in `scripts/build.mjs` and
`docs/architecture/map.md`). Format before you commit:

```sh
(cd tests && npm ci && npx prettier --write --ignore-path ../.prettierignore "../src/app/*.js" "../src/content/*.js" ../src/styles/app.css)
```

CI runs the same command with `--check`.

## Spanish edition

When you add or change words on screen, add the Spanish to `src/content/es.json` (exact English
sentence as the key). Spanish speakers: fixes to the translation are welcome, by PR or through
**Send feedback**. See ADR 0018.

## Run it locally

Open the committed `next-gig.html` in a browser (everything in one file), or serve the folder with any
static server to try the GitHub Pages build (`index.html` needs `vendor/` and `sw.js` served beside it).
Readers do not need to build anything.

To make changes, edit `src/`, run `node scripts/build.mjs` (Node 20+, no dependencies), and commit
both the source changes and the generated files (`index.html`, `next-gig.html`, `sw.js`, `vendor/`).
Resolve conflicts in `src/` and regenerate instead of hand-merging generated files. Run the same checks CI runs:

```sh
node scripts/build.mjs --check
node scripts/check-app.mjs
```

CI also runs browser smoke tests on synthetic data in Chromium and iPhone WebKit (first visit,
every view, a job surviving a reload, PDF and Word import, Delete all my data), an axe scan of the
navigation views at 390px (critical and serious violations fail CI), privacy tests (`tests/privacy.mjs`: nothing sent
without a click, each signed-in person reads and writes only their own `data/users/<id>/` path, no
shared buddy lists on one browser, and the sample walkthrough never touches the member's data), data file tests (`tests/datafile.mjs`:
the file is encrypted, wrong passphrases and changed files load nothing, hostile contents are
sanitized, file-only sessions write nothing to the browser or account) and a
check of the mobile wrapper. Use Node 22.12+ for the browser test dependencies. To run them:

```sh
node tests/filescan.mjs
(cd tests && npm ci && npx playwright install chromium webkit && node smoke.mjs && node smoke.mjs --webkit && node accessibility.mjs && node privacy.mjs && node datafile.mjs && node safe-text.mjs && node guide.mjs && node i18n.mjs && node personas.mjs)
node scripts/check-mobile.mjs
```

Persona journeys (`tests/personas.mjs`) walk three made-up job seekers from first visit to hired. With ffmpeg installed, `node personas.mjs --video && node personas.mjs --webkit --report && node personas-demo.mjs` writes a captioned clip per step and a demo page to `tests/out/personas/` (not committed). To narrate the clips, put one mp3 per line of `tests/personas-narration.json` in `tests/out/narration/` (for example `maya-01.mp3`) before the video run; each step then lasts at least as long as its line. Rebuild the persona documents with `python3 tests/fixtures/personas/make-fixtures.py`.

Test fixtures in `tests/fixtures/` are synthetic. Never commit a real resume or contact list.

## House rules for the app

- Every document or contact file a member gives the app goes through `safeFile` / `safeBytes` (the
  file safety check in `src/app/filescan.js`, ADR 0013) before it is read. The two exceptions have
  their own checks: the locked data file (size limit, then AES-GCM authentication, which rejects any
  changed byte) and JSON backups (size limit, then `fix()` keeps only known fields as plain strings).
- Treat every imported file and every stored value as untrusted. Render it as text: with
  `textContent`, or, inside the app's HTML templates, only through `esc()` (and `safeUrl()` for
  links). Never put a stored value into HTML any other way, and never use stored values in ids or
  selectors without escaping. `tests/safe-text.mjs` plants HTML and script in every stored field and
  opens every view; it must pass. See ADR 0012.
- Prefer inlining a library and adding it to `scripts/vendor-lock.json` and
  `THIRD_PARTY_LICENSES.md`. An external script needs an exact version, an `integrity` hash and
  `crossorigin="anonymous"`.
- Never mix sample data with a member's own data. The sample walkthrough runs in memory only; any
  new action that saves, deletes, shares or sends must check `DEMO` (see `DEMO_BLOCK`).
- Say what leaves the device, right where the button is. Don't claim "nothing is sent" if anything is.
- Disclose any referral or affiliate link next to the link.
- No invented success stories, outcomes or testimonials.
- Accessibility holds: keyboard and visible focus, AA contrast, labels on every control,
  reduced motion respected. Check UI changes at desktop and phone width.
