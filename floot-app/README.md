# Next Gig: hosted edition template (Floot)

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
