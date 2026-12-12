# Next Gig: hosted edition template (Floot)

> **Frozen on 2026-12-10 (commit 1a3b404).** This template is not built or tested in CI and is not
> kept in step with the app. Anyone deploying it gets the Dec 10 feature set, not today's app.
> It cannot be type-checked here: Floot's seeded UI kit, auth and database helpers are not in this
> repository (see below). To revive it, port the gaps listed under "Missing since the freeze" and
> add a build to CI first (#56).

## Missing since the freeze

Features the single-file app (`index.html`, built from `src/`) has that this template lacks:

- Guided sign-up per tool and its saved answers ([ADR 0005](../docs/decisions/0005-guided-tool-signup.md))
- Sample walkthrough in a sandbox, and per-login data isolation ([ADR 0006](../docs/decisions/0006-sample-walkthrough-and-data-isolation.md))
- The locked data file (`.nextgig`) and phone data-loss safeguards ([ADR 0007](../docs/decisions/0007-my-data-file.md), [ADR 0014](../docs/decisions/0014-phone-data-loss-safeguards.md))
- Pick your tools ([ADR 0008](../docs/decisions/0008-pick-your-tools.md)) and the autofill bookmarklet
- Pipeline from email ([ADR 0009](../docs/decisions/0009-pipeline-from-email.md))
- Send feedback ([ADR 0010](../docs/decisions/0010-feedback-driven-changes.md))
- The end-to-end plan for Fo ([ADR 0011](../docs/decisions/0011-fo-end-to-end-plan.md))
- Safe text rendering ([ADR 0012](../docs/decisions/0012-safe-text-rendering.md)), the guided interview and the upload safety check ([ADR 0013](../docs/decisions/0013-guided-interview-and-file-safety.md))
- The 10-minute first run ([ADR 0015](../docs/decisions/0015-ten-minute-first-run.md))
- Save-failure warnings, flush on hide, and the accessibility fixes from the Dec 2026 review

This folder is **not** the Next Gig app the AIGovOps Foundation shares. That one is the
single file `index.html` at the repo root, served from GitHub Pages, with data kept on each
person's device. See [ADR 0002](../docs/decisions/0002-self-organizing.md): the Foundation
hosts nothing.

This folder is a **template for a group that wants to run its own hosted copy**, with sign-in
and data that follows a member between phone and laptop. It was built with
[Floot](https://floot.com) (React 19 + TypeScript, serverless endpoints, Postgres) and is the
design source for the Pages app's current look. Whoever deploys a copy runs it, pays for it,
holds its members' data and answers for it. See [ADR 0003](../docs/decisions/0003-floot-design-and-mobile.md).

## What is in it

| Path | What it does |
| --- | --- |
| `pages/` | 17 screens: landing, sign-in, Get started, Today, Pipeline, Prep, Me, Load my story, More, 90-day plan, AI roles, Tools, Skills, Network, Pod, Coffee asks, Your data |
| `components/Ng*` | App shell (top band, desktop tabs, phone tab bar), shared UI, edit dialog |
| `helpers/ngContent.tsx` | Public content ported from the single-file app (roles, tools, plan, journey, scam checks) |
| `helpers/ngModel.tsx` | The per-member state document, its sanitizer (`fixState`), sample data and text builders |
| `helpers/ngServer.tsx` | Server-only helpers: load and save state, library, AI calls with a daily cap |
| `endpoints/ng/` | `state`, `library`, `extract_text`, `ai`, `delete_data`, all behind `_middleware.ts` (sign-in required) |
| `db/001_next_gig.sql` | The three tables the app adds on top of Floot's auth tables |
| `base.css`, `static/` | Design tokens (light and dark), web app manifest, design notes |

Floot's seeded parts are not copied here: its UI kit (`components/Button`, `Dialog`, `Select`
and so on), its auth resource (`helpers/useAuth`, `getServerUserSession`, `endpoints/auth/*`)
and its `helpers/db` and `helpers/schema`. A new Floot project provides them.

## Security properties (keep them if you change it)

- The user id always comes from the session cookie in `endpoints/ng/_middleware.ts`, never from the request.
- Every state save is re-sanitized on the server (`ngModel.fixState`): bounded strings, enum checks, https-only links.
- Library queries are always scoped by `user_id`.
- AI prompts wrap uploaded or pasted text in a random per-call marker and say it is data, not
  instructions. Every AI output field is re-validated before it is stored or shown.
- React renders text only. There is no `dangerouslySetInnerHTML`.
- Uploaded files are read for text and never stored. CSV export guards against formula injection.
- **Delete all my data** removes every row for the member in one transaction, and
  **Delete my account** also removes their sign-in.
- AI use is capped at 60 calls per member per day.

These were checked on a scratch copy on Dec 10, 2026: two test members could not see or change
each other's data, signed-out calls got 401, injected instructions in a resume were ignored,
`javascript:` links were dropped, and delete left no rows.

## Run your own copy

1. Create a Floot project and provision its **auth** resource (email and password sign-in).
2. Add the dependencies `unpdf@3.0.0` and `mammoth@1.13.1`.
3. Run `db/001_next_gig.sql` against the project's database, then pull the schema so
   `helpers/schema.tsx` gains `userState`, `libraryDocs` and `aiUsage`.
4. Copy these files into the project at the same paths. In `components/_globalContextProviders.tsx`,
   keep the `AuthProvider` wrap.
5. Replace the icon paths in `static/manifest.json` and `components/NgShell.tsx` with your own uploads.
6. Update the privacy text in `pages/data.tsx` and the footer in `components/NgShell.tsx` so they
   name who runs your copy and which AI service it uses.
7. Publish from Floot. Floot can also wrap it as iOS and Android apps, using your own store accounts.

AI calls go through Floot's built-in AI service and use the deploying account's credits.
