# Tutr

**An AI study companion that runs on your own computer and teaches from your own lecture slides.**

Open a course's slides in the browser and study them with a tutor that explains each slide, works through
examples, draws diagrams and step-by-step animations, quizzes you, marks your handwritten answers from a photo,
and brings your mistakes back on a spaced-repetition schedule until you get them right. You can type or talk to it.
Speech recognition and the tutor's voice both run on your machine.

![Python 3.12](https://img.shields.io/badge/python-3.12-3776AB?logo=python&logoColor=white)
![JavaScript](https://img.shields.io/badge/frontend-vanilla%20JS-F7DF1E?logo=javascript&logoColor=black)
![Claude Agent SDK](https://img.shields.io/badge/AI-Claude%20Agent%20SDK-D97757)
![Playwright](https://img.shields.io/badge/e2e%20tests-633%20Playwright-2EAD33?logo=playwright&logoColor=white)
![Platform](https://img.shields.io/badge/runs-locally-555)

![The tutor explaining a slide on depth-first search, with a step-by-step animation of the algorithm](docs/screenshots/tutor.png)

> The screenshots use a made-up demo course (*ALG-201 Algorithms and Data Structures*) and scripted tutor answers,
> so they can be reproduced without a model. Everything shown is the real app.

---

## Contents

- [What it does](#what-it-does)
- [A tour](#a-tour)
- [How it's built](#how-its-built)
- [Engineering highlights](#engineering-highlights)
- [Testing](#testing)
- [Getting started](#getting-started)
- [Using it](#using-it)
- [Repository layout](#repository-layout)

---

## What it does

| | |
|---|---|
| **Teaches from your material** | The tutor answers from your course's slides, cites them (`[DFS-1 s3]`), and searches your textbooks and notes when the slides are thin. |
| **Nine study modes, one click each** | Big picture · Worked example · Explain simply · Grill me · Exam drill · Practice by topic · Quiz prep · Before you start · Cheat sheet. Each works on one slide or the whole deck. |
| **Draws while it explains** | Mermaid diagrams, custom SVG drawings, exact function plots, handwritten A4 cheat sheets, and **running visualizations**: an algorithm traced step by step on a diagram, with a caption for each step. |
| **Practice and marking** | Generates exam-style problems from a slide, gives hints one at a time, and marks typed working or a **photo of handwritten work**, saying exactly where it went wrong. |
| **Spaced repetition** | Every mistake becomes a review item that comes back after 1 → 3 → 7 → 14 → 30 days. A hint or a miss sends it back to the start. |
| **Knows what's next** | Reads your deadlines, shows the next test, what it covers, how much of it you've read, and builds a short study session from that. |
| **Voice** | Ask out loud and hear the answer. Speech-to-text (Whisper) and text-to-speech (Kokoro) run on your machine. Tables, formulas and drawings are explained aloud, not read out symbol by symbol. |
| **Phone and laptop together** | Open it on your phone over Wi-Fi (QR code) or from anywhere through a Cloudflare link. Devices with the same course open stay in sync live, even an Ask-box draft that is half typed. |
| **Remembers you** | Keeps notes on how you learn and what you struggle with, which you can read and edit. |

---

## A tour

### Your semester at a glance

Each course is drawn as a silicon wafer, and each lecture deck is a die on it. A die's colour shows how much of
that deck you've read, a check means you solved a problem from it, and an ink dot means a review is due today.
The panel shows the next test, the topics it covers and a one-click study session.

![Home screen: the course wafer, the next quiz in 3 days and the reviews due today](docs/screenshots/home.png)

### The course page

Topics, decks and practice material in lecture order, with your progress through each one. A dashed outline marks
exactly what the next quiz covers.

![Course page listing topics and decks with progress](docs/screenshots/course.png)

### The tutor, with running visualizations

Ask about the slide and the answer streams in beside it. When the answer is a process, such as an algorithm or
an algebraic derivation, the tutor writes a small animation that the app plays step by step. You can pause it,
scrub through it, or have each caption read aloud.

<p align="center">
  <img src="docs/screenshots/tutor-animation.gif" alt="A depth-first search animation playing step by step: vertices are discovered, finished, and a back edge is found" width="460">
</p>

### Practice, marked with feedback

"Try one" turns the slide into an exam-style problem. You answer by typing or by adding a photo of your paper. The
marker separates what you got right from what you got wrong, and every mistake is saved for review.

![A practice problem on DFS, marked: the times are right but the edge was misclassified](docs/screenshots/practice.png)

### Reviews that come back until you get them right

Saved mistakes return as fresh variations of the original problem. Answer one cleanly and its ink dot comes off the
wafer.

![A review: a master theorem problem answered correctly](docs/screenshots/review.png)

### Day or night, desktop or phone

There are seventeen built-in themes plus a custom theme builder. Every theme is computed from the design's two base
palettes and checked for readable contrast. The layout adapts to phones, where the tutor slides up under the slide.

![The same tutor view in the Night theme](docs/screenshots/tutor-night.png)

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/mobile-home.png" alt="Home screen on a phone" width="300"></td>
    <td align="center"><img src="docs/screenshots/mobile-tutor.png" alt="The tutor and its animation on a phone" width="300"></td>
  </tr>
  <tr>
    <td align="center"><sub>Home on a phone</sub></td>
    <td align="center"><sub>The tutor on a phone</sub></td>
  </tr>
</table>

---

## How it's built

```mermaid
flowchart LR
    subgraph Browser["Browser (desktop or phone)"]
        UI["Vanilla JS app<br/>Markdown · KaTeX · Mermaid<br/>SVG animations · themes"]
    end

    subgraph Server["Python server (server.py)"]
        API["HTTP API<br/>SSE streaming · long-poll sync"]
        Tutor["tutor.py<br/>prompts, modes, marking"]
        Lib["library.py · state.py<br/>courses, decks, reviews"]
        Voice["voice.py · dictation.py<br/>Whisper STT · Kokoro TTS"]
    end

    subgraph Engines["Model engines"]
        SDK["Claude Agent SDK<br/>(Claude Code login)"]
        OC["OpenCode<br/>(optional)"]
    end

    Files[("Study library on disk<br/>slides · transcripts · notes<br/>progress · chats · reviews")]
    Skill["preparing-slides skill<br/>(Claude Code)"]

    UI <--> API
    API --> Tutor
    API --> Lib
    API --> Voice
    Tutor --> SDK
    Tutor --> OC
    Lib <--> Files
    Tutor -. reads .-> Files
    Skill -- "PDF → slide images + transcripts" --> Files
```

| Layer | Technology |
|---|---|
| Server | Python 3.12 standard library (`http.server` with threads). No web framework. |
| Frontend | Plain JavaScript, HTML and CSS. No build step or bundler. Vendored KaTeX, marked and Mermaid. |
| AI | [Claude Agent SDK](https://github.com/anthropics/claude-agent-sdk-python) using the local Claude Code login, so there is no API key to manage. Optional [OpenCode](https://opencode.ai) engine for other models. |
| Speech | [faster-whisper](https://github.com/SYSTRAN/faster-whisper) (small.en) for speech-to-text and [Kokoro ONNX](https://github.com/thewh1teagle/kokoro-onnx) for the voice. Both run on your machine. |
| Slide preparation | A Claude Code skill that turns lecture PDFs into slide images and faithful transcripts (equations, diagrams, handwriting), checks its own transcription, and files each deck under a topic. |
| Storage | Plain files: JSON, Markdown and JPGs in a documented [library format](docs/library-format.md). No database. |
| Testing | Playwright (desktop and mobile), plus Python unit and integration tests. |

---

## Engineering highlights

- **Streaming without a framework.** Tutor answers, practice problems and marking are sent as Server-Sent
  Events: status lines, text deltas, then done or error. The page renders Markdown, maths and drawings as the
  text arrives.
- **Multi-device sync that survives a tunnel.** Cloudflare quick tunnels hold a streamed reply back until it ends,
  so live sync uses long polling instead. Each request is answered as soon as something changes: the shared
  Ask-box draft (text and photos), tutor turns in progress, and chat switches.
- **A small language for animations.** The tutor writes an ` ```anim ` block: a base drawing plus one-line changes
  per step (`step: b=visited; b.text="2/–" | Go to B: time 2.`). The app parses it, keeps the steps consistent,
  plays and scrubs it, highlights only the parts that changed, and reports bad changes instead of failing.
- **Answers written for the ear as well as the eye.** Each table, formula and drawing carries a hidden spoken line.
  In voice mode those lines are read aloud in place of the symbols, and the matching part of the drawing lights up
  as it is spoken.
- **Two interchangeable model engines.** The same prompts run on the Claude Agent SDK or on a private OpenCode
  server. Each call's timing and cost are logged, and the Usage view adds them up.
- **Computed, accessible themes.** No theme has a hand-written palette. Each one is generated in OKLCH from the
  design's Day and Night colours, and every text/background pair is adjusted until it meets WCAG contrast ratios
  (7:1 for body text), so even a custom theme stays readable.
- **Private by default.** Everything stays in a local folder. `me/private/` is never served, and the log records
  timing and cost only, never what you asked.

---

## Testing

The app's behaviour is written down as a **functional specification** of about 380 numbered requirements
([docs/functional-spec/](docs/functional-spec/README.md)). Each end-to-end test's title starts with the IDs of the
requirements it checks, so a failing test points straight at the behaviour that broke.

- **633 Playwright tests in 38 files**, run on desktop and mobile viewports. Each test starts its own server on a
  fresh copy of a library, so tests run in parallel and never share state.
- **A scripted test double replaces the AI and speech models** ([tests/e2e/harness/fake_hub.py](tests/e2e/harness/fake_hub.py)).
  Tests script exact replies (streamed chunks, errors, delays, structured JSON) and check the calls the app
  made, what it showed, and what it wrote to disk.
- **Known defects stay visible.** A test for a known bug is marked as expected to fail, so the suite stays green
  and reports "expected to fail, but passed" as soon as the bug is fixed.
- Python tests cover the library layout, drafts, practice and voice. `tests/verify/` compares two versions of the
  server on copies of the same data.

```bash
cd tests/e2e
npm install
npx playwright test             # the whole suite, desktop + mobile
npx playwright test specs/02-tutor
```

---

## Getting started

### Requirements

- **Python 3.12**
- **[Claude Code](https://claude.com/claude-code), signed in.** The tutor uses that login through the Claude Agent
  SDK, so there is no API key to set up.
- **Windows 11** for the one-click launcher (`start.bat`). The Python code itself is not Windows-specific.
- Optional: the `opencode` CLI on `PATH` to use OpenCode models, `cloudflared` for the "anywhere" link, and
  Node.js 22 to run the end-to-end tests.

### Run it

```bash
git clone https://github.com/Burhan3737/tutr.git
cd tutr
start.bat
```

On the first run, `start.bat`:

1. copies `example-library/` to `library/` (your own study library, which git ignores) and puts the
   `preparing-slides` skill in `library/.claude/skills/`;
2. installs the Python packages in `requirements.txt`;
3. asks how to open the app: **this computer only**, **your phone on the same Wi-Fi** (Tutr shows a QR code), or
   **anywhere** through a Cloudflare link.

The browser opens on the example course (`Demo-Course`). Try it, then delete it or replace it with your own.

On other systems, or to skip the menu:

```bash
pip install -r requirements.txt
python server.py --open          # this computer only, http://127.0.0.1:8765
python server.py --lan --open    # plus phones on the same network
python server.py --tunnel --open # plus anywhere, through a Cloudflare quick tunnel
```

To keep your library somewhere else, put `{"library": "D:/study"}` in `config.json` at the repo root (a relative
path is relative to the repo), or set the `STUDY_HUB_ROOT` environment variable, which takes priority. Then copy
`example-library/CLAUDE.md` and `.claude/skills/preparing-slides/` into it if you want to work there with
Claude Code.

---

## Using it

### Add a course

Create `library/<Course>/` with a `course.json` (copy `example-library/Demo-Course/course.json` and edit it) and a
`CLAUDE.md` describing the course: assessments, exam format, allowed aids. Put its PDFs in `sources/Week1/`,
`sources/practice/` (homework, practice exams) and `sources/textbooks/`.

### Add slides

Run Claude Code in `library/` and ask it to prepare the new slides ("prepare week 3"). That runs the
`preparing-slides` skill:

1. **Add:** each PDF becomes a deck within seconds (slide images, a rough transcript from the PDF's text layer,
   and a `deck.json`). It appears in the app straight away, with no restart.
2. **Prepare:** Claude reads each slide visually, writes a faithful transcript (equations, diagrams,
   handwriting), checks it, and files the deck under a topic.

Textbook PDFs are turned into searchable text the same way. See
[`.claude/skills/preparing-slides/SKILL.md`](.claude/skills/preparing-slides/SKILL.md).

### Your files

Everything in `library/<Course>/me/` is yours:

- `progress.md`: deadlines and which weeks each test covers;
- `notes/`: your own writing, shown in the app;
- `private/`: never shown in the app (keep answer keys here; it is not meant for secrets);
- the app's own data: saved mistakes, chats, practice records, and the tutor's notes about you.

The full format is in [docs/library-format.md](docs/library-format.md).

### Themes

Open **⋯ → Theme** to choose Auto (follows the system's light or dark setting), one of seventeen named themes, or
your own: light or dark, any of twelve room colours, eleven lamp colours and three contrast levels. The choice is
saved per browser, so a phone and a laptop can use different themes. The design is called *Yellow Room*; how it
was designed and built is in [docs/design/](docs/design/DESIGN.md).

---

## Repository layout

```
server.py              HTTP server, API, SSE streaming, live sync
tutor.py               the tutor: prompts, study modes, practice, marking, drills, memory
engine.py              Claude Agent SDK engine
opencode_engine.py     OpenCode engine
library.py, state.py   courses, decks, deadlines; progress and the review schedule
voice.py, dictation.py local speech-to-text and text-to-speech
drafts.py              the shared Ask-box draft across devices
static/                the web app (vanilla JS, CSS, vendored KaTeX / marked / Mermaid)
example-library/       a starter library with one demo course
.claude/skills/        the preparing-slides skill
docs/                  functional spec, library format, design
tests/                 Python tests, Playwright e2e suite, verification tools
```

Git leaves out everything that belongs to one user or one machine: `library/` (your courses and progress),
`config.json`, `.cache/` (speech models, logs) and `__pycache__/`.
