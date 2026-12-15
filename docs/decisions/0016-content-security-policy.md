# ADR 0016: Browser-enforced privacy with a Content-Security-Policy

- Status: Proposed
- Date: 2026-12-14
- Deciders: Bob Rapp (maintainer)
- Issue: #65 (Dec 2026 full-project review)

## Context

PRIVACY.md promises that using the app sends none of a member's entries anywhere. Until now that
was a property of the code alone: one bug, or one injected script, could break it silently.

## Decision

`scripts/build.mjs` adds a `<meta http-equiv="Content-Security-Policy">` to the built page:

- `connect-src 'none'`: fetch, XHR, WebSocket, EventSource and beacons are refused by the browser.
- `script-src 'self'` plus the SHA-256 of each inline script, computed at build time, plus `blob:`
  for the inlined PDF reader's module scripts. Injected inline scripts and handlers don't run.
  `'self'` is needed because the claude.ai artifact host loads its runtime from the page's own origin
  (`/_runtime/*.js`); on GitHub Pages `'self'` is only this repository's files.
- `default-src 'none'`, `img-src 'self' data: blob:`, `font-src data:`, `style-src 'unsafe-inline'`
  (the app uses inline `style=` attributes), `manifest-src 'self'`, `worker-src blob:`,
  `base-uri 'none'`, `object-src 'none'`.

Claude and connector calls on claude.ai go through the host's `window.claude` bridge, which does not
need a network request from the page.

## Evidence

- All browser suites pass with the policy (smoke, privacy, datafile, safe-text, guide, filescan,
  accessibility), including PDF and Word import.
- tests/privacy.mjs checks that fetch (even same-origin) is refused, a beacon never leaves, and an
  injected `onerror` handler and an injected `<script>` don't run.
- In the claude.ai viewer check with the live app's capabilities (db, user, mcp, sample, downloads,
  dictation, tts), the runtime loads, every capability resolves, sign-in and storage work, and the
  console shows no policy errors. Without `'self'`, the host's runtime scripts were blocked.

## Consequences

- Adding a new inline `<script>` needs no manual step: the build hashes it. A script loaded from any
  other site will be refused; that is intended (ADR 0004 already inlines every library).
- If claude.ai changes how its runtime loads, the viewer check will show policy errors: re-run it
  before each artifact publish.
