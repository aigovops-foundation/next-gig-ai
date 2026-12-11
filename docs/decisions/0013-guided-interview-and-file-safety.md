# ADR 0013: A guided interview through the whole app, and a safety check on every file

- Status: Proposed
- Date: 2026-12-11
- Deciders: Bob Rapp (maintainer)

## Context

Bob asked (Dec 11) for "an agent to do an interactive interview for all elements of this site end
to end, voice, text and taking files, and scan for malicious". Next Gig already had the parts: voice
Q&A (dictation and text-to-speech, with a Web Speech fallback), Load my story (on-device PDF and
Word reading, Claude parsing), Pick your tools, guided sign-up, the pipeline, the interview-prep
agent and the locked data file. A new member had to find each part alone.

Files came from members' own computers, Gmail and Drive. Until now they were only size-checked and
then handed to the readers. A resume is a common way to deliver a malicious PDF or Word file, and
text inside a file can try to steer an AI ("ignore previous instructions").

## Decision

**Guided interview** (`#guide`, under More, with a card on Get started; `src/app/guide.js`):

- One conversation, one question at a time, through 11 steps: data file, Where am I, Load my story,
  profile, Pick your tools, sign-ups, pipeline, interview prep, interviews, debrief and feedback, and
  coffee asks. Then a summary of what it saved.
- The member types or talks. With voice on, questions are read aloud and the microphone listens
  after each one. "skip", "back", "stop" and "send" work as spoken or typed commands. Choices are
  buttons too.
- It reuses what is there: `smartParse` and the review panel for resumes, `runIV` and voice
  practice for prep, `vfSaveDialog` and `vfOpenDialog` for the data file, `fbDialog` for app
  feedback. It adds no new place data goes.
- It writes only answers the member gives, only to their own data, and keeps its place in
  `S.guide.at`. It never asks for a passphrase out loud. Where am I answers never enter a Claude
  prompt. It runs nothing on a schedule and stops when the member says stop or leaves the page.
- In the sample walkthrough it saves nothing, and voice and file uploads are off.

**File safety check** (`src/app/filescan.js`; every upload goes through `safeFile` / `safeBytes`):

- Type comes from the file's bytes, not its name. Programs, scripts, archives, old OLE `.doc` files,
  zips posing as PDFs and names that hide a program type (`resume.pdf.exe`, right-to-left override)
  are blocked. Per-purpose allow lists apply: PDF, Word `.docx` and text for documents; text only for
  contact lists. There are size limits of 15 MB for PDF and Word and 2 MB for text.
- PDF: blocks JavaScript, Launch, embedded files, RichMedia, XFA, SubmitForm, ImportData and
  GoToE/GoToR, including names hidden with `#xx` escapes and inside compressed object streams. There
  is a cap on total decompressed size (40 MB) to catch compression bombs. Automatic actions and
  encryption are noted.
- Word: reads the zip index without unpacking it. Blocks macros (`vbaProject.bin`, macro-enabled
  content types), ActiveX, embedded objects, encrypted parts, unsafe paths, external
  `attachedTemplate`, `oleObject`, `frame` and `subDocument` relationships (remote-template attacks),
  `mhtml:`/`ms-*`/UNC targets, DDE fields, and parts that declare more than 200x expansion or 200 MB
  in total. Outside images, INCLUDE fields and `altChunk` are noted.
- RTF with embedded objects is blocked.
- After reading, hidden characters (bidi overrides, zero-width, control codes) are removed. Lines
  that address an AI or carry page code are removed and listed for the member. The text then still
  goes into prompts between the random data markers, as before.
- A blocked file is never read. The member sees why, in plain words, with the file's SHA-256
  fingerprint. Results are shown in Load my story and in the guide, and are kept in memory only.

## Consequences

- Members get one guided path through the whole app, by voice or text.
- A few legitimate files are refused: old `.doc`, PDFs with form scripts, and Word files with
  macros. The message says how to fix it (save as PDF or `.docx`).
- The check lowers risk but is not an antivirus. pdf.js (run without `eval`) and mammoth remain the
  readers. A file whose zip sizes lie can still make mammoth do extra work, though the size limit
  bounds it.
- A resume line that is a genuine instruction to an AI is removed. A rare false positive loses one
  line, which the member is shown.
- `tests/filescan.mjs` covers each check with synthetic look-alike files, and `tests/guide.mjs`
  walks the guide in a browser. Both run in CI.
