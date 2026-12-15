# ADR 0017: A lighter GitHub Pages build, and offline use

- Status: Proposed
- Date: 2026-12-14
- Deciders: Bob Rapp (maintainer)
- Issue: #66 (Dec 2026 full-project review). Amends ADR 0004.

## Context

ADR 0004 builds `src/` into one file with every library inlined. That file was 3.4 MB (1.18 MB
gzipped), about 6-8 seconds on slow 4G, and 3 MB of it is the PDF and Word readers, which most
visits never use. There was a manifest but no offline copy.

## Decision

`scripts/build.mjs` now writes two builds from the same `src/`:

1. **`next-gig.html`: the single file**, exactly as ADR 0004 described (readers inlined as base64).
   It is the claude.ai artifact, the download, and what `mobile/` wraps. The claude.ai frame refuses
   service workers, so nothing there changes.
2. **`index.html` + `vendor/` + `sw.js`: the GitHub Pages build.** The readers are copied to
   `vendor/` byte for byte (checked against `scripts/vendor-lock.json`) and loaded only when a
   member imports a resume, as same-origin scripts with SRI `integrity` pins written into the page.
   The page opens at about 195 KB gzipped (about 250 KB once the Spanish edition, ADR 0018, was added).
3. **Offline copy.** `sw.js` caches the page, manifest and icons on first visit, and the readers the
   first time they are used. It serves only the app's own page from the copy: other pages on the site
   go to the network. Its cache name is a hash of every cached file, so any change is a new version.
   A new version waits: the page shows "A new version of Next Gig is ready" with Reload and Later,
   and asks the member to save their data file first if it has unsaved changes. The worker never
   sees or stores member data.

The Pages build's CSP (ADR 0016) adds `worker-src 'self'` for the service worker; the single file's
does not.

## Evidence

- Both builds pass `scripts/check-app.mjs` (CI runs it on each). All browser suites pass on the
  Pages build; smoke also imports a PDF and a Word file with each build, checks the Pages build opens
  with no reader loaded, works with the network off, caches only the app's own files, lets other pages
  through, and waits for Reload before updating.
- The single file, checked in the claude.ai viewer with the live app's capabilities, loads with no
  errors and every capability works.

## Consequences

- Updating the claude.ai artifact now means publishing `next-gig.html` (as the artifact's
  `index.html`), not `index.html`.
- `vendor/` and `sw.js` are generated output: commit them with `index.html`; CI's `--check` covers all.
- GitHub Pages must serve `.mjs` as JavaScript (it does), or PDF import fails on the site.
