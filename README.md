# Next Gig AI

**AI took my job, and now AI helps me find the next one.** A free, private-by-default job-hunt
companion for the AiGovOps community.

An AiGovOps Foundation incubation project. Apache-2.0 code, CC BY 4.0 docs. Status: **incubating,
v0.1.0 not yet released.** The [GitHub Pages site](https://aigovops-foundation.github.io/next-gig-ai/)
is a preview that follows `main`; see [Releases](GOVERNANCE.md#releases) for how a release is
signed off.

## What it does

Next Gig is one HTML file (about 2.8 MB, because it carries its PDF and Word readers with it). Open it and it walks you from "I just lost my job" to "I signed an offer":

| Tab | What you do there |
|---|---|
| Where am I | A private check-in on how you're doing, your values and what you want next, with free self-assessments and support lines |
| Start here | A step-by-step walkthrough: prepare, run the search, interview, get hired |
| Today | Your plan for the day, with an Autopilot that drafts the next few moves |
| Load my story | Turn a LinkedIn "Save to PDF" or your resume (PDF or DOCX) into a profile |
| Buddy search | Match your phone contacts with your LinkedIn connections to find warm intros |
| Coffee asks | Ask for 10 minutes of advice, track who you asked, met and thanked |
| Pod | Share progress with your job-hunt pod and celebrate the hire |

Claude is optional. Opened from its claude.ai link and signed in, the app keeps a private copy of
your data in your own Claude account and can use Claude to draft and polish. Opened as a plain
file or from GitHub Pages, it keeps everything in your browser's local storage and gives you
copy-and-paste prompts instead.

## How it works: self-organizing

The AiGovOps Foundation shares the app, the resources and the source code. That's all. **We don't
host pods, run sessions, match people, or manage anyone's job hunt.** Each person, pod or
community runs itself:

- **Use it yourself.** Open the app and go. No sign-up with us, no account, no approval.
- **Start a pod.** Invite a few people you trust and meet however you like. Your pod sets its own
  rhythm and rules, and keeps its own records.
- **Run it for your community.** A meetup, alumni group, union local or library can share the
  link, or fork the repo and host its own copy (it's one static file). You don't need our
  permission. Apache-2.0 lets you change and rebrand it, as long as you keep the license notices.
- **Make it better.** Fixes and ideas come back here as issues and pull requests, so every
  community benefits.

## Try it

| You want to... | Do this |
|---|---|
| See it before you use it | Open [the sample walkthrough](https://aigovops-foundation.github.io/next-gig-ai/#demo): eight steps with Jordan, a made-up job seeker. Nothing is saved ([how it works](docs/walkthrough/README.md)) |
| Use it in your browser | Open the [GitHub Pages copy](https://aigovops-foundation.github.io/next-gig-ai/) (data stays in this browser) |
| Host it for your group | Fork this repo and turn on GitHub Pages, or put `index.html` on any static host |
| Put it on your phone | Open the Pages copy, then Share > Add to Home Screen (iPhone) or menu > Install app (Android). It opens full screen and keeps data on the phone. It is a shortcut to the web page, so it needs a connection to open |
| Build iOS or Android apps | Optional: see [`mobile/`](mobile/README.md), a Capacitor wrapper of the same file. Build and publish your own copy |
| Run it offline | Download [`index.html`](index.html) and open it. This is the copy that works with no connection. No install, no build |
| Use it with Claude | Open the [app on claude.ai](https://claude.ai/artifact/CDGJ3qaNFpi51WZoGndX3w) and sign in with your Claude account (data is kept in your own Claude account) |
| Change it | Edit `index.html`, run `node scripts/check-app.mjs`, open a PR |

## Your data

Read [PRIVACY.md](PRIVACY.md) before you load anything personal. The short version: the project
runs no server and collects nothing. What you type stays in your browser, or in your own Claude
account if you sign in there. Features that read Gmail or Google Drive or hand a task to another
assistant only run when you click them inside Claude, and say what they send. Each person's data is
theirs alone: signed in, it sits in their own private storage that no one else can read, the
project owner included, and `tests/privacy.mjs` checks this on every pull request.

## Files

- `index.html` — the whole app (HTML, CSS and JavaScript in one file)
- `scripts/check-app.mjs` — CI check: page basics, inlined libraries match their pinned hashes,
  Subresource Integrity on any external script, no secrets, no claims the app can't keep
- `manifest.webmanifest`, `icons/` — lets phones install the page as an app
- `mobile/` — optional Capacitor wrapper for iOS and Android, built from `index.html` (not built or published by the Foundation)
- `floot-app/` — a template others can deploy for a hosted copy with sign-in, built with Floot and the source of the app's look. The Foundation does not run it; whoever deploys it holds that data
- `scripts/vendor-lock.json` — version, license and SHA-256 of each library and font inlined in the page
- `scripts/check-advisories.mjs` — asks OSV about known vulnerabilities in those library versions (CI, weekly)
- `tests/` — browser smoke and privacy tests with synthetic fixtures; `scripts/check-mobile.mjs` checks the `mobile/` copy step
- `THIRD_PARTY_LICENSES.md` — licenses of PDF.js, mammoth.js and the Lucide icon shapes
- `SUPPORT.md` — where to get help (it's self-serve)
- `PRIVACY.md`, `SECURITY.md` — what the app does with your data, and how to report a problem
- `docs/decisions/` — architecture decision records
- `.github/` — CI, Dependabot, code owners, issue and PR templates

## Hosting

GitHub Pages serves the `main` branch from the repo root (`.nojekyll` turns off Jekyll). There is
no build step: merging to `main` updates the site. That makes the site a preview of `main`, not a
release; releases are tagged and signed off as described in [GOVERNANCE.md](GOVERNANCE.md#releases).

## Getting help

See [SUPPORT.md](SUPPORT.md). In short: ask your pod or community first, and open an issue here for
bugs and ideas. There is no help desk and no one at the Foundation is monitoring your job hunt.

## Contributing

Small PRs get merged. Start with [CONTRIBUTING.md](CONTRIBUTING.md) and be kind
([CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)). Decisions are made as described in
[GOVERNANCE.md](GOVERNANCE.md).

## License

Code: Apache-2.0 ([LICENSE](LICENSE)). Docs: CC BY 4.0 ([LICENSE-DOCS](LICENSE-DOCS)). See
[NOTICE](NOTICE) for third-party components and trademarks.

Next Gig is a companion, not a placement service. It does not promise a job, and naming a job
board or tool is not an endorsement.
