# ADR 0012: How stored text is drawn, and the test that holds us to it

- Status: Proposed
- Date: 2026-12-11
- Deciders: Bob Rapp (maintainer)

## Context

CONTRIBUTING.md said stored values must be rendered with `textContent`, never with `innerHTML`.
The app does not work that way. Every view is an HTML template string with each stored value passed
through `esc()`, which is about 230 places. Devin Review flagged this mismatch on PRs 17, 31, 34, 38,
40 and 42. Each time the values were escaped, so the finding was "pattern", not "hole". But nothing
proved it across the whole app, and one missed `esc()` would be a real hole.

Rewriting all 18 views to build DOM nodes would touch nearly every line of the app for no change a
member could see, and would risk regressions.

## Decision

- Keep the templates. Make the rule match them: stored text is drawn with `textContent`, or, in a
  template, only through `esc()` (with `safeUrl()` for links). Any other route is a bug.
- Add `tests/safe-text.mjs` and run it in CI. It takes the full sample member, plants HTML, script
  and `javascript:` payloads in every stored text field (about 150), plus a library file, then opens
  every view listed in `src/app/app.js`. It fails if:
  - any payload becomes an element, a `javascript:` link or a running script; or
  - the payload text is not visible as plain text (so the test can't pass by showing nothing).
- The test was checked against a deliberately broken build: removing one `esc()` made it fail in
  the expected view.

## Consequences

- Devin's innerHTML notes now have a concrete answer: the pattern is the documented rule, and a test
  enforces it across every view on every PR.
- A new view is covered automatically. A new stored field is covered once the sample member has it.
- While writing the test we found that the app went blank on reload for anyone with saved Where am I
  values. That was a startup ordering bug, not an escaping one, and is fixed in PR 45.
- A full move to DOM building remains possible later, view by view, with this test as the safety net.
