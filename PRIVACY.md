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

The **Where am I** check-in (feelings, energy, values, what's next) is never sent to Claude or
Wajo. It stays on your device, or in your own Claude account if you're signed in. Next Gig is not a
counsellor; if you're struggling, the support lines in that step are free and confidential.

Buddy search contact lists (phone contacts, LinkedIn Connections.csv) never leave your device.

## What can leave your device, and only when you click

- **Claude features** (parsing your story, drafting, interview practice): the text you choose is
  sent to Claude through your own Claude account.
- **Gmail and Google Drive** (inside Claude only): the app searches and reads the message or file
  you pick through your own connectors. It does not send email or change files.
- **Hand to Wajo** (inside Claude only): the task you write is sent to your Wajo assistant, which
  is asked to check with you before it sends anything.
- **Links** to job boards, tools and communities open those sites, which have their own policies.
- **Fonts** are fetched from Google Fonts (fonts.googleapis.com, fonts.gstatic.com) when the page
  loads. The PDF and Word readers are built into the page, so your resume is read on your device.
- **Referral links**: the Wajo link is Bob Rapp's referral link and says so next to it, with a
  "Join without a referral" option.

## Deleting your data

Use **Delete all my data** in the app (it removes your saved state, your story library and every
Next Gig key in this browser, and your cloud copy when signed in), or clear the site's storage in your browser. Backups you export are
files you control; delete them like any other file.
