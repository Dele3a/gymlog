# GYMLOG — Android-installable workout tracker

## What's included
- `index.html`, `app.js`: the app and your preloaded 8-day routine
- `manifest.webmanifest`: installable app metadata
- `sw.js`: offline caching
- `icon.svg`, `icon-192.png`, `icon-512.png`: app icon
- `exercise-library.js`: the 311-exercise library, each with a demo video, description, steps, form cues, common mistakes and breathing notes
- About 590 more illustrated exercises from RepDB (description, steps, tips, start and end pictures) download the first time the app is online and stay on the phone. The Library shows about 900 exercises in total; tap **With video** to see only the 311 with demo videos.
- `exercise-media.js`: illustrations and line drawings linked to library and plan exercises (see `CREDITS.md`)
- `font-*.woff`: bundled Anton and Fira Sans fonts so the app looks right offline (licence in `FONTS-LICENSE.txt`)
- `league-core.js`: the league scoring engine, shared with the server so both score weeks the same way
- `config.js`: the address of your accounts server; leave it empty to run without accounts
- `server/`: optional accounts and cloud sync on [PocketBase](https://pocketbase.io) (open source, MIT); setup in `server/README.md`

## Install on Android (free, using GitHub Pages)
1. Sign in to GitHub and create a **public** repository named `gymlog`.
2. Upload all files from this folder to the repository's root (not the ZIP itself).
3. Open the repository's **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select branch `main`, folder `/ (root)`, then Save.
6. Wait for GitHub Pages to publish. Your address will look like `https://YOUR-USERNAME.github.io/gymlog/`.
7. Open that address in Chrome on your Android phone.
8. Tap Chrome's ⋮ menu → **Install app** or **Add to Home screen** → Install.

The app must be served over HTTPS for installation and offline support. GitHub Pages provides HTTPS automatically.

## Data and backups
Workout data is stored locally in the browser on your phone. It is not uploaded to GitHub. Use **History → Export backup** periodically to save a JSON backup. Clearing Chrome site data or uninstalling/resetting browser storage may erase local workout data.

If `config.js` points to a GYMLOG server, users can create a free account under **Settings → Account**. Workouts, the plan, settings and achievements then sync between phones, and league scores are checked by the server. Without an account, nothing leaves the phone.

## Updating the app
Upload replacement files to the same GitHub repository. The service worker cache is versioned; if you change app files, bump the `CACHE` name in `sw.js` (for example `gymlog-cache-v27` → `gymlog-cache-v28`) so installed copies refresh.

## Credits
Exercise data by [RepDB](https://repdb.co) (repdb.co). Line drawings and steps by [Everkinetic](https://github.com/everkinetic/data), CC BY-SA 4.0. Exercise library, demo videos and coaching notes from [free-exercise-db-with-videos](https://github.com/harshvishu/free-exercise-db-with-videos) (MIT). Full details in `CREDITS.md`.
