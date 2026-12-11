# ADR 0011: An end-to-end plan for Fo, with a pause after every stage

- Status: Proposed
- Date: 2026-12-11
- Deciders: Bob Rapp (maintainer)

## Context

Bob asked (Dec 11) for Wajo's assistant, Fo, to act as the fully automated agent across the whole
member experience, pausing so the member can check the next step. Next Gig already offers a
ready-made Fo prompt (sign-ups and profile drafts) and "Copy a sign-up request for Fo". Members
still had to work out the order themselves and retype what Fo found into Pipeline.

Earlier decisions still apply: Next Gig runs nothing on a server, never holds a member's
credentials, never uses one member's Wajo for another, and keeps automation bounded (ADR 0010: no
standing schedules).

## Decision

- Get started gets **Run your whole search with Fo, with a pause after each step**. One button
  copies a plan for the member's *own* Fo chat. It has 7 stages: your story, sign-ups, find roles,
  apply, track replies, follow-ups, interviews.
- The plan tells Fo to stop after **every** stage until the member replies "go". It also tells Fo
  to ask first before passwords, terms, phone or verification codes, payment, any submit, and any
  message it would send.
- It is bounded. Fo creates no account outside the member's chosen services, sets up nothing
  recurring or scheduled, and stops after the last stage or when the member says "stop".
- What it carries: target roles, location, the open roles the member tracks (company, role, stage),
  the chosen services and saved sign-up answers. These go to the clipboard only. The panel says that
  Wajo holds whatever the member pastes, under Wajo's terms.
- **The way back in.** After stages 3 to 7, Fo ends its message with one line:
  `NEXTGIG-UPDATE v1 {"jobs":[{"company","role","stage","note"}]}`. Pipeline has **Paste an update
  from Fo**. The app reads the line on the device and checks the values (known stages only, short
  text, at most 25 jobs). It then shows each change in the same review list as email updates
  (ADR 0009). Nothing is saved until the member applies it. A role the member moved since then is
  left alone. New roles are marked with source "Fo".

## Consequences

- One plan covers the whole journey, and the member stays the checkpoint between stages.
- Next Gig still never talks to Wajo itself and never runs on a timer. The member carries the plan
  out and the update back in.
- Fo's notes are saved in the job's notes once applied. Like any note, they can later be included
  when the member uses Claude interview practice. The update format asks Fo to leave out personal
  details.
- Fo's own behaviour is Wajo's. The plan is a request, not a guarantee, so the panel and
  PRIVACY.md describe what is asked of Fo, not what Fo will do.
