# Member data flows

Source snapshot: `201ef41`. **OK** means a specific interaction below, not a claim that all buttons open a second confirmation. **Save**, **send** and **submit on another site** are different boundaries. The static app has no Foundation data store. Optional host capabilities are requested via `window.claude.use`; Pages/downloaded use cannot call them when absent. Browser speech, clipboard, downloads, external sites and Claude connectors have their own policies. See [state and storage](map.md#state-and-stores) and [privacy policy](../../PRIVACY.md).

## Entry and storage

```mermaid
flowchart LR
  Edit["Type, toggle or submit a form"] --> State["In-memory state, library or buddies"]
  Guide["Guide: Send or choose an answer"] --> State
  Host["Claude account, when available"] --> State
  State --> Mode{"Which store is active?"}
  Mode -->|"Local or keep in browser"| Browser["Origin localStorage"]
  Mode -->|"Cloud or keep in account"| Account["Claude per-user state and library"]
  Mode -->|"Buddy lists, unless file-only"| Buddy["Local, scoped to login if signed in"]
  Mode -->|"Active file, keep off"| Dirty["Mark dirty; no background member-store write"]
  Mode -->|"Active file, keep on"| Dirty
  Dirty -->|"Click Save"| Locked["Encrypted file download"]
```

- **Typing:** profile, community, pod, reflection, coffee and story edits can save on input; kit, tool overrides and other switches save on change; jobs/contacts/skills/pod members use a form submission. No separate OK for ordinary autosave. Guide questions and transcript are scripted/local in text mode; Send or a choice invokes the step setter, with some records finalized at step completion. Interview drafts in textareas are picked up when asking for feedback or keeping in the answer bank; VO answers save on navigation/close. See [handlers](../../src/app/app.js#L582-L598), [input/change](../../src/app/app.js#L816-L844), [guide engine](../../src/app/guide.js#L88-L110).
- **Claude account:** initialization automatically requests user/DB capabilities and, with a usable user and snapshot, loads account state/library and fills missing name/email from host identity. The host sign-in/capability is the gate; there is no extra in-app confirmation for these reads or autosave writes after mode changes. No silent copy of the anonymous browser document: **Copy them into my account** explicitly merges selected lists and may copy profile (see [boot](../../src/app/app.js#L845-L858) and [action](../../src/app/app.js#L810)). Buddy lists are browser-only even when signed in, and expire on read. A storage persistence request is best-effort, not a backup.
- **Sample:** swaps state, library and buddies for fictional objects; suppresses normal saves and blocks member IO, including uploads, sharing, connectors, file and delete actions. Exiting restores the parked objects ([sandbox](../../src/app/app.js#L80-L114), [guide events](../../src/app/guide.js#L136-L152)).

## Resume, documents and contact imports

```mermaid
flowchart TD
  Upload["Choose local resume, LinkedIn PDF, library or contacts file"] --> Scan["Device-side safeFile / safeBytes"]
  Search["Click Search Gmail or Google Drive"] --> Meta["Claude MCP returns candidates"]
  Meta -->|"Click Use this"| Read["Read selected message or Drive file"]
  Read -->|"Gmail attachment bytes"| Scan
  Read -->|"Drive text or Gmail body fallback"| Parse["Clean text, then smartParse"]
  Scan --> Verdict{"Scanner verdict"}
  Verdict -->|"Block"| Refuse["Show reasons; do not extract"]
  Verdict -->|"Allow or warn"| Text["PDF.js, Mammoth or text decoder; clean text"]
  Text -->|"Story"| Parse
  Parse -->|"Claude sample available"| Model["Send bounded text for structured extraction"]
  Parse -->|"No sample or parse fails"| Heur["Local heuristic"]
  Model --> Review["Editable review in memory"]
  Heur --> Review
  Review -->|"Looks right or choose target"| Profile["Save selected profile, kit or skills"]
  Review -->|"Optional keep text checkbox on apply"| Library["Interview library"]
  Text -->|"Library upload"| Library
  Text -->|"Contacts upload"| Buddies["Reduced buddy lists; match locally"]
```

- **Reader boundary:** file pick is the OK to scan/read; no bytes are sent by the scan. `safeFile` caps before reading; the scanner verifies content type/purpose, ZIP/PDF constructs and budgets; blocked files are not parsed by readers. Warnings continue without a second approval. `safeBytes` uses bundled readers/local text decode (HTML treated as text) and strips hidden controls and, for documents, instruction-like lines. These are heuristics, not a malware or AI isolation guarantee. See [scan policy](../../src/app/filescan.js#L8-L149), [adapters](../../src/app/guide.js#L1-L16), [readers](../../src/app/app.js#L334-L344). A scanned image without usable text is not OCRed.
- **Story parser:** upload/Use this is also the action that can send up to 40,000 characters of cleaned text to Claude when sampling is available (disclosed near the control); **Looks right** gates later persistence, not the Claude send. Edit/untick extracted fields, pick a target separately, discard, or opt to retain the parsed text in the library. Direct Prep/library uploads or paste add text immediately with the AI-use checkbox initially on; changing it controls future prompt inclusion, not whether the document is stored. The next Prep AI action, not the upload to the library, sends its selected text. See [parse/review](../../src/app/app.js#L345-L368), [apply action](../../src/app/app.js#L781-L783), [library](../../src/app/app.js#L805-L806), [file handlers](../../src/app/app.js#L819-L832) and [guide upload](../../src/app/guide.js#L112-L118).
- **Search vs read:** Gmail search looks for sent messages with résumé-like attachment names/subjects; Drive search returns candidates. **Search Gmail/Google Drive** is the request to search. **Use this** fetches a selected item (Gmail raw message, scanning a chosen attachment if present; otherwise a plain body/snippet fallback, or Drive connector text) and then parses it. Body/Drive text goes through text cleaning but not a binary scanner. Connector access is owned by the member/Claude host. The app does not change mail or files ([find/import](../../src/app/app.js#L383-L395)).
- **Buddies:** member supplies a phone contact export and/or LinkedIn connection export; no address-book API, connector or automatic LinkedIn scrape. CSV/vCard data is reduced to names, email-derived hashes, company/title and allowed profile links; normalized name/hash matching stays in the page. **File selection** imports and **Clear** empties lists. Explicitly adding a buddy to Network copies selected details into `S.contacts`, where normal state storage applies. Copying an invite or opening a link is separate. A hash helps join lists; it is not a guarantee of anonymity ([buddy storage/parsers](../../src/app/app.js#L418-L450), [import handler](../../src/app/app.js#L820), [copy/add/clear](../../src/app/app.js#L786-L788)).

## Voice and model calls

```mermaid
sequenceDiagram
  participant M as Member
  participant A as Next Gig page
  participant S as Claude or device speech service
  participant C as Claude sampling
  M->>A: Start voice guide or voice dialog
  A->>S: Speak question text when voice is enabled
  M->>A: Start microphone or choose guide voice
  A->>S: Dictate audio using available service
  S-->>A: Final transcript into editable answer
  M->>A: Send, speak a control word or move in dialog
  A->>A: Apply answer and save by current mode
  M->>A: Choose a disclosed AI action
  A->>C: Selected prompt context, if capability exists
  C-->>A: Draft, extraction, questions or feedback
```

- **Speech:** Claude dictation/TTS if available, else browser speech recognition/synthesis (which may use a vendor service). The app retains transcript/answers, not audio recordings. Ordinary voice dialog reads the question upon opening and requires **Answer by voice** for capture; the guide's **Start with my voice** opts into reading then listening after prompts, and its microphone button can toggle capture. Guide control words can send/skip/back/stop; dialog back/next/close saves the edited answer. Passphrases are typed separately; no voice prompt for them. Question text can be personal (for example, generated Prep questions). See [speech/dialog](../../src/app/app.js#L397-L416) and [guide voice](../../src/app/guide.js#L92-L110).
- **Claude text calls:** no separate submit after the named AI action. When none is available, story uses local extraction, Autopilot uses rule-based drafts, and Prep actions can copy a prompt.

| Member action | Request data and result |
| --- | --- |
| Attach/select story source | Cleaned and bounded resume text; staged field suggestions in `PARSE` ([smartParse](../../src/app/app.js#L350-L368)). |
| Start the sit-down / guide asks for Prep questions | Role context plus enabled profile, active pipeline including notes, skills, optional bank, and `ok` library text; generated questions/answers/citations are stored in `S.iv` ([sources](../../src/app/app.js#L279-L300), [run](../../src/app/app.js#L325-L329)). |
| Ask for feedback | Question, current answer and capped enabled sources; feedback saved on the interview record ([feedback](../../src/app/app.js#L330-L331)). |
| Tailor to a posting | Pasted posting and enabled sources; fit/matches/gaps/pitch in transient `TAIL`, with explicit copy for the pitch ([tailor](../../src/app/app.js#L314-L323)). |
| Plan my day | Local rules derive candidates from member state; model receives profile subset and non-buddy drafts/actions (can contain recipient/company context); the plan is saved, not sent to recipients ([Autopilot](../../src/app/app.js#L467-L487)). |

The source selector does not directly include reflection/check-ins; **Add to your profile** can intentionally copy a reflection into `profile.want`, which is an enabled Prep source by default ([reflection action](../../src/app/app.js#L756), [sources](../../src/app/app.js#L279-L285)). Prompt markers and filters are defensive controls, not an approval system. A copy-prompt action puts the prompt on the clipboard; the member decides where to paste it.

## Tools, clipboard, Wajo/Fo and pipeline updates

```mermaid
flowchart LR
  Answers["Shared profile and kit, plus per-service overrides"] -->|"Click Copy answer or Copy answers"| CP["System clipboard"]
  CP -->|"Paste or run bookmarklet on target site"| Form["Third-party form; site can read filled values"]
  Form -->|"Member submits"| Service["Third-party service"]
  State["Selected services, targets, location and roles"] -->|"Copy Fo request or playbook"| CP
  CP -->|"Member pastes into Fo"| Fo["Wajo / Fo"]
  Task["Autopilot or coffee task"] -->|"Click Hand to Wajo; MCP available"| Fo
  Task -->|"MCP missing or fails"| CP
  Fo -->|"Member pastes update and previews"| Review["Pipeline suggestions"]
  Gmail["Connected Gmail"] -->|"Tick OK and click Scan"| Review
  Review -->|"Check selections and click Apply"| Pipeline["Member pipeline"]
```

| Surface | Approval and boundary |
| --- | --- |
| Guided tool signup | **Open** follows a tool link; **Copy** writes selected answers for member paste. Saved mode resolves shared values and overrides; paste mode suppresses reusable answers for that service. Member completes any credentials, demographic questions and site submit there. |
| Autofill bookmarklet | **Copy answers** writes `NEXTGIG-AUTOFILL v1` tagged JSON with nonblank relevant fields (can include name/contact/location/links/role/pay), plus hostname when available. Install bookmark manually and **run it on the target page**; it reads the clipboard or asks for paste. Host mismatch asks to continue **only if a site is in the payload**. It writes matched form inputs and emits events, not submit. The page can read values on fill and clipboard content is not cleared ([bookmarklet](../../src/app/app.js#L242-L243), [#54](https://github.com/aigovops-foundation/next-gig-ai/issues/54)). |
| Fo sign-up request and end-to-end plan | **Copy** puts a service request/plan on clipboard; member **pastes in Fo**. Sign-up request may include reusable answers and asks for missing items/pass-through answers rather than carrying a resume. Playbook adds role targets, location and active company/role/stage, then embeds the service answers (which can include the member's email); it does not include raw contact lists or a resume. It asks Fo to stop after each stage until “go” and ask before high-impact actions; not enforced by Next Gig. Ready-made prompt/join links are separate navigations ([builders](../../src/app/app.js#L235-L241)). |
| Wajo connector | **Hand to Wajo** on Autopilot or coffee task can directly send the task (and draft/context) to `ask_fo` via Claude MCP in a new conversation. Wording requests approval before sending, booking or buying; enforcement is Wajo's. Without MCP/on error the task is copied; if Fo is working the app points to Wajo for progress. ADR 0011's copy-only design describes the end-to-end playbook, not this action ([handoff](../../src/app/app.js#L489-L496), [actions](../../src/app/app.js#L758-L770)). |
| Gmail tracking | Tick **OK to search**, then choose scan. Claude MCP sends a fixed recent-mail query (`search_threads`, minimal view, up to 40); sender/subject/snippet are classified in memory and matched to pipeline locally. No send or mailbox edit. **Apply selected** writes only selected suggestions, with state/stage checks; clear discards them. Ordinary use is not polling ([query/review](../../src/app/app.js#L375-L382), [apply](../../src/app/app.js#L791-L795)). |
| Fo update return | Paste a `NEXTGIG-UPDATE v1` line into Pipeline and request preview. Validator checks fields/stages and matches jobs; uses the same in-memory suggestion/apply path, including Fo notes in job notes once applied. No Fo request on import. Fo output is untrusted ([parser](../../src/app/app.js#L381), [review/apply](../../src/app/app.js#L793-L795)). |
| Other copies, feedback and links | Explicit copies cover profile drafts, network outreach, answer bank, coffee asks/thanks, pod invite/check-in/win text and hired story. Quiet/win settings affect pod summary; hired story has optional disclosures. LinkedIn search/open can carry name/role in a query, and **Open LinkedIn/X** for a hired story sends the encoded preview to that site; member posts there. Feedback starts with a warning against including personal data, builds text from the feedback form, and **Copy** or **Open GitHub issue** moves it to clipboard or the prefilled issue URL; member submits on GitHub. Other community/tool/job/profile links are user navigations to an external origin, not uploads by default ([feedback](../../src/app/app.js#L253-L259), [buddy links](../../src/app/app.js#L442-L453), [sharing](../../src/app/app.js#L498-L514), [action](../../src/app/app.js#L769)). |

Clipboard uses the browser API or a temporary textarea/copy fallback. Next Gig cannot promise OS clipboard history or device sync is private. There is no background posting by the app.

## Backups, locked files and deletion

```mermaid
flowchart TD
  S["Current state"] -->|"Copy backup or Download backup"| Plain["Plain JSON state only"]
  S -->|"Copy pipeline CSV"| CSV["Plain pipeline export"]
  Story["Hired story preview"] -->|"Download card"| PNG["Canvas PNG"]
  Plain -->|"Choose restore file or click Restore pasted text"| Restore["Parse and test-render; replace state on success"]
  S --> Pack["State, library and buddy lists"]
  Pack -->|"Save with key derived locally"| Seal["AES-GCM ciphertext plus authenticated header"]
  Seal --> File["Download .nextgig"]
  File -->|"Pick file, type passphrase, submit"| Open["Validate, authenticate, decrypt and normalize"]
  Open -->|"No keep by default"| RAM["In-memory session"]
  Open -->|"Keep selected; replacement warning if applicable"| Kept["Current browser or Claude account store"]
  RAM -->|"Confirm Close and forget"| Close["Reset and reload; prior stores may remain"]
  Kept -->|"Save file then confirm Keep nothing here"| Forget["Remove current stored copy"]
  S -->|"Confirm Delete all my data"| Delete["Remove Next Gig browser keys and try account deletion"]
```

- **Plain backups and card:** explicitly copy state JSON or pipeline CSV, download unencrypted JSON, or download the canvas PNG. Downloads prefer the Claude download capability when available and fall back to a local blob link; plain JSON can fall back to clipboard if the blob path throws. Plain restore validates state and test-renders, then replaces it in the current mode; selecting a file (20 MB limit) or clicking **Restore** for pasted text is the approval, without a second replacement dialog. Neither plain backup nor CSV includes the full separate library and buddy stores ([export/restore](../../src/app/app.js#L600-L606), [card](../../src/app/app.js#L504-L514), [picker](../../src/app/app.js#L833)).
- **Locked file:** creating a key requires matching typed passphrases and the unrecoverable-passphrase acknowledgement. New-file setup defaults to also keeping a copy, whereas Open defaults to not keeping. Submit picks the scope; Open may require another submit to replace existing divergent data. Encryption and authentication are local; the download sink receives ciphertext (host capability or blob link), not the passphrase. In an active session, **Save my data file** reuses the in-memory key/salt and writes a new envelope; only a passphrase holder can reopen it. File-only changes need that explicit save; warnings cannot force a mobile browser to keep the tab alive ([format](map.md#locked-file-wire-format), [dialogs](../../src/app/app.js#L648-L682)).
- **Close, remove, delete:** **Close and forget** confirms and discards the in-memory file session, not the file or copies that existed before opening; reload can show existing saved data. **Stop using the file** detaches without removing the kept data. **Keep nothing here** needs confirmation and a non-dirty file, then removes browser keys and attempts deletion of current Claude collection docs if signed in. **Remove from this browser** confirms and removes local member keys, not account docs. **Delete all my data** confirms (four-second window), clears browser state/library/current buddy keys and attempts deletion of current account docs when in cloud mode; cloud failures are surfaced. The theme preference and other signed-in buddy keys are not in this key set. Individual item deletes and Buddy clear affect only their own records. Next Gig does not revoke material already downloaded, copied, posted or received by a provider; member must use that destination's controls ([keys](../../src/app/app.js#L421-L425), [forget/close](../../src/app/app.js#L674-L680), [actions](../../src/app/app.js#L744-L751), [delete](../../src/app/app.js#L812-L813)).
