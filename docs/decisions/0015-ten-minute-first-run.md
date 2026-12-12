# ADR 0015: A 10-minute first run

- Status: Accepted (Bob Rapp, 2026-12-12)
- Date: 2026-12-12
- Deciders: Bob Rapp (maintainer)
- Issue: #62 (Dec 2026 full-project review, raised by Claude and Devin)

## Context

A first visit to Get started stacks seven entry points: the Fo and Wajo cards, the data-file offer
(passphrase twice, a tick box, where data lives), the sample walkthrough, the guided interview, Where
am I, the whole of Load my story and the 14-step walkthrough. On a 360 px phone that is about 1,600
words before a member has done anything. Many members arrive stressed and short on time. Both
reviewers judged that a non-technical member probably does not get value in 10 minutes.

`smartParse` already reads a resume without Claude (`heur()`), so step 1 below works on GitHub Pages
and in the downloaded file, not only on claude.ai.

## Decision

1. **One panel on a first visit: "Start in 10 minutes", three numbered steps**, each one action with
   a time estimate. A step shows as done once its data exists.
   1. *Your story (about 3 min).* Upload a resume or LinkedIn PDF, or paste the text. The existing
      reader fills the profile and the member checks every field before it is kept.
   2. *Where you are headed (about 2 min).* Pick a target role from AI roles. (The app keeps one
      target today; several targets would be a later data change.)
   3. *Your first move (about 5 min).* Add one role to go after, with a follow-up date. Today then
      shows a plan.
2. **Save comes after value.** Once step 1 and one more step are done, offer the data file (ADR 0007, with ADR 0014's
   default). Skip stays.
3. **Everything else folds under "More ways to start"** (closed by default): the sample walkthrough,
   the guided interview, Where am I, and the full step-by-step walkthrough. The Fo and Wajo cards
   move to Pick your tools (also closes #52).
4. **Claude-only features are labelled.** A small "Works best in Claude" note on features that fall
   back to copy-and-paste on Pages, saying what happens instead.
5. **Returning members are unaffected.** With data present, the app still opens on Today.

## How we will know

No analytics (house rule). Instead:

- A browser test walks a new member through the three steps with a synthetic resume and fails if it
  takes more than 15 taps or if the first screen exceeds 300 words.
- After step 3, one line invites feedback through the in-app feedback box.

## Delivery

Three small PRs, each reviewed by the other agent and merged by Bob: (1) the panel and the fold,
(2) the Claude-only labels, (3) the test and copy polish. Delivered Dec 12, 2026 in PRs 76, 81
and 84: the first screen is about 185 words and the three steps take 8 taps in the smoke test. The guided interview can later offer the
same three steps as a "quick start".

## Open questions for the maintainer

- Should Where am I (the private check-in) be step 1 instead, for members who need support first?
  This draft keeps it one tap away under "More ways to start" and links it from step 3's done
  message.

## Consequences

- A newcomer sees about 250 words and one clear first action.
- Features are not removed; they move one tap down.
- Get started's tests that look for the sample walkthrough or the guided-interview card must open
  "More ways to start" first.
