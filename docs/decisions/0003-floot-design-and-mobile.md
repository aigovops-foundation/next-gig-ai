# ADR 0003: Floot as the design source; installable and optional native apps from the same file

- Status: Proposed
- Date: 2026-12-10
- Deciders: Bob Rapp (maintainer)

## Context

Bob asked for Next Gig as a complete mobile app as well as a web app, built with Floot. A full
Floot build was made: React, sign-in, a shared Postgres database and AI through Floot. Bob then
set the operating model (ADR 0002): the Foundation hosts and manages nothing, and GitHub Pages
serves the live app. He asked to use Floot to make it look good and, optionally, to offer
iOS and Android apps.

## Decision

- The live app stays the single file `index.html` on GitHub Pages, with data on the device.
- Floot is the design tool. The Floot build's look is brought into `index.html`: an off-white
  ground with white cards, a compact phone header, a light-or-dark theme switch, and a white
  phone tab bar with icons where magenta marks the current tab.
- `index.html` becomes installable: `manifest.webmanifest`, icons in `icons/`, and iOS home-screen
  meta tags. No service worker is added.
- `mobile/` holds an optional Capacitor wrapper of the same file for anyone who wants store
  apps. The Foundation does not build, sign or publish them.
- `floot-app/` keeps the Floot source as a template for a group that wants to run its own hosted
  copy. The Foundation does not deploy it. The Floot preview made during the build is not published.

## Consequences

- No new server, account or tracking for the Foundation's app. ADR 0001 and ADR 0002 hold.
- The hosted template has accounts and a database. Whoever deploys it owns that data and must
  update its privacy text.
- `scripts/check-app.mjs` still checks only `index.html`. `floot-app/` and `mobile/` are not
  built in CI. A follow-up may add a typecheck for `floot-app/` and a `cap sync` smoke test.
- Update (2026-12-12, #56): `floot-app/` is frozen at its Dec 10 state. A typecheck is not possible
  in this repository because Floot's seeded UI kit, auth and database helpers are not included. Its
  README lists the features it lacks.
- Update (2026-12-17, aigovops-foundation/aigovops#121): `floot-app/` and `mobile/` are removed
  from `main`. Neither was built, tested or published, and phones are served by Add to Home Screen
  and the offline `next-gig.html`. Both stay available on the branch `archive/floot-app-and-mobile-2026-12`.
- Data in a phone wrapper lives in the app's web storage and is lost if the app is deleted, so
  the docs point people to the backup button.
