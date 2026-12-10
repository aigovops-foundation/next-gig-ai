# ADR 0004: Guided tool sign-up, own email, no automatic accounts

- Status: Proposed
- Date: 2026-12-10
- Deciders: Bob Rapp (maintainer)

## Context

The Tools tab lists about 20 third-party job-search tools. Members asked for help signing up, and
an early idea was to create accounts automatically under one shared email. Creating accounts for
someone else, or under one address for everyone, would break each tool's terms. It would also mix
members' data in third-party systems and contradict ADR 0002 (the Foundation holds nothing).

## Decision

- Each member signs up for each tool themselves, with their own email. The app never fills in an
  email that is not the member's own profile email.
- For each tool, the app lists the questions that tool usually asks at sign-up and pre-fills each
  answer from the member's own data. That covers Me, Skills, the library file names, and a new
  "Sign-up answers" kit: phone, work authorization, sponsorship, workplace, job types, relocation,
  salary floor, start date, links, contract rate and hours. The member copies and pastes each answer.
- Nothing is sent to any tool by the app. There is no autofill into third-party pages and no
  automation.
- The kit is stored like the rest of the member's state: in their browser, or in their own private
  login when signed in. It is included in their own backups.
- Voluntary demographic (EEO) questions are never collected or stored. The guide reminds people
  that "decline to answer" is always allowed.
- The question lists are checked against each tool's public help pages where they exist. Forms
  change, so the guide says the real form may differ.

## Consequences

- One more small block of personal data (phone, work authorization, salary floor) lives in member
  state. Delete all my data removes it with everything else.
- The question lists need occasional upkeep as tools change their forms.
