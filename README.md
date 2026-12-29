# Biosignals study site

Study notes with animations and tests, one page per lecture: EMG, ECG, EEG, MRI (with fMRI)
and connectivity (brain networks).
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
| `index.html` | Home page, one row per lecture |
| `emg/index.html` | The EMG notes |
| `emg/generation.js`, `recording.js`, `processing.js` | The EMG figures: sections 1–5, 6–8, 9–10 |
| `ecg/index.html` | The ECG notes |
| `ecg/heart.js`, `electric.js`, `recording.js` | The ECG figures: sections 1–4, 5–7, 8–10 |
| `ecg/pump.html`, `ecg/pump.js` | "The heart as a pump, made simple": section 3 of the ECG notes in pictures |
| `ecg/leads.html`, `ecg/leads.js` | "The leads, made simple": why the wave changes from lead to lead |
| `eeg/index.html` | The EEG notes |
| `eeg/cells.js`, `recording.js`, `processing.js` | The EEG figures: sections 1–5, 6–8, 9–10 |
| `mri/index.html` | The MRI notes: MRI first, then fMRI |
| `mri/physics.js`, `image.js`, `fmri.js` | The MRI figures |
| `connectivity/index.html` | The connectivity and brain network notes |
| `connectivity/signals.js`, `networks.js` | The connectivity figures: sections 1–6, 7–10 |
| `data/emg-questions.json`, `ecg-`, `eeg-`, `mri-`, `connectivity-` | All questions, one file per lecture |
| `assets/css/site.css` | Design. Colors are at the top, for light and dark |
| `assets/js/core.js` | Theme, table of contents, saving |
| `assets/js/anim.js` | Figures: Play, Pause, Step, Restart, sliders, drawing |
| `assets/js/quiz.js` | Tests, scores, review list |
| `assets/js/exercises.js` | The exam-style exercises, with new numbers each time |
| `assets/js/practice.js` | Shows and marks them: the part "Exam practice" on each page |
| `assets/js/pictures.js` | The drawings in the exercises |
| `assets/js/exercises-more.js` | Exercises for the lectures without a page (introduction, signal processing, machine learning), and the plan of the mock tests |
| `mock/index.html`, `mock/mock.js` | The mock tests: timer, marking, results |
| `mock/more.html` | Practice for the lectures without a page |
| `assets/js/dsp.js` | Signal math: filters, spectrum, ICA, simulated signals, MRI, connectivity, networks |
| `tests/check.js` | Content checks: `node tests/check.js` |
| `source/` | The lecture slides. Not in git |

The boxes "Asked last year" (class `asked`) follow what one former student remembers from the exam. It is not an official list.
The orange boxes "Similar to last year" (class `near`) are our guess: parts close to a question that was asked. Put the label
`tag-asked` or `tag-near` in the `<h3>` of such a part. Test questions that link to it then get their label by themselves.
Exercises get it from the lists of ids in `exercises.js` and `exercises-more.js`.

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
- `"asked": true` marks a question with "Asked last year". Only these may have an empty list of `slides`.
- `"fig"` is an optional picture above the answers, written as SVG. Give it an `aria-label`.
- Answers are saved by `id`. If you change a question a lot, give it a new `id`.

Run `node tests/check.js` afterwards.

## Change an exercise

The exercises are in `assets/js/exercises.js`. Each `add(...)` has: lecture, id, title, kind, asked last year or not,
link to the notes, slides, and a function that makes the question, the answers and the solution from random numbers.
The kinds of answers are explained at the top of the file. `d` holds the given numbers. If an exercise has number
fields, add a second calculation of them to `SOLVE` in `tests/check.js`; the check compares both for 400 versions.

`exercises-more.js` works in the same way, but with `src` (where it is in the slides) instead of the link and the slides.
The mock tests are at the end of that file: `TYPES` has the question types of last year with their points, `TESTS` the
exercises of each test, one for each type and in the same order. For a new test, add a line to `TESTS`.
Results are saved in the browser: `bio.practice.v1` and `bio.mock.v1`.

## Add another page

Example: a page called `next`.

1. Put the slides in `source/`.
2. Copy `ecg/index.html` to `next/index.html`. Replace the text, keep the structure: `s1` to `s11`, `exam`,
   `progress`, and the same links in the table of contents. At the bottom, change `bio.ecg.read11` to
   `bio.next.read11` and the question file to `../data/next-questions.json`.
3. Write the figures in `next/*.js`. `Bio.stepper` makes a figure with steps, `Bio.figure` one with sliders or
   buttons. The files of the other pages are examples. A figure needs `<div class="fig" id="...">` with a title and a note on the page.
4. Create `data/next-questions.json` with `"signal": "next"`. This keeps its scores apart from the others.
   For exam practice, add exercises for `next` in `exercises.js`, and its name to `names`.
5. In the home page `index.html`, add a row like the others.
6. In `tests/check.js`, add a line to `SIGNALS`: folder, number of slides, and the slides without content.

Give a new concept one color in `site.css`, in both light and dark, and always add a text label.

## Font

Atkinson Hyperlegible Next, included under the SIL Open Font License (`assets/fonts/LICENSE.txt`).
