# On Track

[![CI/CD](https://github.com/subedinia29/academic-planner/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/subedinia29/academic-planner/actions/workflows/ci-cd.yml)

An interactive visual roadmap of your whole degree. On Track turns a confusing Ohio University degree audit (DARS) into a semester-by-semester plan that you can drag around, and it helps you catch missing requirements.

**[Open On Track](https://subedinia29.github.io/academic-planner/)**

![Semester Board with a starter schedule for a made-up computer science student](docs/semester-board.png)

*Student project. Not an official Ohio University website. Your DARS and your advisor have the final word on your degree.*

## Why I built it

I kept hearing about classmates who missed a prerequisite because the degree audit was hard to read, and some had to stay in school longer because of it. I had always mapped my own classes out visually, so I built an app that does the same for them and updates as they make changes.

**Built with:** JavaScript, Python, PDF.js, Playwright and GitHub Actions. I designed it, directed Claude Code to build it, and checked what it made, catching mistakes such as a graduation rule applied to the wrong students.

## What it does

**Semester Board** (`semester-board.html`)

- Reads your DARS PDF and builds a starter schedule from what you still need, using prerequisites and the semesters each class is usually offered.
- Holds a spot when a requirement lets you choose, so you pick the class.
- Lets you drag classes between semesters, and explains why when a move breaks a prerequisite, clashes with another class, or lands in a semester the class isn't offered.
- Shows prerequisites as arrows, class times in a week view, and suggestions that fit your schedule.
- Estimates tuition for each semester at your class's OHIO Guarantee rate. Hidden until you ask for it.

**DARS Decoder** (`dars-decoder.html`)

- Explains the same audit in plain English: what's done, what's left, and what to watch for.

## Try it

1. Open [On Track](https://subedinia29.github.io/academic-planner/) on a computer.
2. In DARS, run your audit and save it as a PDF. Then click **Import DARS PDF**.

To use it from your own computer instead, download this repository (**Code**, then **Download ZIP**), unzip it, and open `semester-board.html` in Chrome. Keep the `vendor` folder next to the pages.

There is nothing to install.

**No DARS?** Open the [live board](https://subedinia29.github.io/academic-planner/semester-board.html) and press **Try a sample student** to see it filled in for a made-up student.

## Privacy

- Your DARS is read in your browser and is never uploaded.
- Your plan is saved only in that browser. **More**, then **Erase my DARS and plan** removes it.
- The board asks Ohio University's public course site for schedules, sending only subjects and semesters. Fonts load from Google.
- Exported plans contain your name and grades, so keep them private.

## How it works

Both pages are plain HTML, CSS and JavaScript with no framework.

| File | What it's for |
| --- | --- |
| `src/planner.html` | Semester Board: scheduling, prerequisites, drag and drop |
| `src/app.html` | DARS Decoder |
| `src/lines.js`, `src/parse.js` | Turn the PDF into requirements and course history |
| `src/safe.js` | Checks every file and outside answer before it is used |
| `src/sample.js` | The made-up student behind **Try a sample student** |
| `src/tuition-rates.js` | Tuition for each entering class |
| `src/offer.json`, `src/snap.py` | Saved course schedules, and the script that refreshes them |
| `src/build.py` | Builds the two pages from `src` |
| `tests/` | Automated browser tests |

Edit the files in `src`, never the two built pages, then run:

```
python3 src/build.py
```

## Tests and publishing

Every change runs automated tests in a real browser on GitHub Actions: reading a DARS, building a schedule, dragging classes, tuition, and damaged or hostile files. They use only a made-up student. When the tests pass on `main`, the pages are published to GitHub Pages.

To run the tests yourself, with Node.js installed:

```
npm ci
npx playwright install chromium
npm test
```

## Good to know

- Tested mainly with the computer science major so far.
- Tuition rates are typed in by hand for now, for the Athens campus. Update `src/tuition-rates.js` when a new class starts. The build prints a reminder.
- Dragging classes needs a computer, not a phone.

PDF reading uses [PDF.js](https://mozilla.github.io/pdf.js/) by Mozilla ([Apache 2.0 license](vendor/pdfjs-LICENSE.txt)).
