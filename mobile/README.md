# Next Gig for iOS and Android (optional)

Most people never need this. On a phone, open the GitHub Pages link and choose
**Share > Add to Home Screen** (iPhone, Safari) or **menu > Install app** (Android, Chrome).
Next Gig then opens full screen like any other app, starting on Get started until you add your
first job. That home-screen icon is a shortcut to the web page and needs a connection to open; to
use Next Gig with no connection, download `next-gig.html` and open the file.

This folder is for anyone who wants a store-installable app. It wraps the same single file, `next-gig.html`
that GitHub Pages serves, using [Capacitor](https://capacitorjs.com). There is no server:
the app and everything a person types stay on their phone, as they do in the browser.

The AIGovOps Foundation does not publish or run these apps. Anyone may build and publish their
own copy under the Apache-2.0 licence. Use your own app id and name, and don't imply the
Foundation endorses your build.

## Build it yourself

You need Node 24 or later. For iOS you also need a Mac with Xcode. For Android you need Android Studio.
Publishing to the stores also needs your own Apple Developer Program and Google Play Console accounts.

```sh
cd mobile
npm install
# set your own app id first, for example org.yourname.nextgig, in capacitor.config.json
npm run copy-web       # copy next-gig.html (as index.html), manifest and icons into mobile/www first
npx cap add ios        # once, creates mobile/ios (needs mobile/www to exist)
npx cap add android    # once, creates mobile/android
npm run ios            # copies the app in, syncs, opens Xcode
npm run android        # same for Android Studio
```

Run `npm run sync` again after every change to `index.html`.

## What to check before you submit

- **Store review.** Apple can reject apps that are only a website in a wrapper (App Store
  Review Guideline 4.2, minimum functionality). Next Gig works offline and keeps data on the
  device, which helps, but approval is not guaranteed.
- **Privacy labels.** Describe what leaves the device: nothing, unless the person presses an
  AI or share button. Each of those buttons says what it sends and where. No analytics or
  tracking may be added (see AGENTS.md).
- **Data on the phone.** Data lives in the app's web storage. Deleting the app deletes it,
  so remind people to use **Your data > Download backup**.
- **Icons.** `icons/` at the repo root holds 192, 512 and maskable 512 PNGs. Use
  `npx @capacitor/assets generate` if you want every native size.

This wrapper has not been built or tested on a device yet. Please report what you find.
