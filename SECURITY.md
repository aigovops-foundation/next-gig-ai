# Security

## Reporting a vulnerability

Email **security@aigovops-foundation.com**, or open a private security advisory on GitHub.
Please do not file public issues for unpatched vulnerabilities.

- Acknowledgement: within 2 business days.
- Triage and severity assessment: within 5 business days.
- Fix or mitigation: depending on severity, within 14 to 60 days.

We credit reporters in the release notes unless you ask us not to.

## What this project protects

- A member's job-hunt data stays with the member: in their browser, or in their own Claude account.
  The project runs no server.
- Imported files (backups, resumes, LinkedIn exports, contact lists) are treated as untrusted input
  and rendered as text, never as HTML.
- No third-party script is loaded from a CDN. PDF.js and mammoth.js are inlined, and their bytes are
  pinned by SHA-256 in `scripts/vendor-lock.json`. Any external script added later needs Subresource
  Integrity. CI fails if either rule breaks.

## What it does not protect

- A device someone else can use. Local storage is readable by anyone at the keyboard.
- What a linked site, Claude, Gmail, Google Drive or Wajo does with data you choose to send there.
- The accuracy of AI-drafted text. Read every draft before you send it.

## Security review history

**December 2026 red-team review (of v4).** Four P0 findings, all fixed in v5 before this repo was
published:

| Finding | Fix |
|---|---|
| Stored XSS through ids in a restored backup | Backups are validated and every id and field is coerced and escaped on restore. Tested with a hostile backup |
| cdnjs scripts loaded without Subresource Integrity | Libraries are inlined and hash-pinned; no CDN scripts remain |
| UI said "Nothing is sent anywhere" while Claude features send text | Replaced with "Saved in this browser only" and a notice whenever Claude processes text |
| "Delete all my data" left the story library and cloud copy behind | Delete now removes library docs, the cloud state doc and every Next Gig key in local storage |

The review also asked for a clear disclosure on the Wajo referral link; v5 adds it.

## Supported

The `main` branch is the supported version.
