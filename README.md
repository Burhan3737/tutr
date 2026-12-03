<p align="center">
  <img src="docs/screenshots/hero.png" alt="Tutr: an AI tutor that teaches from your own lecture slides, and draws while it explains" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/python-3.12-3776AB?logo=python&logoColor=white" alt="Python 3.12">
  <img src="https://img.shields.io/badge/frontend-vanilla%20JS%2C%20no%20build-F7DF1E?logo=javascript&logoColor=black" alt="Vanilla JavaScript, no build step">
  <img src="https://img.shields.io/badge/AI-Claude%20Agent%20SDK-D97757" alt="Claude Agent SDK">
  <img src="https://img.shields.io/badge/speech-on--device-8A6D3B" alt="On-device speech">
  <img src="https://img.shields.io/badge/e2e%20tests-637%20Playwright-2EAD33?logo=playwright&logoColor=white" alt="637 Playwright tests">
</p>

<p align="center">
  <b>Open your course's slides. Ask about any one of them. Get an answer that cites the slide, draws the idea,<br>
  animates the algorithm, quizzes you on it, and remembers what you got wrong.</b>
</p>

<p align="center">
  <a href="#see-it-work">See it work</a> ·
  <a href="#a-tour">Tour</a> ·
  <a href="#how-its-built">How it's built</a> ·
  <a href="#engineering-highlights">Engineering</a> ·
  <a href="#testing">Testing</a> ·
  <a href="#getting-started">Getting started</a>
</p>

---

## See it work

A student is on slide 29 of MIT 6.0002's graph lecture and asks how depth-first search finds the shortest path
from Boston to Phoenix. The tutor answers next to the slide, redraws the slide's own graph, and animates the
search step by step: the path being explored, the branches it skips, and the shortest path kept so far.

<p align="center">
  <img src="docs/screenshots/demo.gif" alt="Asking the tutor on a real lecture slide: the answer streams in and a 20-step animation of depth-first search plays on the slide's own graph" width="100%">
</p>

> **Everything here is real.** The slides are MIT OpenCourseWare lectures (see [credits](#credits)), prepared by
> the app's own slide pipeline. Every answer, drawing, animation, problem and mark in these screenshots was
> written by the tutor in a live session; none were hand-written (some views were re-shot later in the current
> interface, replaying those saved answers word for word). The tutor even noticed, unprompted, that the last
> line of slide 31 contradicts the trace above it. That's a real typo in the original lecture.

---

## A tour

### Your semester on one screen

Each course is drawn as a silicon wafer, and every lecture deck is a die on it. The colour shows how much of the
deck you've read, a check means you've solved a problem from it, and an ink dot means a review is due today.
A finished course turns gold. The panel shows the next test, the topics it covers, and a one-click study session
sized to what's due.

![Home: two MIT courses as wafers, Quiz 1 in three days, three reviews due](docs/screenshots/home-night.png)

<details>
<summary><b>The course page</b>: topics, decks and exactly what the next quiz covers</summary>
<br>

![Course page for 6.0002 with topics, progress and the quiz scope outlined on the wafer](docs/screenshots/course-night.png)

</details>

### A tutor that draws, and animates

Ask about the slide and the answer streams in beside it. When the answer is a process (a search, a sort, a
recursion, a simulation), the tutor writes a small animation that the app plays, pauses and scrubs, with a
caption for each step.

<table>
  <tr>
    <td width="62%"><img src="docs/screenshots/tutor-night.png" alt="The tutor beside the slide, mid-animation"></td>
    <td width="38%"><img src="docs/screenshots/tutor-animation-night.gif" alt="The animation alone: DFS from Boston to Phoenix, keeping the shortest path found so far"></td>
  </tr>
</table>

Besides animations it draws Mermaid diagrams, custom SVG figures, exact function plots and tables, and typesets
maths with KaTeX. Every claim is cited back to a slide (`[Graphs s27]`), and underlined terms open a short
explanation in a side panel.

### Practice that is actually marked

**Worked example → "Your turn: finish from here"** turns the slide into a new problem: here the tutor invented
a fresh graph, drew it and traced half of the search. The student answers by typing or by adding a **photo of
handwritten working**. On the right, the student fell for the classic trap; the marker finds the exact
misconception (`return path` ends only the current recursive call), finishes the trace, and saves the mistake
for review.

![A generated DFS problem with a drawn graph, and the marked answer explaining the concept gap](docs/screenshots/practice-night.png)

### Mistakes come back until you get them right

Every saved mistake returns on a spaced-repetition schedule (1 → 3 → 7 → 14 → 30 days) as a **new variation**,
so you can't answer it from memory. The same DFS misconception comes back as a museum floor plan.

![A review: the DFS mistake returns as a new problem about a museum's one-way corridors](docs/screenshots/review-problem.png)

### Handwritten cheat sheets, and a voice

<table>
  <tr>
    <td width="40%" valign="top">
      <img src="docs/screenshots/cheat-sheet.png" alt="A one-page handwritten formula sheet for the graph lecture">
    </td>
    <td width="60%" valign="top">
      <p>Ask for a formula sheet and the tutor writes one A4 page in a handwriting font, shrunk to fit and ready
      to print: DFS vs BFS, both code skeletons, the lecture's example graph, and the traps, including the
      slide's own typos.</p>
      <p>Switch answers to <b>Voice</b> and the tutor reads aloud while the sentence being spoken lights up.
      Speech-to-text (Whisper) and the voice (Kokoro) both run on your own machine.</p>
      <img src="docs/screenshots/voice.png" alt="Voice mode: the sentence being read aloud is highlighted">
    </td>
  </tr>
</table>

<details>
<summary><b>Nine study modes</b>, one click each</summary>
<br>

Big picture · Worked example · Explain simply · Grill me · Exam drill · Practice by topic · Quiz prep ·
Before you start · Cheat sheet. Each works on one slide or the whole deck, and an exam drill asks questions in
the format of the course's real assessments.

A new chat opens with the modes laid out as buttons. Once you start talking, they fold away so the conversation
gets the room, and stay one click away behind the **✦ Modes** button just above the Ask box (or type `/` for the
same list, with your own words after the command: `/explain using a bank queue`).

![A worked example on the DFS code slide](docs/screenshots/worked-example.png)

</details>

### Any light you like, on any device

Seventeen built-in themes plus your own, each computed from the design's two base palettes and checked for
readable contrast. The phone layout puts the tutor under the slide, and a phone and a laptop on the same course
stay in sync live.

![The same view in eight themes](docs/screenshots/themes.png)

<p align="center">
  <img src="docs/screenshots/mobile-home-night.png" alt="Home on a phone" width="260">
  &nbsp;&nbsp;&nbsp;
  <img src="docs/screenshots/mobile-tutor-night.png" alt="The tutor and its animation on a phone" width="260">
</p>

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
| Slide preparation | A Claude Code skill that turns lecture PDFs into slide images and faithful transcripts (equations, diagrams, code, handwriting), has an independent agent audit every page against its image, and files each deck under a topic. |
| Storage | Plain files: JSON, Markdown and JPGs in a documented [library format](docs/library-format.md). No database. |
| Testing | Playwright (desktop and mobile), plus Python unit and integration tests. |

---

## Engineering highlights

- **Slides the tutor can trust.** PDF text layers lose equations, diagrams and code, and some are pure garbage
  (the MIT decks above extract as `Op#miza#on`). The slide pipeline transcribes every page visually with parallel
  agents, then a fresh agent audits each page against its image. On the 38-slide graph lecture that found real
  errata in the original slides, including curly quotes that break the code and a wrong final answer.
- **Streaming without a framework.** Answers, problems and marking arrive as Server-Sent Events (status lines,
  text deltas, then done or error). The page renders Markdown, maths and drawings as the text arrives.
- **A small language for animations.** The tutor writes an ` ```anim ` block: a base drawing plus one-line
  changes per step (`step: ny=visited; bos-ny=visited | Boston to New York.`). The app parses it, plays and
  scrubs it, lights up only the parts that changed, and reports bad steps instead of failing.
- **Answers written for the ear as well as the eye.** Each table, formula and drawing carries a hidden spoken
  line. In Voice mode those lines are read aloud in place of the symbols, and the matching part of a drawing
  lights up as it is spoken.
- **Multi-device sync that survives a tunnel.** Cloudflare quick tunnels hold a streamed reply back until it ends,
  so live sync uses long polling instead. The shared Ask-box draft (text and photos), answers in progress and chat
  switches reach every open device as soon as they happen.
- **Two interchangeable model engines.** The same prompts run on the Claude Agent SDK or on a private OpenCode
  server. Each call's timing and cost are logged, and the Usage view adds them up.
- **Computed, accessible themes.** No theme has a hand-written palette. Each is generated in OKLCH from the
  design's Day and Night colours, and every text/background pair is adjusted until it meets WCAG contrast ratios
  (7:1 for body text), so even a custom theme stays readable.
- **Private by default.** Everything stays in a local folder. `me/private/` is never served, and the log records
  timing and cost only, never what you asked.

---

## Testing

The app's behaviour is written down as a **functional specification** of about 380 numbered requirements
([docs/functional-spec/](docs/functional-spec/README.md)). Each end-to-end test's title starts with the IDs of the
requirements it checks, so a failing test points straight at the behaviour that broke.

- **637 Playwright tests in 38 files**, run on desktop and mobile viewports. Each test starts its own server on a
  fresh copy of a library, so tests run in parallel and never share state.
- **A scripted test double replaces the AI and speech models** ([tests/e2e/harness/fake_hub.py](tests/e2e/harness/fake_hub.py)).
  Tests script exact replies (streamed chunks, errors, delays, structured JSON) and check the calls the app made,
  what it showed, and what it wrote to disk.
- **Known defects stay visible.** A test for a known bug is marked as expected to fail, so the suite stays green
  and reports "expected to fail, but passed" as soon as the bug is fixed.
- Python tests cover the library layout, drafts, practice, voice and the slide pipeline's scripts.
  `tests/verify/` compares two versions of the server on copies of the same data.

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

### Add a course

Create `library/<Course>/` with a `course.json` (copy `example-library/Demo-Course/course.json` and edit it) and a
`CLAUDE.md` describing the course: assessments, exam format, allowed aids. Put its PDFs in `sources/Week1/`,
`sources/practice/` (homework, practice exams) and `sources/textbooks/`.

### Add slides

Run Claude Code in `library/` and ask it to prepare the new slides ("prepare week 3"). That runs the
`preparing-slides` skill:

1. **Add:** each PDF becomes a deck within seconds (slide images, a rough transcript from the PDF's text layer,
   and a `deck.json`). It appears in the app straight away, with no restart.
2. **Prepare:** Claude reads each slide visually, writes a faithful transcript (equations, diagrams, code,
   handwriting), has it audited page by page, and files the deck under a topic.

Textbook PDFs are turned into searchable text the same way. See
[`.claude/skills/preparing-slides/SKILL.md`](.claude/skills/preparing-slides/SKILL.md).

### Your files

Everything in `library/<Course>/me/` is yours:

- `progress.md`: deadlines and which weeks each test covers;
- `notes/`: your own writing, shown in the app;
- `private/`: never shown in the app (keep answer keys here; it is not meant for secrets);
- the app's own data: saved mistakes, chats, practice records, and the tutor's notes about you.

The full format is in [docs/library-format.md](docs/library-format.md). Themes are under **⋯ → Theme**; the design,
*Yellow Room*, is described in [docs/design/](docs/design/DESIGN.md).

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
docs/                  functional spec, library format, design, screenshots
tests/                 Python tests, Playwright e2e suite, verification tools
```

Git leaves out everything that belongs to one user or one machine: `library/` (your courses and progress),
`config.json`, `.cache/` (speech models, logs) and `__pycache__/`.

---

## Credits

The lecture slides shown in the screenshots are from **MIT OpenCourseWare**, used under
[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/):

- *6.0002 Introduction to Computational Thinking and Data Science*, Fall 2016, Prof. Eric Grimson,
  Prof. John Guttag and Dr. Ana Bell. [ocw.mit.edu](https://ocw.mit.edu/courses/6-0002-introduction-to-computational-thinking-and-data-science-fall-2016/)
- *6.0001 Introduction to Computer Science and Programming in Python*, Fall 2016, Dr. Ana Bell.
  [ocw.mit.edu](https://ocw.mit.edu/courses/6-0001-introduction-to-computer-science-and-programming-in-python-fall-2016/)

The screenshots that contain these slides are shared under the same licence. MIT is not affiliated with this
project and does not endorse it. The slide PDFs themselves are not part of this repository.
