# ADR 0009: Update the pipeline from email, only with the member's OK

- Status: Proposed
- Date: 2026-12-11
- Deciders: Bob Rapp (maintainer)

## Context

Members asked to stop typing pipeline updates. Application, interview, offer and rejection emails
already say what happened. The app can already reach a member's Gmail through their own Gmail
connector, when it is opened from its claude.ai link (the `mcp` capability, used today to find a
resume).

## Decision

- Pipeline gets an **Update my pipeline from email** panel. The member must tick an OK box each time
  before **Check my email** runs. Without the tick, nothing is read.
- One bounded search per press: `search_threads`, threads from the last 30 days, at most 40,
  minimal view. Only matching subjects and phrases are considered: application, interview, offer,
  next steps, "thank you for applying", "not moving forward". Sent mail and chats are excluded.
- Each email is classified **on the device** by simple rules into Applied, Screen, Interview, Offer
  or Closed. The sender's name or company domain is matched to the member's roles. Job-board and
  mail-provider domains are ignored, so they never become a company.
- Suggestions:
  - a forward stage change, or Closed, for a matching role. When the member tracks several roles at
    one employer, the role the email names is used; if it names none, the email is left for the
    member to handle and the panel says so;
  - a new role for an unmatched application, screen, interview or offer email, one card per new
    employer at the furthest stage found.
- The member ticks what is right, then applies. Unticked items stay unticked when the page redraws.
  A role the member moved since the search is left alone. Applying writes the stage and a one-line
  note with the email's date only. The subject is never copied into a role or note, so it can't reach
  Claude later through interview practice. Deleting data or closing the data file also drops the
  search results from the page.
- Subjects, senders and previews are held in memory only while the panel is open. They are never
  saved, never sent to Claude, and never sent to Wajo. The panel is hidden in the sample walkthrough,
  and its actions are blocked there.
- There is no background polling and no schedule. The search runs only when the member presses the
  button.

## Consequences

- Rules miss some emails and can misread others. That is why every change is a suggestion the member
  reviews.
- It works only where the Gmail connector is available. Elsewhere the panel says so.
- `tests/datafile.mjs` covers the OK gate, the bounded query, the suggestions, applying them, and
  that no previews are saved.
