# Credits

G&S GymLogs uses openly licensed and free exercise material. Thank you to these projects.

## Illustrated exercises and colour illustrations — RepDB
Exercise data by [RepDB](https://repdb.co) (repdb.co).
About 590 of the library's exercises (with their descriptions, steps, tips and start/end illustrations) and the colour illustrations shown on many video exercises come from the RepDB free tier. They are loaded from RepDB's own repository ([RepDB/exercise-dataset](https://github.com/RepDB/exercise-dataset)) at runtime. They are not copied into this repository; the catalogue is downloaded from RepDB the first time the app is online and kept on the device. The app shows RepDB names in its own "Movement (Equipment)" style, and RepDB exercises that are the same movement as a video exercise are listed once, under the video version. Free-tier terms: in-app use with this attribution, no redistribution as a dataset.

## Line drawings and step-by-step text — Everkinetic
Line drawings and exercise steps by [Everkinetic](https://github.com/everkinetic/data), licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
Drawings are shown unmodified (only sized and placed on a background by the app's CSS). Step text is reproduced verbatim inside `exercise-media.js`, which is shared under the same CC BY-SA 4.0 licence.

## Exercise library, demo videos and coaching notes — free-exercise-db-with-videos
The 311 core exercises, their demo videos (male and female models), thumbnails, descriptions, steps, form cues, common mistakes and breathing notes come from [harshvishu/free-exercise-db-with-videos](https://github.com/harshvishu/free-exercise-db-with-videos). The data in `exercise-library.js` is used under the MIT License below; names were tidied to a "Movement (Equipment)" format. Videos and thumbnails stream from the project's public media host. Its README describes the hosted demo as being for testing and evaluation and recommends self-hosting for production; if the videos ever stop loading, the app falls back to the illustrations, and the files can be re-hosted with the project's download script.

```
MIT License

Copyright (c) 2026 Arham Wani

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Female exercise figures — open-exercise-figures
In the women's version, the Library and exercise sheets show a female figure drawn by the app's own renderer (`figure-render.js`). The poses it draws come from [AbanoubAmir/open-exercise-figures](https://github.com/AbanoubAmir/open-exercise-figures) ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), public domain), bundled in `exercise-figures.js`, plus about twenty poses written for G&S GymLogs in the same format (hip thrust, Bulgarian split squat, side plank and others). No credit is required for CC0 material; it is given here with thanks.

## Fonts
Anton and Fira Sans, SIL Open Font License 1.1. See `FONTS-LICENSE.txt`.
