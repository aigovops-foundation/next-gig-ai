# Sample walkthrough

New to Next Gig? Before you type anything about yourself, follow **Jordan**, a made-up job seeker,
through the whole app in eight short steps.

**Open it:** press **Start the sample walkthrough** on Get started, or **Try the sample
walkthrough** in Your data, or go straight to
[aigovops-foundation.github.io/next-gig-ai/#demo](https://aigovops-foundation.github.io/next-gig-ai/#demo).

## Jordan is not a real person

Jordan, Jordan's contacts, employers, pod and offer are invented to show how the app works. The
companies (Northwind AI, Contoso Health, Fabrikam Bank and so on) are made-up names. Nothing here
is a testimonial or a real result, so sharing the hired story and the Hired card is turned off in
the walkthrough.

The **Start here** steps that mention Ken Johnston and Bob Rapp are a different thing: they use
real, public background facts and make no claims about job outcomes.

## Your data is set aside, not touched

- The walkthrough runs in memory only. Nothing you do in it is saved to this browser or to your
  Claude account.
- Your own entries are put to one side when it starts, and come back exactly as they were when you
  press **Exit and remove the sample**, **Finish**, or reload the page.
- Anything that would act on your real data or the outside world is off while it runs: Claude
  features (Autopilot, interview agent, tailoring, reading a resume), voice mode, delete, restore,
  backups, file uploads, Gmail and Drive search, Hand to Wajo, and sharing.

`tests/privacy.mjs` checks each of these on every pull request.

## The eight steps

| | Step | What to notice |
|---|---|---|
| ![Get started](00-get-started.png) | **Start** | The walkthrough is the first card on Get started. |
| ![Where am I](01-where-am-i.png) | **1. Where am I** | Feelings check-in, values, what Jordan enjoys and one sentence on what's next. In your own copy it is private and never put into a Claude prompt. |
| ![Load my story](02-load-my-story.png) | **2. Load my story** | A resume filled in Jordan's profile, which Jordan checked line by line. |
| ![Today](03-today.png) | **3. Today** | What's due: follow-ups, people to thank, weekly goals. |
| ![Pipeline](04-pipeline.png) | **4. Pipeline** | Seven roles from Saved to Closed. A referral at Northwind AI led to an offer. |
| ![Prep](05-prep.png) | **5. Prep** | The interview agent uses only documents Jordan ticked. Good answers go to the answer bank. |
| ![Coffee asks](06-coffee-asks.png) | **6. Coffee asks** | Ten minutes of wisdom for a coffee: one mentor met, one to ask. |
| ![Hired](07-hired.png) | **7. Hired** | Tap **Mark hired** on the offer, or press Next. |
| ![Give back](08-give-back.png) | **8. Give back** | Thank the pod and stay 30 days as a referrer. ![Hired story](09-hired-story.png) |

Screenshots are at phone width (390 × 844) from this repository’s `index.html`, plus one at desktop width below.

## For contributors

The tour is `TOUR` in `index.html`; Jordan's data is `sample()` plus `demoState()`. Any new action
that saves, deletes, shares or sends must respect `DEMO` (add it to `DEMO_BLOCK` or guard the
function). Re-take the screenshots after a visible change.

Desktop width (1280 × 800): ![Pipeline step on desktop](desktop-pipeline.png)
