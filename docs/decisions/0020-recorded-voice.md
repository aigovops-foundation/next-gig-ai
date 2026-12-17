# ADR 0020: The app's fixed questions in a recorded ElevenLabs voice

- Status: Proposed
- Date: 2026-12-15
- Deciders: Bob Rapp (maintainer)

## Context

Voice mode (Just talk, the interview sit-down) and the guided interview read questions aloud with
Claude's text-to-speech inside Claude, or the browser's own voice elsewhere. Browser voices vary a
lot by device and often sound robotic, which is a poor first impression for someone already having
a hard week. Bob asked (2026-12-15) for ElevenLabs voices in the app's voice interfaces.

The app has firm limits: it is static files with no server, it ships no secrets or API keys, the
browser blocks every outbound connection (`connect-src 'none'`, ADR 0016), and member data never
goes to a new service. A live ElevenLabs call from the page would break all three.

## Decision

1. **Record once, ship the audio.** The app's fixed spoken lines (the guided interview's fixed
   questions and the ten "Just talk" profile questions, 39 lines) are listed in
   `src/content/voice-lines.json` and were recorded once with ElevenLabs (voice "Jaclyn", model
   `eleven_v4`, ~3,300 credits, approved by Bob). The mp3s live in `src/voice/` (mono, 32 kbps).
2. **The page only plays files.** `scripts/build.mjs` builds a map from each line's exact text to
   its clip: same-origin `voice/<id>.mp3` files in the Pages build, inlined `data:` URIs in
   `next-gig.html` (about 1.3 MB). The CSP gains `media-src 'self'` (Pages) or `media-src data:`
   (single file); `connect-src` stays `'none'`.
3. **Exact match, then fall back.** `say()` plays a clip only when the text matches a recorded line
   exactly and the app is in English. Anything else (interview questions Claude writes, lines with
   a member's name or company, Spanish) uses Claude's text-to-speech or the device voice as before,
   and so does a clip that fails to play (autoplay blocked, offline on Pages).
4. **No stale recordings.** The build fails if a recorded line no longer appears in `src/app/`, so
   rewording a question means re-recording it or removing it from the list.

## Consequences

- Nothing a member says, types or uploads ever reaches ElevenLabs; the only ElevenLabs call was
  made once, by a maintainer, with the app's own fixed text.
- `next-gig.html` grows from ~3.7 MB to ~4.9 MB; the Pages build only fetches a clip when it is
  played. Clips are not in the offline copy; offline, the device voice reads instead.
- Adding or rewording a spoken line costs a small re-recording (about 1 credit per character).
  Keep the same voice and model so the app sounds like one person.
- Not done: live ElevenLabs voice for dynamic text, or a conversational ElevenLabs agent. Either
  needs a server-side key or a member's own ElevenLabs account, and a new ADR.
