# Biosignals study site

Study notes with animations and tests, one page per signal. EMG, ECG and EEG are ready.
Plain HTML, CSS and JavaScript: nothing to install or build.

## Run it on your computer

The tests are loaded from a file, so open the site through a small local server, not by double-clicking.

```
cd BiosignalStudy
python -m http.server 8000 --protocol HTTP/1.1
```

Then open <http://localhost:8000>. Keep `--protocol HTTP/1.1` (Python 3.11 or newer): without it, the
page sometimes hung while loading in Edge on Windows.

## Publish it on GitHub Pages

The parent folder `code` is already a git repository, so give this folder its own.

1. Create an empty repository on GitHub, for example `biosignals`.
2. In this folder:
   ```
   git init -b main
   git add .
   git status
   git commit -m "EMG study site"
   git remote add origin https://github.com/YOUR-NAME/biosignals.git
   git push -u origin main
   ```
   Before the commit, check in `git status` that nothing from `source/` is listed. The professor's slides
   stay on your computer: `.gitignore` excludes that folder.
3. On GitHub: Settings, Pages, "Deploy from a branch", branch `main`, folder `/ (root)`.

After a minute or so the site is at `https://YOUR-NAME.github.io/biosignals/`. All links are relative, so any
repository name works.

## Where things are

| Path | What it is |
|---|---|
| `index.html` | Home page, one row per signal |
| `emg/index.html` | The EMG notes |
| `emg/generation.js`, `recording.js`, `processing.js` | The EMG figures: sections 1–5, 6–8, 9–10 |
| `ecg/index.html` | The ECG notes |
| `ecg/heart.js`, `electric.js`, `recording.js` | The ECG figures: sections 1–4, 5–7, 8–10 |
| `ecg/pump.html`, `ecg/pump.js` | "The heart as a pump, made simple": section 3 of the ECG notes in pictures |
| `ecg/leads.html`, `ecg/leads.js` | "The leads, made simple": why the wave changes from lead to lead |
| `eeg/index.html` | The EEG notes |
| `eeg/cells.js`, `recording.js`, `processing.js` | The EEG figures: sections 1–5, 6–8, 9–10 |
| `data/emg-questions.json`, `ecg-`, `eeg-` | All questions, one file per signal |
| `assets/css/site.css` | Design. Colors are at the top, for light and dark |
| `assets/js/core.js` | Theme, table of contents, saving |
| `assets/js/anim.js` | Figures: Play, Pause, Step, Restart, sliders, drawing |
| `assets/js/quiz.js` | Tests, scores, review list |
| `assets/js/dsp.js` | Signal math: filters, spectrum, ICA, simulated EMG, ECG and EEG |
| `tests/check.js` | Content checks: `node tests/check.js` |
| `source/` | The lecture slides. Not in git |

## Change a question

Each test in the JSON file has an `id` that matches `<div class="quiz" data-test="...">` on the page.

```json
{ "id": "s1-1", "type": "mc", "topic": "what EMG records",
  "q": "What does EMG record?",
  "options": [
    { "t": "The right answer always comes first here" },
    { "t": "A wrong answer", "why": "Why it is wrong" }
  ],
  "why": "Why the right answer is right",
  "slides": [2], "link": "#s1-voluntary" }
```

- The page shuffles the options, so the right one is always **first in the file**. Use four.
- Open questions use `"type": "open"` with `"model"` (the model answer) and `"points"` (a list to tick)
  instead of `options` and `why`.
- Exam questions also have `"section"`, from which section they come.
- Answers are saved by `id`. If you change a question a lot, give it a new `id`.

Run `node tests/check.js` afterwards.

## Add the next signal

Example: fMRI.

1. Put the slides in `source/`.
2. Copy `ecg/index.html` to `fmri/index.html`. Replace the text, keep the structure: `s1` to `s11`, `exam`,
   `progress`, and the same links in the table of contents. At the bottom, change `bio.ecg.read11` to
   `bio.fmri.read11` and the question file to `../data/fmri-questions.json`.
3. Write the figures in `fmri/*.js`. `Bio.stepper` makes a figure with steps, `Bio.figure` one with sliders or
   buttons. The EMG, ECG and EEG files are examples. A figure needs `<div class="fig" id="...">` with a title and a note on the page.
4. Create `data/fmri-questions.json` with `"signal": "fmri"`. This keeps its scores apart from the others.
5. In the home page `index.html`, turn the fMRI row into a link like the ECG row.
6. In `tests/check.js`, add a line to `SIGNALS`: folder, number of slides, and the slides without content.

Give a new concept one color in `site.css`, in both light and dark, and always add a text label.

## Font

Atkinson Hyperlegible Next, included under the SIL Open Font License (`assets/fonts/LICENSE.txt`).
