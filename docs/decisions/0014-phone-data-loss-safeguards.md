# ADR 0014: Safeguards against losing data on phones

- Status: Proposed
- Date: 2026-12-12
- Deciders: Bob Rapp (maintainer)
- Issue: #49 (Dec 2026 full-project review, P0)

## Context

ADR 0007 made "Only in my data file" the default when a first visit creates the data file. In that
mode nothing is saved until the member saves the file, and the only guard is a `beforeunload`
prompt. iPhone Safari and Android Chrome close background tabs without firing `beforeunload`, so a
member who adds jobs on a phone and switches apps can lose everything since their last save, with
no warning. Separately, Safari can clear a site's browser storage after 7 days without a visit, and
the app never asked the browser to keep its data.

## Decision

- When a first visit creates the data file, the default is now "In my data file, and also in this
  browser". "Only in my data file" stays one tap away, and its label now says unsaved changes are
  lost if the page closes first.
- Opening an existing file keeps its default (nothing kept), because opening on a shared or borrowed
  device is a main reason to use the file.
- In file-only mode the page notes how long changes have been unsaved, and when the member comes
  back to the page after it was hidden, it shows an "Unsaved changes" reminder.
- After the first successful save to browser storage, the app calls `navigator.storage.persist()`
  once. Browsers may ignore it; nothing is sent anywhere.
- Your data tells iPhone and iPad members that Safari can clear saved data after 7 days without a
  visit, and to save their file now and then or add Next Gig to the Home Screen.

## Not decided here

An encrypted autosave of the locked file into the browser (IndexedDB) would close the gap for
file-only mode, but it changes the promise "nothing is kept in this browser". It needs its own
decision.

## Consequences

- A new member's data survives a phone closing the page.
- File-only members still need to save their file; they now get clearer warnings.
- Tests: `tests/datafile.mjs` checks the new default and the come-back reminder;
  `tests/smoke.mjs` checks that persistent storage is requested after a save.
