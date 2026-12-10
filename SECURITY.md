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
- Every third-party script is pinned to an exact version and loaded with Subresource Integrity.
  CI fails if one is not.

## What it does not protect

- A device someone else can use. Local storage is readable by anyone at the keyboard.
- What a linked site, Claude, Gmail, Google Drive or Wajo does with data you choose to send there.
- The accuracy of AI-drafted text. Read every draft before you send it.

## Security review history

<!-- SECURITY_REVIEW_PLACEHOLDER -->

## Supported

The `main` branch is the supported version.
