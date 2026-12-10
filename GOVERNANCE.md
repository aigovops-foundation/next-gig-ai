# How decisions are made

This project follows the AiGovOps Foundation's community governance, written down in plain language
in the Foundation's project repositories (see
[aigovops-beacon/GOVERNANCE.md](https://github.com/aigovops-foundation/aigovops-beacon/blob/main/GOVERNANCE.md)).
The short version for this repo:

- **The people who pay for the project do not decide what the project is.** Technical governance
  (maintainers, the Project Steward and the Review Circle) is separate from business governance
  (the Foundation's board, off-repo).
- **The repo is the source of truth.** Decisions that matter land as PRs or ADRs in
  [`docs/decisions/`](docs/decisions/).
- **Pre-release review.** No release ships until the Project Steward and the Review Circle have
  looked at it, and every P0 finding from a security review is closed.
- **The member owns their data.** Changes that send a member's data somewhere new, or keep it
  longer, need an ADR and maintainer review.
- **Self-organizing by design.** The Foundation maintains the code, docs and resources in this
  repository and nothing else. It does not host pods, run job-hunt sessions, match members, hold
  member data, or moderate the groups that use the app. Each person, pod and community governs
  itself. See ADR 0002.
- **No guarantees of jobs, outcomes or certification.** The app is a companion, not a placement
  service. Referral links are disclosed where they appear.
- **Conflicts of interest are disclosed** by anyone reviewing releases, including any referral or
  affiliate relationship with a linked tool.

## Releases

**What a release is.** A release is a version tag (`vX.Y.Z`) with a GitHub release and a matching
`CHANGELOG.md` section. Merging to `main` is not a release.

**The GitHub Pages site is a preview.** Pages serves whatever is on `main`, so it changes with
every merge. Until a release is published it is labelled a preview, in the README and in the
app's footer.

**Who signs off.** The Project Steward and the Review Circle, as listed in
[MAINTAINERS.md](MAINTAINERS.md): Bob Rapp (Project Steward) and Ken Johnston.

**Release checklist.** A release ships only when all of these hold, and each is recorded in the
release issue or PR:

1. CI is green on the commit being tagged.
2. Every P0 finding from a security review is closed, and every open finding has an owner.
3. Each Review Circle member has written their sign-off on the release issue or PR, with any
   conflict of interest disclosed (see [MAINTAINERS.md](MAINTAINERS.md)).
4. ADRs the release depends on are Accepted, not Proposed.
5. `CHANGELOG.md` has the version's section, and the preview label in the README and the app
   footer is updated.

## Project status

**Incubating.** Version 0.1.0 is the first public cut, first shared at the AiGovOps January 2027
community session. ADR 0001 records the decision to create the project (Accepted Dec 10). v0.1.0 has not been
released yet: the GitHub Pages site is a preview of `main`.
