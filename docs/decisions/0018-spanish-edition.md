# ADR 0018: A Spanish edition, AI-translated and labelled for review

- Status: Proposed
- Date: 2026-12-15
- Deciders: Bob Rapp (maintainer)
- Issue: #68 (Dec 2026 full-project review, raised by Claude and Devin)

## Context

Next Gig is written only in English. Many people laid off or reskilling in North America read
Spanish first. The app is one hand-written file of template strings (`src/app/app.js` and its
modules), with no message catalogue, so a classic i18n refactor would touch nearly every line and
collide with every open pull request.

Bob chose (2026-12-15) that Claude translates the whole app now, and that the Spanish edition says
plainly that it is AI-translated and asks Spanish speakers to send fixes through Send feedback.

## Decision

1. **A runtime translator over the rendered page** (`src/app/i18n.js`). The English source stays
   as it is. When a member picks **Español**, the module swaps the app's own words for Spanish from a
   fixed dictionary, `src/content/es.json`, which the build parses and inlines (a broken file fails
   the build). It translates text nodes and the `placeholder`, `aria-label` and `title`
   attributes, and a `MutationObserver` translates whatever the app draws next: new views, dialogs
   and toasts.
2. **Exact sentences first, then numbers and months.** A sentence with no exact entry is tried again
   with its numbers and month abbreviations as slots, so "3 of 23 steps done." uses the entry for
   "0 of 23 steps done." Only entries whose numbers and months appear in the same order in both
   languages are used that way. Text with no entry stays English.
3. **Never member data.** Form fields (`input`, `textarea`, `select`, editable text), an `option`
   whose text is its value, and anything marked `translate="no"` or `data-noi18n` are never
   touched, so nothing typed or saved changes, and backups and data files stay language-neutral.
   The brand name stays "Next Gig".
4. **Switching back is exact.** The module remembers each English original it replaced, and English
   restores the page byte for byte. `<html lang>` follows the choice.
5. **Labelled AI translation.** In Spanish a note under the header says the translation was made with
   AI and is awaiting review, with a **Send feedback** button. Corrections come through member
   feedback (ADR 0010), like any other change.
6. **A preference, not data.** The choice is one key in this browser, `aigovops-nextgig-lang`
   (`es`, or absent for English), like `ng-theme`. It holds nothing personal and nothing leaves the
   device.

## Consequences

- About 990 strings, 50,000 characters, are in Spanish. `tests/i18n.mjs` (Chromium and iPhone
  WebKit in CI) checks the switch, the exact restore, the reload, that typed and saved data never
  change, toasts, number slots and that every view renders.
- Text built from pieces (for example a toast that names a file) stays English when no entry fits.
  Drafts and prompts the app writes for Claude, Wajo, LinkedIn or email, and Claude's answers, stay
  English for now; a member can ask for Spanish in their own words.
- A new English sentence shows in English until someone adds it to `es.json`. A follow-up could have
  CI list English strings that have no Spanish entry.
- A string a member types that happens to equal a dictionary entry, and is shown as plain text in a
  card, could appear in Spanish on screen. The saved value is never changed.
- A second language would be one more dictionary and a picker instead of a toggle.
