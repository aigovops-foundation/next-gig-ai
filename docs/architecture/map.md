# Architecture map

Source snapshot: `201ef41`. Line ranges refer to source, not the generated HTML. Next Gig is a static, DOM-rendered app: no Foundation-run app backend, framework runtime, or app package install. Browser storage is the default before host detection. The Claude artifact can supply optional account storage, AI, speech, downloads and connectors. The optional [Capacitor wrapper](../../mobile/README.md) packages the same web artifact; the [Floot template](../../floot-app/README.md) is a separate hosted implementation with its own pages, helpers, components, endpoints and database, not a dependency of the static build (ADR 0003, [#56](https://github.com/aigovops-foundation/next-gig-ai/issues/56)).

## Source inventory

| Source | Responsibility |
| --- | --- |
| [`src/index.html`](../../src/index.html) | HTML shell: theme and style slots, manifest/icons, desktop and phone navigation mounts, focusable main, feedback/footer, shared dialog and live toast, app then vendor script slots. |
| [`src/app/theme-init.js`](../../src/app/theme-init.js) | Early guarded read of `ng-theme`, applying a saved light/dark override before paint. |
| [`src/app/app.js`](../../src/app/app.js) | Main runtime in one block scope. Text-includes career guidance, scanner and guide; owns mutable state, browser events, UI, persistence and host capabilities. See below. |
| [`src/app/filescan.js`](../../src/app/filescan.js) | Scan policy and size budgets (8–12); byte signature and bounded inflation helpers (13–35); PDF inspection (37–56), ZIP directory/entry and DOCX inspection (58–97), text-byte checks (99–105); `scanBytes` verdicts/fingerprint (107–137); `scanCleanText` strips hidden controls and optionally drops instruction-like lines (141–149). No storage or UI. |
| [`src/app/guide.js`](../../src/app/guide.js) | `SCANS`, scan reports and `safeFile/safeBytes` scan/read/clean adapters (1–17), shared by routes outside the guide. Guide helpers and `GSTEPS` (19–87) define the interview; `GD` session operations (88–118) manage progress, answer normalization, typed/spoken control, uploads and step writes. `V.guide` and delegated events (119–154) render and route those interactions. |
| [`src/app/vendor-inline.js`](../../src/app/vendor-inline.js) | Build marker for the base64 JavaScript reader table `window.NG_LIBS`. Load/execute readers only when needed. |
| [`src/content/career-guidance.js`](../../src/content/career-guidance.js) | Static 90-day `PLAN`, job `ROLES`, `STATS`, `RISK`, `PATHS`, `TOOLS`, sign-up status `SU`, and step-by-step `JOURNEY` content. Guided question-to-field mappings live in the runtime, not here. |
| [`src/styles/app.css`](../../src/styles/app.css) | Theme tokens (device preference and explicit overrides), page/layout primitives, pipeline/cards/tables, dialogs/focus/status, reduced motion, responsive layout and mobile tabs/sheet (128–130), scan/guide styles (131–134). |
| [`src/styles/fonts.css`](../../src/styles/fonts.css) | Four base64-substituted `@font-face` rules: variable Red Hat Display/Text, Latin and Latin Extended. |
| `src/vendor/pdf.min.mjs` | PDF.js main reader; page text content, not a PDF viewer. |
| `src/vendor/pdf.worker.min.mjs` | Matching PDF.js worker bundle. The app loads it as a module and checks its global before extraction. |
| `src/vendor/mammoth.browser.min.js` | Mammoth browser bundle, used for `extractRawText` from DOCX, not HTML rendering. |
| `src/vendor/red-hat-display-latin.woff2`, `src/vendor/red-hat-display-latin-ext.woff2` | Display font subsets for headings. |
| `src/vendor/red-hat-text-latin.woff2`, `src/vendor/red-hat-text-latin-ext.woff2` | Text font subsets for body UI. |
| [`src/vendor/.gitattributes`](../../src/vendor/.gitattributes) | Marks vendored bytes `-text`; no checkout newline conversion. |

## Main runtime by source line

| [`src/app/app.js`](../../src/app/app.js) | Read this for |
| --- | --- |
| [1–51](../../src/app/app.js#L1-L51) | Product/link/date constants, navigation lists, date and ID helpers, HTML/URL safety helpers, static content marker, and sample state factory. |
| [52–79](../../src/app/app.js#L52-L79) | `blank`, `fix`, `cleanList`, `cleanLib`; synchronous browser load, debounced/serialized `cloudWrite`, normal and library saves/deletes, cached `cap` and toast/activity helpers. |
| [80–119](../../src/app/app.js#L80-L119) | Tour/blocked actions, real-versus-sample state swaps, `demoRoute`, clipboard with fallback, due tags. |
| [120–204](../../src/app/app.js#L120-L204) | View registry; Today dashboard; 90-day plan/role catalog/pipeline; outreach templates and contact/skill UI; `gen/renderGen` profile drafts; pod check-ins, wins and share text. |
| [205–271](../../src/app/app.js#L205-L271) | Sign-up question/catalog maps, shared kit and tool overrides, Fo cards/requests/playbook, `AFJS/afPayload` bookmarklet, Pick your tools/Tools UI and feedback dialog. |
| [272–332](../../src/app/app.js#L272-L332) | Journey; `srcs/ivPrompt` source selection, Prep UI, document library/answer bank, `runTailor/runIV/fbIV`. |
| [333–369](../../src/app/app.js#L333-L369) | Scanner marker, lazy reader `loadScript`, `pdfText/docxText/bytesText`, text/MIME extraction, `heur/smartParse`, staged resume review and strength. |
| [370–396](../../src/app/app.js#L370-L396) | MCP wrapper and response helpers; Gmail pipeline query, company/stage matching, `MAIL` suggestions and `foImport`; Gmail/Drive resume search and result read. |
| [397–417](../../src/app/app.js#L397-L417) | Claude/browser speech and mic, profile/Prep voice dialog and save callbacks. |
| [418–466](../../src/app/app.js#L418-L466) | Buddy keys and expiry, `budSave`, name/hash match, vCard/CSV parsing, Buddy search and Load my story UI. |
| [467–497](../../src/app/app.js#L467-L497) | `autoRules/runAuto` and editable drafts; explicit `toWajo` action, fallback to clipboard. |
| [498–537](../../src/app/app.js#L498-L537) | Hired story text and canvas PNG, pod invite, coffee-ask templates and mentor tracker. |
| [538–581](../../src/app/app.js#L538-L581) | Reflection resources/UI, Get started (composes onboarding sections), Your data, sample/storage entry points. |
| [582–608](../../src/app/app.js#L582-L608) | Shared dialog/focus restoration and CRUD helpers; plain backup JSON, CSV, download and validated restore. |
| [609–683](../../src/app/app.js#L609-L683) | Encrypted data-file envelope/KDF, open/create/save, keep/forget, warning lifecycle and browser persistence request. |
| [684–815](../../src/app/app.js#L684-L815) | Theme, view router/nav, main delegated click switch (including sharing, imports, update apply and deletion). Guide is text-included at line 815. |
| [816–859](../../src/app/app.js#L816-L859) | Delegated change/input, file routing, initial render and asynchronous Claude account bootstrap. |

### View routes and dispatch

The exact hash without the leading `#` is looked up as an **own** property of `V`; unknown/empty falls back to Today when jobs exist and Get started otherwise. Both `#load` and `#journey` alias `#start`; their functions still render inline. `#demo` starts the in-memory walkthrough and rewrites the hash. `hashchange` rebuilds navigation and main, focuses main and scrolls to top. Desktop primary tabs: Get started, Today, Pipeline, Prep and Me; phone: the same minus Get started, which is in the More sheet. Both expose secondary routes via `NAVMORE`. Setup is contextual, not a primary/More tab.

| Hash / view | Output |
| --- | --- |
| `#start` / `V.start` | Onboarding, Fo cards, data file, sample, `V.load` (resume/voice/find) and `V.journey` (step checklist). |
| `#today` / `V.today` | Stage and weekly activity summaries, follow-ups and Autopilot. |
| `#pipeline` / `V.pipeline` | Stage columns, roles, follow-ups, Gmail/Fo suggestions. |
| `#interview` / `V.interview` | Prep questions, answer bank, document library, source switches and Tailor. |
| `#profile` / `V.profile` | Profile and locally generated headline/about/blurb. |
| `#guide` / `V.guide` | Scripted typed/voice journey and uploads. |
| `#reflect` / `V.reflect` | Check-ins, values, interests, next step. |
| `#plan` / `V.plan`; `#roles` / `V.roles` | 90-day checklist and career/role catalog. |
| `#network` / `V.network`; `#buddies` / `V.buddies`; `#coffee` / `V.coffee` | Contacts/outreach, contact-list overlaps, mentors/coffee asks. |
| `#skills` / `V.skills`; `#pod` / `V.pod` | Skills/certifications, pod members/check-ins, wins and hired story. |
| `#tools` / `V.tools`; `#setup` / `V.setup` | Tool catalog and sign-up guides; service selection, shared answers and overrides. |
| `#data` / `V.data` | Store status, file controls, backup/restore, community and deletion. |

The document click handler uses `closest('[data-a]')`, a demo denylist and `switch(a)`; dataset values select IDs, tool names, indexes and options. The guide adds its own `g*` delegated handler and resume review hook; the voice dialog has its own `data-v` handler. Delegated `input/change` writes field state or dispatches file selection, and forms use submit handlers. `commit()` means save then rerender; some live edits save and update a preview without rebuilding main. `render` prepends demo/file banners and runs view-specific post-render work. See [router and handlers](../../src/app/app.js#L695-L844).

## State and stores

`S` is the current member document, not the full encrypted file. [`blank()` and `fix()`](../../src/app/app.js#L52-L60) supply defaults and normalize selected nested fields and lists; this is not a closed-schema validator.

| Fields | Shape/purpose |
| --- | --- |
| `v, sample` | State format marker and legacy sample flag. |
| `profile, kit` | Identity/contact and career text, community link; reusable sign-up fields such as authorization, availability and compensation. |
| `reflect` | Check-in list, selected values/interests and personal reflection text. |
| `jobs, contacts, skills, mentors` | ID-bearing pipeline, outreach, learning and coffee records. Stage order: Saved → Applied → Screen → Interview → Offer → Closed. |
| `goals, log, plan, journey` | Weekly targets/activity (log trimmed to 400 on save), 90-day and journey checkbox maps. |
| `pod, wins, quiet` | Pod settings/members/check-ins, win records and optional quiet-sharing flag. |
| `signups, tooluse` | Status per tool; per-service `{use,how,ov}`: use yes/no/unset, saved/paste mode and overrides (not the member email). |
| `ivsrc, iv, bank` | Prep source switches, current interview records and kept answers. |
| `coffee, story, auto, parsed, guide` | Default coffee draft inputs, hired-story options, Autopilot plan, legacy parse slot (`PARSE` is the active review), guide checkpoint `at`. |

`LIB` is a separate list of `{id,name,text,ok,d}`. `BUD` is `{ph,li,at}`, with reduced contact records. `PARSE`, `FOUND`, `MAIL`, `TAIL`, voice objects, scan reports and `GD` transcript/current question are runtime data, not separate persisted stores. The demo parks real state as `REAL/REAL_LIB/REAL_BUD`, substitutes sample objects, suppresses persisted writes and denies member IO actions on those routes.

| Store | Key / lifecycle |
| --- | --- |
| Browser state and library | `localStorage` keys `aigovops-nextgig-v1`, `aigovops-nextgig-lib-v1`. |
| Buddies | Browser only: `aigovops-nextgig-buddies-v1`, or that key plus `-u` and the hash of Claude user ID. Expired after 30 days on load. |
| Preferences and transient marker | `aigovops-nextgig-nofile` skips first-file offer; `ng-theme` is separate from member delete keys; `sessionStorage['ng-closed']` requests a toast after file close/reload. |
| Claude storage | `data/users/<id>/state` holds `{json,at}`; sibling `lib_<id>` documents hold `{json}`. No browser state merge on bootstrap; explicit copy-local action merges selected lists and may copy profile. Host `user.me()` can fill missing name/email. Library writes are per record, state writes debounced 500 ms. |
| Active `.nextgig` session | `FILE` lives in memory with key, salt, name, dirty state, keep choice and source. It is an overlay, not a third value of `mode` (`local\|cloud`). Without keep, mutations mark dirty and do not persist state/library/buddies. With keep, normal stores also receive writes. New-file onboarding defaults to keep, opening defaults to no keep. |

### Locked file wire format

[`vfSeal/vfOpen`](../../src/app/app.js#L631-L647): outer JSON `{nextgig,v,kdf,iter,salt,iv,ct}`, tag `next-gig-data-file`, version 1, KDF string `PBKDF2-SHA256/AES-256-GCM`. The salt (16 bytes), fresh IV per seal (12 bytes) and ciphertext with GCM tag are base64. Web Crypto derives a non-extractable AES-256 key from the NFKC-normalized passphrase (at least 10 characters at creation); PBKDF2-SHA256 writes 600,000 rounds. Additional authenticated data is the tag, version, KDF, iteration count, base64 salt and IV joined by pipes. The encrypted JSON is `{app:"next-gig",v:1,saved,state,lib,bud}`. Open limits input to 80 MB at the picker, validates the tag/version/KDF/range (100,000–5,000,000) and byte lengths, authenticates/decrypts, checks payload shape, normalizes the three stores and test-renders views with rollback on error. Ordinary JSON backup is **unencrypted state only**. See [data flows](data-flows.md#backups-locked-files-and-deletion) and [risk 5](risks.md#5-locked-file-and-backup-validation).

## Build, checks and CI

1. [`build.mjs`](../../scripts/build.mjs) (dependency-free Node): read UTF-8 text with LF normalization; require exactly one of each single-use marker; verify raw vendor SHA-256 against [`vendor-lock.json`](../../scripts/vendor-lock.json). Base64-embed PDF.js **6.5.438** (main and worker), Mammoth **1.13.1** and the four Red Hat font subsets (Display Google Fonts v21, Text v19). Insert content/modules into the app block, then theme/fonts/CSS/app/vendor into the shell. `--check` compares output bytes without writing. The manifest and icons remain separate for Pages/wrapper.
2. [`check-app.mjs`](../../scripts/check-app.mjs): document basics, external SRI/pins, inlined vendor/font hashes, network resource hygiene, copy/referral honesty, secret/eval checks, safer route lookup and repository policy files/links. It is static checking, not a browser policy.
3. [`check-advisories.mjs`](../../scripts/check-advisories.mjs): deduplicate pinned npm name/version pairs, query OSV in a batch, fail on advisory or service error; fonts excluded.
4. [`check-mobile.mjs`](../../scripts/check-mobile.mjs): runs `mobile/copy-web.mjs`, checks Capacitor `webDir`, byte equality for HTML/manifest/icons and referenced icon presence; does not compile native apps.

[CI](../../.github/workflows/ci.yml) runs on PRs, main pushes, manual dispatch and an existing weekly schedule (Monday 06:17 UTC); Ubuntu with Node 22, SHA-pinned actions, read-only contents and cancellation by ref.

| Job | Checks |
| --- | --- |
| `check` | `build.mjs --check`, `check-app.mjs`, standalone Node file scanner tests. |
| `advisories` | OSV only. |
| `smoke` | Test-only `npm ci --ignore-scripts`, Playwright Chromium and WebKit; Chromium smoke, iPhone WebKit smoke, then accessibility/privacy/datafile/safe-text/guide. |
| `mobile` | Wrapper file-copy check above. No Floot, native app, or Pages deployment job here. |

| Test source | What is exercised |
| --- | --- |
| [`tests/smoke.mjs`](../../tests/smoke.mjs) | Fresh start, no automatic third-party fetch, fallback/legacy routes, nav views, stored reflection and job reload, audited sign-up, persistence request, PDF/DOCX import and delete. Only this suite runs in both Chromium and iPhone 13 WebKit. |
| [`tests/accessibility.mjs`](../../tests/accessibility.mjs) | axe at 390 px across navigation views; fails on critical findings, reports other impacts. |
| [`tests/privacy.mjs`](../../tests/privacy.mjs) | Signed-out persistence/no send, per-user fake Claude DB paths and buddy separation, demo isolation in both storage modes. |
| [`tests/datafile.mjs`](../../tests/datafile.mjs) | Encryption/tamper/hostile-content handling, file-only and keep-copy modes, replacement prompts, onboarding/tool preferences, autofill, Gmail suggestion review, feedback and Fo copy/import. Claude DB and connectors here are stand-ins. |
| [`tests/safe-text.mjs`](../../tests/safe-text.mjs) | Seed hostile stored strings and check navigation output stays text/non-executing. Not an exhaustive test of transient state or every dialog. |
| [`tests/guide.mjs`](../../tests/guide.mjs) | Typed walkthrough, clean and blocked uploads, field/role writes, guide stop/refusal, delete and demo isolation. Not real audio. |
| [`tests/filescan.mjs`](../../tests/filescan.mjs) | Dependency-free synthetic PDF, ZIP/DOCX and text fixtures for allow/block/warn and cleaning rules. |
| [`tests/browser-app.mjs`](../../tests/browser-app.mjs) | Loopback app server and navigation helpers; not a suite. |
| `tests/package.json`, `tests/package-lock.json`; `tests/fixtures/` | Test-only Playwright and axe; synthetic `sample.pdf`, `sample.docx`, `signup-form.html`. |

Use the [contributor commands](../../CONTRIBUTING.md) for running the suites. Neither live provider behavior nor device permission UX is asserted by a fake-capability test.

## Adjacent repository surfaces

- `mobile/copy-web.mjs` refreshes the wrapper's ignored `www/`; Capacitor points at that directory. Wrapper changes are not necessary for ordinary source edits; the web artifact is the common input.
- In `floot-app/`, React route files and their layout/style siblings live under `pages/`; `components/NgShell` and `NgEditDialog` supply shared layout/dialogs. `helpers/useNextGig.tsx` is the client state bridge, `ngModel.tsx` and `ngContent.tsx` are the hosted model/content, with `ngServer.tsx` and `endpoints/ng/` behind session middleware. `db/001_next_gig.sql` sets up the template's tables. See the [hosted template notes](../../floot-app/README.md) for the Floot auth/UI/database pieces it depends on. It is outside the member data flows of the shipped static app below.
- `docs/decisions/` records deployment/single-file intent (0001–0004), onboarding/isolation/storage/pipeline (0005–0009), and feedback/Fo, safe text, guided interview and phone safeguards (0010–0014). These are design records; dates and issue snapshots can differ from current behavior. `docs/signup-questions.json` is an audit/reference, not an input to `build.mjs`.
