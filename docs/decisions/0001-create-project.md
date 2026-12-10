# ADR 0001: Create Next Gig AI as a Foundation incubation project

- Status: Accepted (Bob Rapp, Project Steward, 2026-12-10)
- Date: 2026-12-10
- Deciders: Bob Rapp (maintainer, Project Steward); Ken Johnston (maintainer)

## Context

Many members of the AiGovOps community lost or changed jobs because of AI. For the January 2027
community session the Foundation built a free, single-file web app that walks a member through
preparing, searching, interviewing and getting hired, with Claude as an optional helper.
Publishing it in the open lets members run, inspect and improve it, and lets other communities
reuse it.

## Decision

- Publish the app as `aigovops-foundation/next-gig-ai`, Apache-2.0 code and CC BY 4.0 docs.
- Keep it a static, single-file app with no build step and no project-run server. A member's data
  lives in their browser, or in their own Claude account when they open it from claude.ai.
- Load third-party libraries only with Subresource Integrity, and check that in CI.
- Gate the first public release on closing every P0 finding from the December 2026 red-team review.

## Consequences

- No accounts, analytics or tracking are added without a new ADR.
- Features that call a connector (Gmail, Google Drive, Wajo) only work inside Claude and must say
  plainly what leaves the device.
- Review Circle seats for this project are confirmed here before the first release. Confirmed
  2026-12-10 (issue #11): Bob Rapp (Project Steward, chair) and Ken Johnston.
