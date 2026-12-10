# ADR 0004: Source modules, built to one HTML file

- Status: Accepted (Bob Rapp, maintainer, 2026-12-10)
- Date: 2026-12-10
- Deciders: Bob Rapp (maintainer)

## Context

Next Gig ships as `index.html`, which people can open directly or use from GitHub Pages. The
file contains the markup, styles, app code and large base64 libraries. Editing them together
makes small changes hard to review. We want smaller source files without making readers install
anything or changing what the app does.

## Decision

- Put the HTML shell in `src/index.html`, browser code in `src/app/` (shell, views, routing,
  storage and validation), CSS in `src/styles/`, public content in `src/content/`, and the raw
  bytes of existing inlined libraries in `src/vendor/`, with filenames matching the vendor lock.
  Keep each area's source separate from its generated representation in the root `index.html`.
- Use Node built-ins only in `scripts/build.mjs`. Assemble the shell, styles, scripts, content and
  base64 vendor payloads in explicit order, with fixed encoding and line endings. Read only
  checked-in inputs: no network, npm install, bundler, timestamps or machine-specific output.
  Inline the result without introducing runtime module imports or new asset requests.
- Commit the generated `index.html`. Maintainers edit `src/` and run `node scripts/build.mjs`.
  CI runs `node scripts/build.mjs --check`: generate in memory, compare bytes to the committed
  file, and fail if it is missing or differs, without writing it. The first build must be
  byte-identical to `index.html` on `main` immediately before the extraction; the extraction PR
  must leave that file unchanged. Preserve script order, whitespace, storage and output behavior;
  move content to JSON or change module boundaries later if doing so would break byte parity.
- Keep `scripts/vendor-lock.json` at its current path and retain the pinned versions, SHA-256
  digests and license records. Verify raw vendor bytes against the lock before encoding and emit
  the existing `IBS` format. Keep `THIRD_PARTY_LICENSES.md` current on future upgrades. CI also
  runs `node scripts/check-app.mjs` on the root file: its existing SRI, decoded vendor hash, page,
  honesty, hygiene and repo checks still apply. The byte comparison does not replace them.

## Consequences

- If accepted, this revises only ADR 0001's no-build decision for maintainers and CI. The output
  is still one static HTML file, with no build for readers or deployment, no project-run server,
  and no change to data handling or release approval. ADR 0002 still holds.
- ADR 0003 still governs design, installability and mobile. Pages and downloads use the committed
  file; the claude.ai artifact's publishing and storage are unchanged. The manifest and icons
  remain separate install assets, with no service worker added.
- `floot-app/` remains a separate, optional hosted template and design source, not a build input
  or output. Sharing content with it and adding a template CI job are separate changes.
- `mobile/` still copies the root `index.html`, manifest and icons for its optional Capacitor
  wrapper. It does not need the source build, and the Foundation still does not build, sign or
  publish native apps.
- Source diffs are easier to review, but generated output can still conflict. Resolve source
  conflicts and regenerate rather than hand-editing the HTML. This proposal adds no source files,
  build script, workflow or deployment changes.
