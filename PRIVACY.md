# Privacy

Next Gig is built for people in a hard moment. Their data is theirs.

## What the project collects

Nothing. The AiGovOps Foundation runs no server, analytics or tracking for this app, and it does
not host pods or groups. It never receives your job-hunt data.

## Each person's data stays private

This is the guarantee, and `tests/privacy.mjs` checks it on every pull request:

- **One person, one private store.** Signed in on claude.ai, your entries are saved under your own
  `data/users/<your id>/` storage. Claude's platform keeps that path private to you, even from the
  person who published the app. The app reads and writes only your own path and never asks for
  anyone else's.
- **Without sign-in, it stays on this device.** Your entries are kept in this browser's local
  storage and nowhere else.
- **Nothing leaves without a click.** Opening and using the app sends none of your entries
  anywhere. Text goes to Claude or Wajo only when you press a button that says so (see below).
- **The browser enforces it.** The page carries a Content-Security-Policy with `connect-src 'none'`:
  the browser itself refuses any fetch, upload, beacon or socket from the page, and runs only the
  app's own scripts (checked by hash), so injected code can't send your data either. On claude.ai,
  Claude and connector calls go through claude.ai's own frame, not a network request from the page.
- **No mixing.** The sample walkthrough runs in memory with made-up data. Your own data is set
  aside untouched while it runs, nothing in it is saved, and Exit removes it.
- **Shared computers.** Device storage belongs to the browser profile, so anyone using the same
  profile can open what was saved there without sign-in. On a shared computer, sign in, use your
  own browser profile, or use **Remove from this browser** when you're done. When you are signed
  in, Buddy search lists are kept per login, so people who share a browser don't see each other's
  contacts.

## Pods and groups

Pods and communities that use Next Gig organize themselves. Whatever you share with your pod
(progress, notes, contact details) goes only to the people you share it with, through whatever
channel your pod chose. The Foundation can't see it, store it or delete it. Agree as a pod on what
you share, and if someone hosts their own copy of the app, ask them how they run it.

## Where your data lives

| How you open it | Where your data is kept |
|---|---|
| From its claude.ai link, signed in | Your own private storage in your Claude account. Only you can see it |
| As a downloaded file, or from GitHub Pages | Your browser's local storage on that device (`aigovops-nextgig-v1`, `aigovops-nextgig-lib-v1`) |
| From your own data file, with "keep a copy" off | Only in the page's memory while it is open. Nothing is written to the browser or your account, and closing the page leaves nothing behind. Your data file is your copy |

Two preferences are kept in the browser apart from your data, and hold nothing personal: the colour
theme (`ng-theme`) and the language (`aigovops-nextgig-lang`, set only when you pick Español).

### My data file

**My data file** (in Your data) saves everything you have entered as one file: profile, pipeline,
contacts, check-ins, sign-up answers, interview library and buddy lists. Before it is saved, the
file is locked on your device with a passphrase only you know: PBKDF2-SHA256 with 600,000 rounds
derives an AES-256-GCM key, and the file's header is bound into the lock. The file is opened on your
device too; it is never uploaded. Next time, on any device, open the file to pick up where you left off.
When you open a file, by default nothing is kept in that browser or account, and the page warns you before you close it with
unsaved changes (phones can close a page without that warning, so the page also reminds you when you come back to it).
When you create the file on a first visit, the default is to keep a copy in this browser as well, so a phone
closing the page loses nothing; you can choose "Only in my data file" instead (ADR 0014). If you forget the passphrase, nobody can open the file: not you, not the Foundation.
The passphrase itself is never stored or sent anywhere, in the file, the
browser or the account: it is used only on your device to lock and unlock the file, so it cannot be
recovered or reset. On a first visit, Get started offers to create the file before anything else; if
you press Skip, the app remembers only that choice (`aigovops-nextgig-nofile`) in that browser.
**Pick your tools** saves which services you use, how you want to answer each one, and any
answer you set for one service only. These are kept with the rest of your data, so with a file-only
data file they live only in the locked file. Next Gig never sends them to any service, never asks
for or keeps passwords, and always uses your own email. **Copy a sign-up request for Fo**
puts your chosen services and answers on your clipboard only. If you paste it into your own Wajo
chat, Wajo holds it under Wajo's terms. The **Next Gig autofill** bookmark contains no
answers. "Copy autofill answers" puts one service's answers on your clipboard only, and the bookmark
fills them into that page's form in your browser. The bookmark makes no requests itself, but like
anything you type, the page it fills can read those fields. So the answers name the service's own
site, and the bookmark asks before filling a page on any other site. See ADR 0008.
**Update my pipeline from email** reads your Gmail only after you tick OK and press Check my email.
It runs one search of the last 30 days, through your own Gmail connector. Subjects, senders and
previews stay in the page while you review. They are not saved, not sent to Claude, and only the
changes you apply are kept. See ADR 0009.
**Copy the end-to-end plan for Fo** puts your target roles, location, the roles you track, your
chosen services and saved sign-up answers on your clipboard only. If you paste it into your own Wajo
chat, Wajo holds it under Wajo's terms. An update you paste back from Fo is read on this device and
nothing from it is saved until you apply it. See ADR 0011. Inside Claude, **Send the plan to my Fo**
sends that same text through your own Wajo connector, **Tell Fo "go"** sends the word "go", and
**Get Fo's latest update** reads your Fo chat for the last update line, which you then check before
anything is saved. The app keeps Fo's conversation handle with your data so it can continue the same
chat; it is never shown. If you tick the daily check, the plan asks your Fo to check your inbox once a
day, read-only, until you tell Fo to stop. That runs in your Wajo, not in Next Gig. See ADR 0019.
A wrong passphrase, or a file that was changed, loads nothing. Contents are checked the same way as a
restored backup before anything is replaced. `tests/datafile.mjs` checks all of this on every pull
request. See ADR 0007.

The **Where am I** check-in (feelings, energy, values, what's next) is kept apart from Claude
features. Three different things can happen to it, and only the first two happen by default:

- **Saved in your browser.** Without sign-in, it is saved in your browser's local storage on that
  device.
- **Saved in your Claude account.** When you open the app from its claude.ai link and sign in, it
  is saved with the rest of your entries in your Claude account's private storage. That is storage for
  the app; Next Gig does not hand it to a model.
- **Used in a Claude prompt, only if you choose.** Next Gig never puts the check-in into a Claude
  prompt and never sends it to Wajo. The one exception is the "what's next" sentence: if you press
  **Use as "what I want" in my profile**, it is copied into your profile, and profile text is sent
  to Claude when you run a Claude feature that uses it.

Backups you download include the check-in, so share them with care. Next Gig is not a counsellor;
if you're struggling, the support lines in that step are free and confidential.

Buddy search contact lists (phone contacts, LinkedIn Connections.csv) never leave your device.
They delete themselves 30 days after you load them. Buddy search shows the date, warns you in the
last three days, and says so once they are gone; load the files again to keep matching.

## What loads automatically

Opening the page loads only the page itself, from wherever you opened it (claude.ai, GitHub Pages
or your own file). Its fonts are built into the page, so it makes no requests to font services,
analytics or other third parties.

## What can leave your device, and only when you click

- **Claude features** (parsing your story, drafting, interview practice): the text you choose is
  sent to Claude through your own Claude account.
- **Gmail and Google Drive** (inside Claude only): the app searches and reads the message or file
  you pick through your own connectors. It does not send email or change files.
- **Hand to Wajo** (inside Claude only): the task you write is sent to your Wajo assistant, which
  is asked to check with you before it sends anything.
- **Talk it through with Fo** (inside Claude only): asks your Wajo connector for a one-time voice-call
  link to your own Fo. The call happens in Wajo, under Wajo's terms.
- **Voice mode** (Answer by voice, Just talk): when you tap the microphone button, your speech is
  turned into text by Claude's dictation when you use the app inside Claude, or otherwise by your
  browser's or device's speech service. Depending on the browser, that service may send the audio
  to the browser's maker (for example Google for Chrome, Apple for Safari). The app keeps only the
  text, and you can always type instead. The app's fixed questions are read in a recorded voice
  that ships with the app (recorded once with ElevenLabs from the app's own text; the page never
  contacts ElevenLabs, and nothing you say or type goes there). Other text read aloud uses Claude's
  or your device's text-to-speech.
- **Links** to job boards, tools and communities open those sites, which have their own policies.
- **Reading your resume** happens on your device: the PDF and Word readers are built into the
  page.
- **Guided interview** (More, Guided interview): the guide asks its questions on your device and
  writes your answers only to your own data. With voice on, it reads questions aloud and listens
  as described under Voice mode. It sends text to Claude only at the same points the rest of the
  app does, and says so on the spot: when you attach a resume (to sort it into fields, inside
  Claude only) and when you ask it to write interview questions. Your Where am I answers never go
  into a Claude prompt. It never asks you to say your data file passphrase out loud.
- **File safety check**: every file you attach (resume, LinkedIn PDF, documents for interview
  prep, contact lists, Gmail attachments you pick) is checked on your device before it is read.
  The check looks at the real file type, size, scripts, macros, embedded files, remote templates
  and compression bombs, and blocks anything risky without reading it. It also strips hidden
  characters, and removes lines that try to give orders to an AI before any text reaches Claude.
  The check itself sends nothing anywhere. It lowers risk; it is not an antivirus.
- **Referral links**: the Wajo link is Bob Rapp's referral link and says so next to it, with a
  "Join without a referral" option.

## Deleting your data

Use **Delete all my data** in the app (it removes your saved state, your story library and your
Buddy search lists from this browser, and your cloud copy when signed in; another person's
signed-in Buddy search list on the same browser is left alone), or clear the site's storage in your browser. Backups you export are
files you control; delete them like any other file.
