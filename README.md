# Lossy Compression Lab: Teacher Guide

A lossy compression lab for AP Computer Science Principles (Unit 1, Digital Information). It's the second half of the Compression Lab: the [Lossless Compression lab](https://brian7900.github.io/compression-lab/) comes first, and the two pages link to each other. It's a plain website (HTML, CSS and JavaScript) hosted free on GitHub Pages.

**Live page:** https://brian7900.github.io/lossy-compression-lab/

**You never need to touch the code.** Everything students read comes from the four files in the `content` folder. Change one, commit, and the page updates within a couple of minutes.

**Privacy:** students' scenario choices and quiz answers are saved only in their own browser. There are no logins or accounts, nothing is sent anywhere, and the page makes no requests to other websites. A photo a student opens with **Use your own photo** stays on their device: it's never uploaded or saved. Students can wipe their answers with **Reset my progress** at the bottom of the page.

---

## What's on the page

1. **Warm-up: can you still read it?** A squeezer keeps the first letter of every word and drops the vowels from the rest, and shows the bytes saved. Some examples squeeze to the same result (bat, bet and boat all become "bt"), which sets up why this is lossy.
2. **Image lab.** Students pick a picture (or their own photo) and drag the **block size** slider. Each block of pixels is stored as one color, the average of its pixels. The page shows the original and compressed pictures side by side, the bytes for each (3 bytes per color), and the math. **Mystery mode** hides the original and its name and starts at the biggest blocks, so a partner can try to guess the picture.
3. **Lossless or lossy?** Eight situations. Students pick one, then see what most people would choose and why.
4. **Check your understanding.** Six multiple-choice questions with an explanation for every choice. Each question locks after the first answer, which is what counts toward the score. **Try the questions again** clears just the quiz.

### A note on "block size"

Code.org's lossy image widget calls this slider "sample size". Here it's **block size**, because a bigger number means bigger blocks, a smaller file and a blurrier picture. Elsewhere in the course (sound, for example) more samples means better quality, so "sample size" can point students the wrong way.

### How the AP CSP framework is covered

The page covers the lossy half of learning objective DAT-1.D: lossy compression can shrink data a lot but only lets you rebuild an approximation, it usually shrinks data more than lossless compression, and the choice between them depends on whether quality or size matters more. Question 5 also reviews how the amount of repetition in data decides how much lossless compression can do.

---

## Change the content

All four files are in the `content` folder, written in **YAML** (text with indentation). Three rules cover almost everything:

1. **Indentation matters.** Use spaces, never tabs, and line things up exactly like the lines around them.
2. **Text with a colon followed by a space (`: `) or a `#` needs quotes:** `prompt: "Which is true: A or B?"`
3. Copy an existing block and change it, rather than typing a new one from scratch.

| File | What it holds |
| --- | --- |
| `warm-up.yml` | The example sentences for the squeezer. `note` is optional. |
| `images.yml` | The pictures: menu name, file and credit. |
| `scenarios.yml` | The "Lossless or lossy?" situations. `best` is `lossless` or `lossy`. |
| `quiz.yml` | The questions. Each needs exactly 4 choices, a `why` for every choice, and an `answer` letter. |

If a file has a typo, the page shows a red box at the top naming the file and the line, and the rest of the page keeps working.

### Add a picture

1. On github.com, open the `assets/images` folder and click **Add file → Upload files**. Keep the picture under about 500 pixels on its longest side (bigger ones are shrunk to 480 anyway), and only use pictures that are public domain, CC0, or yours.
2. Open `content/images.yml` and copy a block, changing `title`, `file` (for example `assets/images/my-picture.jpg`) and `credit`.

### Quiz tips

- Start the correct choice's `why` with **Right.** and keep the correct letters mixed up: no letter should be right more than about a third of the time.
- Changing a question's `id` clears students' saved answer to it.

## Publish a change on github.com

1. Open the file on github.com and click the **pencil** (Edit this file).
2. Make the change.
3. Click **Commit changes…**, then **Commit changes** again.
4. Wait a minute or two, then open the live page. If you don't see the change, hard-refresh: **Ctrl+Shift+R** (Windows or Chromebook) or **Cmd+Shift+R** (Mac).

---

## Files

```
index.html               the page
content/                 everything students read  ← edit these
assets/images/           the pictures for the image lab
assets/css/site.css      colors, fonts, layout, light and dark mode
assets/js/lossy.js       the squeezer and the pixelating math
assets/js/app.js         builds the four sections
assets/js/store.js       saving answers in the student's browser (one localStorage key)
assets/fonts/            fonts and their licenses
assets/vendor/           js-yaml (reads the content files) and its license
tools/check.mjs          checks the content files and the math: run `node tools/check.mjs`
```

`tools/check.mjs` checks every content file, confirms each picture file exists, works out the quiz answers that involve math, and makes sure no answer letter is correct more than 35% of the time.

## Credits

- Pictures: cat by Stéfan van der Walt (CC0), espresso by Rachel Michetti (CC0), rocket launch by SpaceX (public domain), Hubble Ultra Deep Field by NASA (public domain), all from the scikit-image sample collection. The eye chart and the beach sunset were made for this page.
- Fonts: [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/) (Braille Institute) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/), under the SIL Open Font License; the licenses are in `assets/fonts/`.
- [js-yaml](https://github.com/nodeca/js-yaml) 4.1.0, MIT License, in `assets/vendor/`.
- The activities follow the ideas of Code.org's CS Principles Unit 1, Lesson 10 (Lossy Compression). The sentences, situations and questions are original; no Code.org code, text or media is used.
