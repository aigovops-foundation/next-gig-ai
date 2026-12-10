# ADR 0006: A sandboxed sample walkthrough, and one private store per person

- Status: Proposed
- Date: 2026-12-10
- Deciders: Bob Rapp (maintainer)

## Context

New members wanted to see the app working before typing anything personal. The old "Load sample
data" button replaced the member's own entries with sample ones and saved them, so trying it could
overwrite a real pipeline. Separately, Buddy search lists were kept under one browser key even when
signed in, so two people signed in on one browser could see each other's contacts.

## Decision

- The sample walkthrough follows a made-up person (Jordan) and runs in memory only. While it runs,
  the member's own state, library and buddy lists are held aside unchanged; every save path writes
  nothing; Claude features, voice, delete, restore, backups, uploads, Gmail and Drive search, Wajo
  and sharing are blocked, so no Claude reply can land after exit and be saved over real data.
  Exit, Finish or a reload removes it. "Load sample data" is removed.
- Signed in, each person's data lives only under their own `data/users/<id>/`, which the platform
  keeps private even from the publisher. Buddy lists, which never leave the browser, use a key per
  login when signed in. Delete and Remove from this browser clear only the device data and the
  current login's own list, never another login's.
- `tests/privacy.mjs` checks these promises in CI.

## Consequences

- New actions that save, delete, share or send must respect the walkthrough (`DEMO`, `DEMO_BLOCK`).
- Sample people stay clearly fictional and their results are never shareable, so they can't be
  mistaken for testimonials.
- Buddy lists saved while signed in before this change stay under the old key, visible only when
  signed out on that browser, until the member deletes them.
