# ADR 0007: My data file, one passphrase-locked file as the member's own copy

- Status: Proposed
- Date: 2026-12-10
- Deciders: Bob Rapp (maintainer)

## Context

Bob asked for a single file that exports all of a member's data, which they can use to sign in next
time, so the file holds their personal information instead of the app. ADR 0002 already says the
Foundation holds nothing. Until now, a member's data lived in their browser or their own Claude login.
Plain backups left out the interview library and buddy lists, and were readable by anyone who found
the file. Restored backups were once an XSS path (December 2026 red team), so anything imported must
be validated.

## Decision

- **One file, everything.** "My data file" saves state, interview library and buddy lists as one
  `.nextgig` file.
- **Locked on the device.** A passphrase of at least 10 characters derives a key with PBKDF2-SHA256,
  600,000 rounds and a random 16-byte salt. The data is sealed with AES-256-GCM and a random 12-byte IV.
  The header (format, version, KDF, rounds, salt, IV) is bound in as additional authenticated data, so
  any change to the header or body fails to open. All of this uses the browser's Web Crypto API, with
  no new library. The key is non-extractable and kept in memory only while the page is open, so later
  saves don't ask again. The passphrase itself is not kept.
- **Opening is signing in.** Opening the file loads everything into the page. By default, nothing is
  written to the browser or the account (file-only), the page shows a "Working from your data file"
  bar, and it warns before closing with unsaved changes. "Close and forget" clears it from memory.
  "Keep a copy" (off by default) also saves it the usual way. A member already using the browser or
  their login can switch to file-only with "Keep nothing here".
- **Validated before use.** The header is checked first: known format, rounds between 100,000 and
  5,000,000, exact salt and IV lengths, and an 80 MB size cap. Decrypted contents then pass the same
  `fix`, `cleanLib` and new `cleanBud` rules as a restore. Every view is test-rendered before anything
  is replaced, and on any failure nothing changes.
- **Isolation holds.** The file never overrides another person's storage. Signed in, file-only mode
  writes nothing to the account, and "keep a copy" writes only under the member's own
  `data/users/<id>/`. The sample walkthrough blocks saving and opening data files.
- **No recovery.** There is no passphrase reset, because nobody else holds a key.
- **Offered first (Dec 10 follow-up).** A first visit with no data offers to create the file before
  anything else, with "Only in my data file" as the default (changed by ADR 0014: keeping a browser copy is now the default). Creating it needs the passphrase twice
  and a ticked acknowledgement that it is never stored and can't be recovered. Skip stores only a
  "don't offer again" flag in the browser.

## Consequences

- Members can keep nothing on shared computers. The cost is that losing the file or the passphrase
  loses the data, and the UI says so plainly.
- PBKDF2 is used rather than Argon2 because it is built into every browser, so no library is needed.
  600,000 rounds follows current OWASP guidance for PBKDF2-SHA256. A later version can move to Argon2
  by bumping the format version.
- `tests/datafile.mjs` runs in CI.
