# G&S GymLogs — Android-installable workout tracker

## What's included
- `index.html`, `app.js`: the app and your preloaded 8-day routine
- `manifest.webmanifest`: installable app metadata
- `sw.js`: offline caching
- `icon.svg`, `icon-192.png`, `icon-512.png`: app icon
- `exercise-library.js`: the 311-exercise library, each with a demo video, description, steps, form cues, common mistakes and breathing notes
- About 590 more illustrated exercises from RepDB (description, steps, tips, start and end pictures) download the first time the app is online and stay on the phone. The Library shows about 900 exercises in total; tap **With video** to see only the 311 with demo videos.
- `exercise-media.js`: illustrations and line drawings linked to library and plan exercises (see `CREDITS.md`)
- `font-*.woff`: bundled Anton and Fira Sans fonts so the app looks right offline (licence in `FONTS-LICENSE.txt`)
- `i18n.js`, `i18n-fr.js`: languages; French interface and exercise names (the translation layer and its dictionary)
- `figure-render.js`, `exercise-figures.js`: the women's version's exercise figures (the app's own renderer and CC0 pose data)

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

## Men's and women's versions
Tap the ♂ / ♀ switch at the top of any screen (or **Profile → Version**) to change version. Each version has its own colours and remembers its own plate colour. The women's version also plays the female demo videos and shows a female figure in the Library, the exercise sheets and the muscle map.

## Languages
The app is in English or French. On first launch it follows the phone's language (French phones get French, all others English); **Profile → Language · Langue** switches at any time. In French the whole interface, exercise names, muscle groups, equipment and dates are translated; the coaching notes inside each exercise (steps, cues, common mistakes) are still in English. To add a phrase, add it to `i18n-fr.js` (`{n}` stands for a number, `{x}` for text such as an exercise name).

## Data and backups
Workout data is stored locally in the browser on your phone. It is not uploaded to GitHub or a server. Use **History → Export backup** periodically to save a JSON backup. Clearing Chrome site data or uninstalling/resetting browser storage may erase local workout data.

## Updating the app
Upload replacement files to the same GitHub repository. The service worker cache is versioned; if you change app files, bump the `CACHE` name in `sw.js` (for example `gymlog-cache-v27` → `gymlog-cache-v28`) so installed copies refresh.

## Credits
Exercise data by [RepDB](https://repdb.co) (repdb.co). Line drawings and steps by [Everkinetic](https://github.com/everkinetic/data), CC BY-SA 4.0. Exercise library, demo videos and coaching notes from [free-exercise-db-with-videos](https://github.com/harshvishu/free-exercise-db-with-videos) (MIT). Full details in `CREDITS.md`.
