# SEGNO: the design plan

**Display name:** Segno. **Slug:** `segno`. **Folder:** `designs/segno/`.
**Tagline:** "Your semester as a score: every exam a fermata, every mistake a repeat."

This plan is written so that a builder who has never spoken to the designer can build SEGNO exactly.

**Read with it:**
- the mockups in `.agentTempWork/redesign/time/mockups/`. Their CSS and JS are written to be lifted: `segno.css`,
  `segno-viewer.css`, `segno.js` (the notation engine), `parts.js`, `voice.js`;
- the rendered shots in `.agentTempWork/redesign/time/shots/`;
- the binding guard rails in `.agentTempWork/redesign/review/r1b-guardrails.md` (SEGNO's rules are summarised in §2 and
  §11.6).

Where this plan and a mockup differ, this plan wins.

---

## 0. The mockups: which file shows which screen

`shoot.mjs` names each shot `<name>-desktop.png`, `-desktop-dark.png`, `-phone.png` and `-phone-dark.png`. Desktop is
1440 × 900; phone is a Pixel 7, 412 px wide.

| Mockup (in `mockups/`) | Shots (in `shots/`) | Shows |
|---|---|---|
| `home.html` | `home-*` (full page) | Home on the night before the quiz: the three tested lines, tonight's programme, and the full score (ECON 101 Quiz 2 tomorrow, CS 201 Exam 1 in 8 days, MATH 210 Final ~23 days with scope assumed). On the phone, the lead course's stave plus compact parts. |
| `course.html` | `course-*` (full page) | The ECON 101 rehearsal plan: header, the course's own stave, actions with segno and *a full run*, sections A–D plus "Not sorted yet", deck passages with mini-staves (repeat signs where a review is due), Practice as études, notes lines. |
| `viewer.html` | `viewer-*` | The viewer with the tutor open on the lab's complete supply-and-demand answer, scrolled to its top: rehearsal letter, Bodoni heading, KaTeX, the drawing with its cue notes. |
| `viewer.html#bottom` | `viewer-bottom-*` | The same answer scrolled to its end: the table, the real plot (from `visuals.js`), the hidden answer ("tacet · tap to show"), the details block, and the answer tools with the what-next links. |
| `viewer.html#w300` | `viewer-300-*` | The tutor panel at its 300 px minimum (container-query compaction). |
| `viewer.html#voice=4` | `viewer-voice4-*` | Voice mode, 9.2 s. A spoken-only line is set as **underlay** under the slide ("spoken only · not in the text"); the drawing is up with its parts *tacet*; a slur sits over the drawing block. |
| `viewer.html#voice=5` | `viewer-voice5-*` | Voice mode, 12.0 s. "The demand curve slopes down while supply slopes up." is underlay with a slur, and slurred in the thread. Demand and supply have **entered** with cue notes 1 and 2 and accents. |
| `viewer.html#voice=6` | `viewer-voice6-*` | Voice mode, 14.9 s. The equilibrium and price line enter (cue notes 3 and 4, accents); demand and supply fall back to .38 opacity; the voice row shows Speaking…, ■ Stop, Voice and Speed. On the phone: the underlay under the slide, the tutor below. |
| `practice.html` | `practice-*` | Practice marked wrong: the thumbnail with its barlines, the problem, the working, Hint 1 as a performance marking, the verdict, the accented mistake chip, the feedback, the saved line under a repeat sign, the **return rhythm**, and Try another. |

The phone viewer with the tutor open is in `viewer-phone*.png` and `viewer-voice6-phone*.png`.

Every other screen has no mockup and is specified in §4 precisely enough to build. It uses only the components that the
mockups do show.

---

## 1. Essence and the world

**Essence.** The semester engraved as a performance score:
- each course is a stave running to its exam's fermata, one bar per evening;
- every saved mistake is a repeat that comes back;
- a segno 𝄋 marks wherever you left off;
- the tutor is the coach inside the score.

Music notation is the oldest exact information design for time. A player knows at a glance:
- where they are (bar numbers, rehearsal letters);
- what comes back (repeats);
- where to jump (*dal segno*, coda);
- what to wait for (rests, *tacet*);
- when to come in (cue notes);
- how near the climax is (a hairpin opening toward it);
- where everything holds (the fermata).

SEGNO uses only signs whose meaning matches Tutr exactly. It is a **performance score, not an edition**: no title pages,
catalogues, footnotes or back matter. It is the part on the stand while you play.

**The world in one look.**
- Heather stock (never white) and plum performance ink, flat colour everywhere.
- Bodoni Moda for big words: course codes, exam names, rehearsal letters, the "Tutor" heading.
- Literata for everything read; Bravura's signs, subset as "Segno Glyphs".
- Hairline staves, black noteheads.
- One coloured ink, used only for the signs, the current position, links, the slur and the downbeat (the primary
  button).

**What only SEGNO does.**
1. **Home is a full score of the semester.** The days to each exam are bars; the work left is engraved across them as a
   plan, one deck an evening; tonight's mistakes stand between repeat signs.
2. **The spoken line is underlay.** In Voice mode the sentence being heard is set under the slide like words under a
   vocal line, including the spoken-only lines that never appear in the text. The eyes stay on the slide.
3. **Drawing parts enter like instruments.** They wait *tacet*, enter whole on the beat when named, and leave a cue note
   in the margin: a record of how the drawing was built.
4. **The review rule is drawn as a rhythm.** Five notes at 1 · 3 · 7 · 14 · 30 days, then the mistake retires.

**The emotional arc:**
- pressure: the fermata ahead, the hairpin;
- structure: bars, rehearsal letters, tonight's programme;
- understanding: the coach, the underlay, the entries;
- confidence: repeats that stop repeating.

---

## 2. The laws of the world

1. **Every sign carries its word.** No glyph appears without a visible plain-language word near it or a legend line on
   the same screen ("tonight", "3×", "6 evenings", "run", "retires", "the exam"). A non-musician never has to decode.
2. **Time runs left to right, and a bar is a unit of time.** On home a bar is one evening; in a deck a bar is one
   slide; in a session a bar is one movement. Nothing else is drawn as bars.
3. **One coloured ink.** Performance ink marks only:
   - the signs that mean "now" or "this one" (the current notehead with its accent, tonight's bar number, the segno);
   - links, the slur and the primary action.

   Everything else is near-neutral ink on heather. Flat colour: no gradients, glows, shadows or translucent washes.
4. **The slide is sacred.** It is shown faithfully; the only frame is two barlines, one at each side. Dark mode dims it
   uniformly to 0.86 (the glare plan, §5.6); nothing ever overlays it.
5. **In tempo.** Every duration is a note value at ♩ = 96 (§6). Pages and panels never bounce. Reading text never moves.
6. **What returns is a repeat.** Due reviews are repeat signs with a count ("3×"). Saved mistakes show the return
   rhythm. A clean review closes its repeat.
7. **Truth from data.** Every sign is computed from what the API returns, or from the page's own storage (§8). No sign
   implies a review step, a future due date, a hinted solve after a reload, or a mistake that isn't due today.

---

## 3. Spatial model and navigation

SEGNO reads left to right, like music, and nothing in it is stacked in depth.

**Home is the full score.** It shows the three tested lines (next-test line, **Start session · CODE**, review line) and,
beside them, tonight's programme. Below them is the **system**:
- one horizontal stave per course, stacked and bracketed;
- the course name at the left as its instrument name;
- the deck states as note values in the "key signature" zone;
- the bars of the days to the exam, aligned vertically across all staves, so a column is one evening for every course.

On the phone the lead course is the full stave and the others are compact parts.

**The course page is the rehearsal plan:**
- the course's header and its own stave;
- the actions;
- the topics as rehearsal sections (boxed letters A, B, C…);
- each deck a passage with its mini-stave (bars = slides), then the practice decks as études, then the notes lines.

**The viewer is a bar of the score:**
- the slide stands between two barlines, with its bar number and the topic's rehearsal letter above;
- "ca. N′ left in this deck" sits at the top right, like a tempo marking;
- at the stage's foot is the **stave strip** (one bar per slide), the counter and Text;
- the side arrows are page turns;
- in Voice mode the underlay sits under the slide.

**The tutor is the coach inside the score.** It is a panel at the right of the stage, separated by a **repeat
barline** (thin line, thick line, and two dots that make the grip). Its answers open with rehearsal letters. Status
lines read as tempo markings. Your questions are right-aligned italic entries.

**Transitions.** All durations are note values at ♩ = 96 (§6).

| Move | Treatment |
|---|---|
| Deeper (home → course → deck → notes) | the new `#main` content enters 24 px from the right with opacity 0 → 1, 156 ms *legato* |
| Back (Back button, breadcrumb up, Home) | enters 24 px from the left, 156 ms *legato* |
| Between slides | none: the slide image swaps instantly. The current notehead jumps to its bar; the bar number and counter change on the same frame. |
| Between decks of the same course | the stage only: slide and strip cut, the panel stays (NAV-053) |
| Tutor open / close | panel width 0 ↔ its width, 156 ms *legato*; the stage reflows |
| Sidebar (desktop) | pushes `main`: width 0 → 280 px, 156 ms *legato* |
| Sidebar (phone) | slides over from the left, 156 ms *legato*; `#nav-scrim` fades to 40 % in 156 ms |
| Text panel (desktop) | rises from the foot of the stage, height 0 → 40 %, 156 ms *legato* |
| Text panel (phone) | a bottom sheet at 70 % of the viewport, translateY 100 % → 0 in 312 ms *legato* |
| Menus, dialogs, search | opacity 0 → 1 in 78 ms *staccato* (dialogs 156 ms); never scale or slide |

The direction of a page entry is decided by route depth: home 0, course 1, notes / reviews / chat 2, deck 2.

---

## 4. Every screen and state

**Conventions.**
- "Ink" is `--ink`; "ink-2" is secondary; "accent" is the performance ink.
- Sizes are CSS px at desktop.
- Tested words are in **bold quotes** and must be character-exact.
- Phone means ≤ 760 px.

### 4.1 Chrome

**Header (`header.top`).**
- 56 px tall on `--ground`, with a 1 px `--staff` bottom rule.
- From left to right:
  - the sidebar toggle (44 × 44, the **system bracket** icon: a solid 4.5 px bar with hooks, plus three 1.4 px rules);
  - the brand "Tutr" (Bodoni Moda 700, 23 px; link name **"Tutr home"**; hidden on phones);
  - a 1 px `--staff` vertical rule;
  - the breadcrumbs (Literata 14 px, ink-2; separators `›` in `--staff`; the last crumb in ink, weight 500);
  - search (the **half-note magnifier**: a solid hollow oval notehead tilted −24°, with a solid stem);
  - ⋯ (three staccato dots).
- On the phone, the breadcrumbs scroll sideways (`overflow-x: auto`, scrollbar hidden); the icons never overlap them.
- In a session, the breadcrumbs read **"Session · ECON 101"**, and an **"End session"** text button (Literata 14,
  ink-2) sits before the search icon.

**Session bar (`#session-bar`, above the header, only during a session).**
- A full-width stave of five bars (staff gap 5 px). Above each bar is its numeral I–V (italic 13 px); inside it, a
  glyph; to its right, the label (Literata 13 px).
- A done bar holds a black notehead and its label in ink.
- The current bar holds a performance-ink notehead with an accent (>) above it, and its label in accent, weight 600.
- A bar still to come holds a whole rest, with its label in ink-2.
- The final barline closes bar V.
- Each bar is the tested button (name **"Session step n: Label"**, `aria-current="step"` on the current one, classes
  `.done` / `.current`), and the whole bar is clickable.
- The word *attacca* (italic 13 px, ink-2) sits once at the far left. Durations from tonight's programme sit right-aligned
  in each bar (italic 13 px).
- **The breath mark.** When `Date.now() - session.started` reaches 80 minutes:
  - a breath-mark glyph (U+E4CE) in accent appears after the current bar, with the words "Take ten" (italic 13 px,
    accent) as a small button;
  - clicking it stores `session.breathAt = Date.now()` and hides it for another 80 minutes.

  It never blocks anything and never moves. Checked once a minute.

**The topics sidebar (`aside#sidenav`, `complementary` "Topics").**
- Background `--panel`, width 280 px, a 1 px `--staff` right rule. It pushes `main` on desktop.
- On the phone it is fixed over the page at `min(320px, 86vw)` with `#nav-scrim` (`rgba` of `--ink` at 40 %: a scrim is
  a dimming layer, not a wash on content) and always starts closed.
- Contents:
  - the course switcher (codes, alphabetical; the current one in accent, weight 600);
  - the course link (code in Bodoni 20, title in italic 13);
  - topics as `details` groups. Each group's summary: a boxed rehearsal letter (24 px box, Bodoni 20), the name
    (Literata 15, weight 600), "solved/total" (13 px, tabular);
  - deck links: a state note-value glyph (§5.5), "TAG", the title, "W1" chip;
  - the **Practice** group.
- The **open deck** gets:
  - a mini-stave the width of the sidebar (bars = slides, the same builder as the course page's);
  - under it, its slide list `.sn-slide` rows: an italic bar number then the slide title.

  The current row (`.here`) has its number and title in accent, with an accent notehead before it. Other rows carry no
  mark (no per-row points: Lemma owns vertical per-slide marks).

**Search (`#search`, dialog "Search all slides").**
- A centred sheet 640 px wide at the top 12 % of the viewport, on `--panel`, with a 1 px `--staff` border. The page
  behind is scrimmed (`--ink` at 30 %).
- The input is Literata 18 px on a 1.3 px ink-2 bottom rule, placeholder **"Search all slides"**.
- Results (`#search-results a`), each a row:
  - a boxed rehearsal letter for the topic, aria-hidden (none for Practice);
  - the tested meta line `CODE · Topic · TAG sN` (13 px, ink-2);
  - the snippet (15 px).
- The highlighted result (`.sel`) shows a 3 px ink left rule and an accent notehead before the meta.
- No hits: **"Nothing matches "…"."** in italic.
- Fix `search-escape`: Escape in the box closes only the search (§11.5).

**⋯ menu (`#menu`, role `menu`).**
- A 280 px card on `--panel`, 1 px `--staff` border, no shadow, rows 44 px tall.
- Items in tested order: **History**, **Model** (`select`), **Stick to slides** + code, **Show words while dictating**,
  **Open on your phone** (when present), **Usage** + summary (13 px tabular, ink-2).
- Checkboxes are drawn as a 16 px square with a 1.3 px ink border, filled with a black notehead when checked.

**Dialogs (`dialog.dlg`).**
- `--panel`, 1 px `--staff` border, no rounding, 560 px wide (History and Usage 680 px).
- The title is Bodoni Moda 700, 24 px. The close button is the **X notehead** icon (a solid ×).
- **History (`#history-dlg`; fix `history`).**
  - Title **"History · ECON 101"** (**"History"** outside a course).
  - Rows `.hist-row`, starred first, each group newest first. Each row:
    - the star toggle (★ in accent / ☆ in ink-2; names **"Star this chat"** / **"Unstar this chat"**);
    - the title (Literata 16; click to rename, with the same field as the chat bar);
    - the meta `CODE · DECK · N question(s) · date · Open ›` (13 px, ink-2; "Open ›" in accent);
    - **Delete** (14 px, ink-2), which asks for **"Delete this chat?"** in a native `confirm()`.
  - Rows are separated by 1 px `--staff` rules.
  - Empty: **"No tutor chats in ECON 101 yet."** / **"No tutor chats yet."**
- **Usage (`#usage-dlg`).** A plain table in Literata with tabular figures:
  - the "This run · since …" and "All runs · N runs" blocks (16 px, totals weight 600);
  - the call rows (14 px, with the token split 13 px in ink-2; failed rows prefixed **"Failed ·"** and the error in the
    error red);
  - "Earlier runs" as `details`.
  - Empty and error copy as tested.
- **Open on your phone (`#qr-dlg`).** The QR code is drawn in `--ink` on a `--panel` square (quiet zone 16 px),
  followed by the tested copy and the URL in 13 px ink-2.
- **Send a photo from your phone** (practice and Ask box): the same layout.

**Toasts (`.toast`).**
- Bottom centre, 24 px above the safe area; on `--panel` with a 1 px `--ink-2` border; Literata 15 px ink.
- Fade 78 ms in and out; held for the time the code already uses. No icon.

**Errors in the page body (`p.err`; fix `error-red`).**
- The error red (§5.1) in Literata 17 px.
- A caesura glyph (U+E4D1, 22 px, ink-2) is drawn by `::before` (pseudo-content, so the tested text stays exact), e.g.
  **"Unknown course."**, **"Unknown deck."**, **"The hub isn't responding. Start it again with start.bat, then
  retry."**, **"Not found."**

### 4.2 Home

**Layout.** Padding 36 px 48 px. The head is a two-column grid (680 px and 540 px, gap 60 px); the score is full width
below it.

**Left column (the tested lines, order fixed):**
- `p.next-line`. The `b` holds `CODE Test` in Bodoni Moda 700, 34 px; the rest (" · tomorrow · Elasticity, Taxes and
  Welfare") is Literata 20 px, ink-2, with the when-word in ink. Text content exactly as classic.
- `button.btn.big`: **"Start session · ECON 101"**. Performance-ink fill, square corners, label in `--on-accent`,
  Literata 600 18 px, 56 px tall, min-width 420 px.
- `p.under`: the review line (**"3 quick reviews · ~4 min first · "** + link **"Just the reviews"**), or **"Nothing
  due."** + **"Pick up at TAG →"**. Literata 15 px, ink-2; the link in accent, underlined.

**Right column: tonight's programme** (`section.programme`, aria-label "Tonight's programme"; **not** a `<p>` before the
review line).
- A 1 px `--staff` left rule; padding-left 28 px.
- Heading row: "Tonight" (Bodoni 700, 24 px), "five movements, *attacca*" (Literata 15 px, ink-2), and right-aligned
  "ca. 27′" (italic 17 px, ink). The total is the sum of the rows, with the prime ′ for minutes.
- An `ol` of five rows, 34 px each, separated by 1 px `--staff` rules. Columns:
  - the numeral I–V (Bodoni 600, 20 px, ink-2, right-aligned);
  - the movement name (Literata 600 15 px);
  - what it holds (italic, ink-2, single line with ellipsis);
  - the duration ("4′", "ca. 5′", "ca. 12′", "ca. 5′", "1′"; tabular, right-aligned).
- The row of the step a running session is on has its numeral and name in accent; done rows get a black notehead after
  the duration.
- The rows (computed in §8.2):
  - I Review, "3 quick reviews", `reviews.minutes`′ (0 due: "nothing due" and "—");
  - II New slides: the resume deck "from slide n", plus any other decks planned for tonight's bar;
  - III Practise, "three études", ca. 12′;
  - IV Mixed, "one étude across *Quiz 2*", ca. 5′;
  - V Note, "one line to remember", 1′.
- With no courses: no programme.

**The score (`div.courses.score`): one row per course.** Each row is the tested `a.course-row` link, a grid of 220 px
and 1fr, 150 px tall.
- **Instrument name** (`.name`): the `b` holds the code (Bodoni 700 24 px; accent for the suggested course) and the
  title (italic 13 px, ink-2) on its own line; then `.sub` (13 px ink: the tested sub-line, "Quiz 2 tomorrow" or
  "N topics").
- **`.dots`** (the tested group, title and aria-label "N of M decks solved"): one span per lecture deck with more than
  one slide, each titled "TAG: state" (NAV-043: nothing else titled inside). Each draws its **note value** (§5.5) on
  the stave's middle line, 20 px apart, absolutely positioned over the key-signature zone (left 236 px).
- **The stave** (an `aria-hidden` SVG filling `.staff-wrap`), built by `courseStave()` in `segno.js`:
  - staff gap 9 px; top line at y 46;
  - a start barline at x 0, then the key zone; tonight's bar starts at `keyW = 16 + maxDecks × 20 + 18`, the same x for
    every stave.
- **Tonight's bar** (164 px wide):
  - a repeat start if reviews are due;
  - the planned notes for tonight. The resume deck is a performance-ink notehead with stem and an accent above; the
    others are black quarter notes. Each deck tag is set under its note as **lyrics** (italic 13 px, staggered over
    three lines 14 px apart);
  - a repeat end with "3×" above it (italic 600 15 px, accent);
  - on the top stave only, the bar number "1" and "tonight" above the bar (italic 13 px, accent);
  - with nothing planned and no reviews, a whole rest.
- **Later bars**, one per evening (width `dayW`, §8.1):
  - a planned deck is a quarter note with its tag as lyric;
  - an empty evening is a whole rest;
  - three or more consecutive empty evenings become a **multi-measure rest** (an 8 px thick bar with serif ends). Its
    number is in Bravura digits above, and the words "N evenings" sit under it as a lyric;
  - the last evening before the exam, if free, holds a half note in accent with the lyric "run" (an Exam drill
    suggestion).
- **The exam:**
  - a final barline (thin plus thick) on the exam day;
  - a **fermata** above it (accent for the suggested course);
  - to its right, the exam name (Bodoni 700, 22 px), the when (italic 13 px: "tomorrow", "in 8 days", "~in 23 days")
    and the date (13 px, ink-2: "Tue 24 Nov"; approximate dates as "~15 Dec"; plus " · scope assumed" when
    `next.assumed`).
- **The hairpin:** a crescendo from tonight's bar to the fermata, 18 px under the lowest lyric line, opening to 10 px.
  It is as steep as the time is short. "cresc." (italic 13 px, ink-2) appears at its start on the top stave only.
- **The system bracket:** a solid 5 px bar with hooks, joining the first stave's top line to the last stave's bottom
  line, 14 px left of the staves.
- **Below the score, the legend** (italic 13 px, ink-2; glyphs at 26 px). It is aria-hidden; the words are also in the
  marks' titles:
  - "one bar = one evening";
  - not started · started · read · solved;
  - repeat = "mistakes due back";
  - fermata = "the exam";
  - rest = "nothing planned";
  - "notes with names under them: the plan, one deck an evening".

**Home states:**
- **No upcoming test** (no course has `next`):
  - `p.next-line` reads **"No upcoming tests found in your deadlines."**;
  - each stave ends after tonight's bar with a dashed staff continuing 4 bars and the italic "no test in your
    deadlines";
  - the `.sub` reads "N topics".
- **An undated test** (`next.days == null`):
  - after tonight's bar the stave has no barlines;
  - the italic marking "senza misura: no date set" sits above it;
  - planned decks are set as notes 46 px apart;
  - a caesura comes before the final barline and fermata, labelled with the test name and its Date cell as written.
- **Nothing due:** **"Nothing due."** and **"Pick up at TAG →"** (link); no repeat signs on any stave.
- **Empty library** (no courses):
  - no next-test line, no button, no programme, and an empty `.courses` (NAV-090);
  - below it, one empty stave (5 lines, 600 px) with a whole rest and the words "No courses yet. Add a course folder
    with a course.json to your library."
- **Six courses or more:** the staves stack and the page scrolls; the bracket spans them all; `dayW` uses the furthest
  dated exam, capped at 28 bars (beyond that, a caesura before the fermata, with the true "in N days").
- **Phone:**
  - the head is a single column: next-line (17 px; Bodoni part 28 px), the button full width, the review line, then the
    programme with a top rule instead of the left one (rows 38 px);
  - the score has no bracket;
  - the lead course row shows the name and `.dots` side by side (dots at 26 px), then its full stave (150 px tall,
    tonight's bar 196 px);
  - every other course is a **compact part**: name, sub-line and dots, then a one-line stave 46 px tall whose length is
    proportional to its days (`36 + (W − 160) × days / horizon`). It ends on a final barline, a fermata and the exam
    name (Bodoni 20 px), with "N× tonight" in accent when reviews are due.

### 4.3 Course page

**Layout.** Padding 40 px 48 px 80 px 96 px; max-width 1200 px.

**Header:**
- `h1` the code (Bodoni Moda 700, 48 px);
- `p.page-sub` the title (italic 19 px, ink-2);
- the exam line (17 px, ink-2; the test name in ink, weight 600): **"Quiz 2 · in 3 days · covers Elasticity, Taxes and
  Welfare"**, plus **" (scope assumed)"** when it applies.

**The course's own stave.** The home builder at a larger width, 168 px tall, no instrument column, `dayW` up to 140 px:
tonight's bar with repeats and the resume note, one planned deck per later bar with lyrics, the fermata, the exam's
words and the hairpin.

**Actions.** A flex row:
- **"Start session"** (the downbeat, min-width 300 px);
- a column holding:
  - the review line;
  - **"Continue reading: TAG · slide n ›"**, preceded by the segno glyph in accent (26 px) and followed by the italic
    "dal segno: where you left off" (13 px, ink-2);
  - **"Exam drill ›"** (button, tooltip as classic), followed by the italic "a full run, under exam conditions".

**Topics (`div.topics` > `section.topic`).** A 1 px `--staff` rule above and below each section.
- **The toggle `button`** (`aria-expanded`), 58 px tall, a grid of: the boxed rehearsal letter (A, B, C… in topic
  order; "Not sorted yet" has none), the name (Literata 600 19 px), the italic accent cover note, "solved/total" (14 px
  tabular), and a › (Bodoni 22 px, rotated 90° when open).
- **The cover note** reads "in Quiz 2" when the next exam covers the topic, adding " · N× due" when reviews are due on
  its decks today.
- **Deck rows (`a.deck-row`)**, separated by 1 px `--staff` rules. Columns: a 236 px mini-stave, "**TAG** · title"
  (16 px), the "W1" chip, the tested meta ("4 slides" / "2 pages" / **"Solve one to finish"**, italic 13 px), and the
  state glyph (the tested state mark, titled with the state label).
- **The mini-stave** (`miniSVG()`, staff gap 5 px), one bar per slide:
  - seen slides hold a black notehead and unseen ones a whole rest;
  - the resume slide of the resume deck holds an accent notehead with an accent;
  - it ends on a final barline when the deck is solved;
  - repeat signs with "N×" mark the reviews due today for that deck (`/api/reviews` filtered by `deck`).
- **Seen data.** "new" decks are all rests, and "read" and "solved" decks all noteheads, with no request. "started"
  decks fetch `/api/deck` (`state.seen`) when their section is first opened; until it arrives, their bars are drawn in
  `--staff` with no glyphs.
- **"Textbook: …"** (italic 14 px, ink-2) closes a section.

**Practice (`section.practice-list`).** `h2` **"Practice"** (Bodoni 700 26 px), the subtitle **"Homework and practice
exams"** (italic), and rows as above with "N pages".

**Notes.** `p.notes-line` rows: **"Your class notes:"** with links W1, W1 (2)…; then **"Mock tests & cheat sheets:"**,
**"Labs:"**, **"Assignments:"**, other kinds, **"Voice tutor:"** + **"What your tutor remembers"**. Links are accent,
underlined.

**Course with no decks.** Header, stave (rests only), Start session, **"Nothing due."**, and no topics, Continue or
Exam drill.

**Phone:**
- padding 22 px 16 px; `h1` 38 px;
- actions in one column, the button full width;
- topic toggles are a grid of 34 px, 1fr, auto, auto and 18 px;
- deck rows become two rows (the mini-stave full width, then title / meta / state); the W chip is hidden.

### 4.4 Notes page

- Breadcrumbs `Home › CODE › label`. The page is a single column, max 68 ch, centred, padding 40 px.
- Markdown in Literata 17/28: `h1` Bodoni 32, `h2` Bodoni 24, `h3` Literata 600 19. Tables as in answers (§4.6.4);
  KaTeX at 1.08 em.
- `.txt` files are shown in `pre` with Literata 15/24, line breaks kept.
- **"Not found."** is a `p.err`.

### 4.5 The viewer

**Stage (`section.stage`, background `--stage`).**
- `#stage-main` is a column centred both ways, padding 30 px 76 px 0.
- **The slide** is fitted (≤ 1.5× natural; portrait pages fill a 760 px column and scroll) inside `.slide-frame`.
- **Barlines:**
  - two 1.5 px ink lines, 9 px outside the image's left and right edges, the full image height;
  - on the deck's last slide the right one is a final barline (1.5 px, 4 px gap, 4.5 px);
  - nothing above, below or at the corners.
- **Above the left barline:**
  - the topic's rehearsal letter (24 px box);
  - the bar number (italic 600 15 px, accent);
  - "TAG · bar n of N" (13 px, ink-2).
- **Above the right barline:** "ca. N′ left in this deck" (italic 13 px, ink-2), with N = round((slides − n + 1) × 1.5),
  shown when N ≥ 1.
- **Side arrows `#prev` / `#next`:** 48 × 64 px, the characters ‹ › in Bodoni Moda 46 px, ink-2 (accent on hover);
  names **"Previous slide (←)"** / **"Next slide (→)"**; disabled at 25 % opacity; titles as classic, including the
  "Previous deck: TAG (←)" variants.
- **The underlay (`#underlay`, `aria-hidden="true"`)** sits directly under the slide (§4.7.3); empty when not reading.

**The stage foot**, 92 px tall, padding 0 22 px 8 px, a flex row of:
- the deck's instrument name "TAG" (Bodoni 700 20 px);
- **the stave strip** (`stripSVG()`, staff gap 8 px, full remaining width), one bar per slide:
  - unseen = a whole rest (ink-2), seen = a black notehead, current = an accent notehead with an accent above;
  - bar numbers under the bars (italic 13 px; all of them when a bar is ≥ 26 px wide, otherwise every 5th plus the
    first, the last and the current);
  - a final barline, then a coda sign (accent while the end card shows);
  - repeat signs at both ends with "N×" when reviews are due today for this deck;
  - a click on a bar goes to that slide (no history entry, NAV-033);
- `#counter` "2 / 3" (Literata 15, tabular);
- `#text-btn` **"Text"** (a 32 px chip with a 1 px ink-2 border; `aria-pressed`; accent when pressed).

The counter stays below the slide image (NAV-102). The strip updates a notehead 500 ms after a slide lands, the moment
`/api/seen` records it (NAV-026).

**At 40 slides** a bar is about 22 px wide: noteheads and rests still fit, and numbers show every 5th.

**The closed tutor (ask bar).** A flat strip on `--panel` with a 1 px `--staff` border, square corners, 22 px from the
stage sides, 14 px above the bottom. It holds:
- the **✦** mark (tested; accent, 15 px);
- the textarea (placeholder **"Ask about slide n… or / for a mode"**, italic ink-2, single line with ellipsis);
- the camera icon (**"Attach a photo"**);
- the dictate icon (**"Dictate"**, a quarter-note glyph);
- **"Ask"** (the downbeat when the box has text; `.ghost`: transparent with a 1 px `--staff` inset when empty);
- **"Open the tutor"**: the repeat-barline icon (a thick bar, a thin bar and two dots).

**Text panel (`#transcript`).**
- On desktop it rises inside the stage from the foot, 40 % of the stage height, on `--panel` with a 1 px `--staff` top
  rule. Its inner column is 62 ch:
  - an `h3` **"Slide n · Title"** (Literata 600 15, ink-2);
  - then the text at 17/28.
- On a raw deck, **"Text layer only; equations and diagrams may be missing."** (italic 13 px, ink-2), then `pre` text in
  Literata 15/24.
- On the phone it is a bottom sheet at 70 % of the viewport: `--panel`, a 1 px `--staff` top rule, a 36 × 4 px ink-2
  grip, square corners.

**Zoom.** `#stage-main.zoomed` shows the image at 2× in a scrolling stage; the barlines and labels hide while zoomed.

**End card** (the slide area, the coda):
- the coda glyph (accent, 44 px);
- `h2` **"End of TAG"** (Bodoni 700 32 px);
- **"Solve one problem from it to finish the deck."** or **"You've solved a problem from this deck."** (17 px, ink-2);
- **"Try one"** (the downbeat, 260 px);
- **"‹ Previous deck: TAG"** (ink-2) and **"Next deck: TAG ›"** (accent), the latter followed by the italic "attacca"
  (13 px, ink-2).

The counter shows N / N, the Text chip is hidden, and the strip's coda is in accent.

**Viewer states:**
- **Missing image:** the image is kept with opacity 0 (NAV-093). The barlines stand 600 × 338 px apart, with the
  centred italic "tacet: this slide's image is missing" (15 px, ink-2) behind it, outside the `img`.
- **Deck without slides:** opens on the end card; the counter reads "0 / 0"; the strip holds only a final barline and
  the coda.
- **Unknown course / deck / hub not reachable:** `p.err` in `#main` (§4.1).
- **1920 px wide:** the stage grows; the slide stays ≤ 1.5× natural; the strip spans the stage.

**Phone:**
- the slide sits on top at full width minus 36 px (room for the barlines);
- under it the footer (`.mob-foot`): **"Previous slide"** ‹ (Bodoni 32), `#counter-m`, **"Next slide"** ›, and
  `#text-btn` — the same ids and names as classic's footer;
- under that, the strip as a 76 px row that scrolls sideways, each bar at least 44 px wide, the current bar scrolled into
  view;
- the arrows and strip name are hidden; taps on the slide halves and swipes step;
- the ask bar is at the bottom with `env(safe-area-inset-bottom)`.

### 4.6 The tutor (`aside#tutor`, `complementary` "Tutor")

**Panel.**
- Default width 452 px, minimum 300, maximum 75 % of `.viewer`; on `--panel`. Declare `container-type: inline-size`.
- **The separator (`div.resizer`, `separator` "Resize the tutor panel…").** A 22 px wide repeat barline: a 1.4 px ink
  line at x 11, a 4.5 px ink bar at x 15, and two 5 px dots at x 3. Keyboard ±40 px; double-click resets; the width is
  remembered.

**Header (`.panel-head`).**
- 56 px tall, 1 px `--staff` bottom rule.
- Contents:
  - **"Tutor"** (`h2`, Bodoni Moda 700, 22 px);
  - `#tutor-where` "TAG sN" (italic 14 px, ink-2);
  - the reading tools (in reading view only);
  - **"Read"**, **"New chat"**, **"Print"** as text buttons (Literata 14 px, ink-2; accent on hover);
  - ⋯ (`details.more-menu`, staccato dots) holding **"Copy chat as Markdown"**;
  - **×** (**"Close the tutor"**, the X notehead), sticky at the right edge.
- The header scrolls sideways when narrow.

**Actions (`.panel-actions`).**
- The scope switch: "Work on" (italic 13 px, ink-2) then a two-option segmented control.
  - It has a 1 px ink-2 border and square corners, 32 px tall. The options are **"This slide"** and **"Whole deck"**.
  - The selected option is ink, weight 600, preceded by an accent notehead (9 px); the other is ink-2.
- The quick actions wrap as plain text buttons (Literata 14 px, ink; underlined accent on hover; min-height 30 px), with
  their names and tooltips exactly as classic.

**Thread (`#thread`).** Padding 0 22 px 28 px 20 px.
- **Chat bar (`.chat-bar`).** Sticky at the top on `--panel` with a 1 px `--staff` bottom rule: the star (★ / ☆ in
  accent), then the chat name (italic 15 px; click to rename; the field "Chat name"). The drill or practice status is
  right-aligned (13 px tabular, ink-2).
- **Question (`p.msg-q`).** A right-aligned italic entry, max-width 90 %:
  - Literata italic 16/25, ink, with a 1.4 px ink right rule and 12 px padding: a barline closing the entry;
  - the fold toggle ▾ (13 px, ink-2; **"Hide the answer"** / **"Show the answer"**);
  - the text, prefixed 🎙 when dictated;
  - the where label " · s2" (13 px, ink-2);
  - photo thumbnails, 56 px squares with a 1 px `--staff` border.
- **Answer (`div.ans`).**
  - A **rehearsal letter** box (Bodoni 700 20 px, 28 px box) at the top left. Letters run A, B, C… per answer in the
    chat; after Z, AA, AB…
  - If the answer starts with a heading, the heading sits on the letter's line, indented 42 px (Bodoni 700, 23/30).
    Otherwise the first line is pushed down 38 px.
  - The body (`.msg-a`) is Literata 17/28.
  - The tools row (`.msg-tools`) has a 1 px `--staff` top rule: **"Copy"** and **"▶ Play"** (quiet 14 px, ink-2),
    then right-aligned what-next links (accent 15 px): **"Try one on this ›"** / **"Try one on this deck ›"** /
    **"Your turn: finish from here ›"**, plus **"Go deeper"** (quiet), or the drill, grill and topic controls.
- **Earlier chats (empty chat).** `p.empty` **"Ask anything about this slide, or type / for a mode."** (italic 15 px,
  ink-2; plus the Voice sentence in Voice mode). Then `div.earlier` with **"Earlier chats in this course:"** and one
  text button per chat (★-prefixed when starred), 32 px rows.

**4.6.1 Waiting and status (`.waiting`).**
- Italic 15 px, ink-2, preceded by a **fermata** glyph in accent (24 px). It is static: a hold, not a spinner.
- The text is exactly as classic: **"Thinking…"**, **"Writing a worked example…"**, **"Reading the whole deck…"**, the
  status lines ("Reading the S&D-1 slides…"), **"Writing…"**, **"Answering a question from another device…"**.
- **A live turn from another device** adds a small "desk partners" mark: two black noteheads side by side (aria-hidden)
  before the fermata.

**4.6.2 Streaming (`.ans.live`).** The text appears as it arrives, without fading. The rehearsal letter is present from
the first text. The tools row is hidden until the answer settles. Display maths sets once its `$$` closes (as classic).

**4.6.3 Errors.**
- `p.err` in the error red (17 px).
- Before it, as `::before`, a caesura glyph (ink-2) — a hard stop in music.
- Fix `failed-question-text`: the question's text is put back in the Ask box (§11.5).

**4.6.4 Rendering inside answers.**

| Element | Treatment |
|---|---|
| Headings | `h1` and `h2` Bodoni 700 23/30; `h3` Bodoni 700 21; `h4` Literata 600 17. The first heading of an answer is indented 42 px beside the rehearsal letter. |
| Paragraphs | margin 0 0 14 px |
| Lists | indent 24 px |
| `strong` | weight 600 |
| KaTeX | inline 1.08 em; display centred with `overflow-x: auto`, so a long formula scrolls at 300 px instead of breaking the layout |
| Tables | full width, Literata 15/22 with tabular lining figures; the header row has a 1.3 px ink bottom rule; cells have 1 px `--staff` rules |
| Terms (`button.term`) | inherit the text, with a 1.5 px dotted accent underline offset 4 px (**"Explain this on the side"**) |
| Citations (`button.cite` / chip) | italic 15 px accent, underlined, no background (**"Open TAG slide N"**) |
| Hidden answers (`.spoiler`) | the text transparent over a 1.5 px dotted accent underline, with "tacet · tap to show" (italic 15 px, ink-2) as `::after`; `.shown` restores it (**"Click to show the answer"**) |
| `details` | the summary in accent, weight 500, after a solid 7 px accent triangle |
| Code | Literata is not monospaced: code uses `ui-monospace, Consolas` (system), on `--ground`, square corners |
| Mermaid (`.mermaid-box`) | theme `base` with `themeVariables` from the tokens (primaryColor `--panel`, borders and text `--ink`, lines `--ink-2`, fontFamily Literata 15 px), as in `parts.js` `mountMermaid()`. Waiting: **"Drawing the diagram…"** (italic ink-2). Failure: **"Couldn't draw this diagram; here is its source."** |
| Plots (`svg.plot`) | from `visuals.js`, with series 1 in `--ink` (solid) and series 2 in `--accent` (dashed 7 4), then further series cycling ink and accent at dash 2 3 / 10 3; legend swatches match; grid `--staff` 0.8 px, axes ink 1.2 px, ticks and legend Literata 13 px ink-2, title Bodoni 700 17 px |
| Svg drawings (`.cue-svg`) | in their own colours (exempt). Wrapped in `.figure`: a 40 px margin column (`.cues`, with a 1 px `--staff` right rule) beside the drawing. Labels in the drawing use Literata italic. |
| Sheets (`.sheet-box`) | keep Caveat for the handwritten A4 page (the spec says a handwriting font). The `.vis-note` line is italic 13 px ink-2; **"Print / Save as PDF"** is a quiet text button. |

**4.6.5 Drawing entries and cue notes** (DRW-005, DRW-006, DRW-007, VOICE-021).
- While an answer streams or is read, a named part (`.cue-part`) stays `.cue-hide` until its sentence arrives. Then:
  1. It **enters whole**, with no draw-on, on the next 16th-note boundary of the answer's beat clock:
     `t0` = the moment the answer's first text arrived; the reveal is at `t0 + ceil((now − t0) / 156) × 156` ms. It goes
     opacity 0 → 1 over 78 ms *staccato*, in its own colours.
  2. At the same beat, a **cue note** is engraved in the `.cues` margin at the part's height:
     - an `aria-hidden` SVG notehead (Bravura black notehead, 32 px), then the part's number (italic 600 13 px, ink-2);
     - numbers run in order of first mention.
  3. The part takes `.cue-on`: the parts named by the latest sentence carry an **accent mark** (U+E4A0, 26 px, accent),
     placed at the part's anchor, and their cue notes turn accent.
  4. While `.cueing`, the other parts fall back to opacity .38 (156 ms *legato*).
- **Anchors.** A line's anchor is its first point; a circle's or ellipse's is its centre; anything else uses its bounding
  box's top-left. Cue notes are pushed apart to keep ≥ 20 px between them.
- **At settle:** every part is shown and nothing is accented or faded; the cue notes stay (they are the record of the
  build). Tapping a cued paragraph (DRW-007) re-accents its parts until a tap elsewhere.
- Mermaid nodes behave the same. Plots have no cues.
- **Never:** a stroke drawn on, a colour change, a glow, a thickening. Remove classic's `.pen` / `.pen-fade` animation
  (§11.2).

**4.6.6 Side questions (`section.side-sheet`, *ossia*).**
- The sheet over the lower 60 % of the panel (phone 85 %): `--panel`, with a 1.4 px ink top rule and a second 0.75 px
  `--staff` rule 4 px under it (an ossia stave's double line).
- Its header carries a small 5-line ossia stave glyph (24 × 12 px, aria-hidden), the tested label **"On the side · not
  added to your chat"** (italic 13 px, ink-2), **‹** (**"Back to the previous side question"**, when nested) and **×**
  (**"Close the side question"**).
- Below: the quoted term or selection (italic 16 px, ink, with a 1.4 px ink left rule), the answer (17/28), and its own
  box (placeholder **"Ask a follow-up"**, button **"Ask"**).
- Nested sheets stack, each offset 12 px down.
- Errors are `p.err`. Fix `side-followup`: a follow-up typed while the side answer streams is queued and sent after it
  (§11.5).
- **"Ask about this"** on a selection is a 32 px text button on `--panel` with a 1 px ink border, under the selection.

**4.6.7 Ask area (`.ask-area`).** Padding 8 px 20 px 14 px, with a 1 px `--staff` top rule.
- **Row 1:** `#ask-input`, full width: Literata 16/22 on a 1.3 px ink-2 bottom rule (accent when focused). Placeholders
  are exactly as classic: **"Ask anything about this slide, or / for a mode"**; the grill's **`Your answer, or "stuck" /
  "stop"`**; the drill's and topic practice's own.
- **Row 2:**
  - "Answers" (italic 13 px), then the Text / Voice segmented switch (radiogroup **"Answers"**, options **"Text"** and
    **"Voice"**, with the selected one's notehead);
  - then right-aligned: the camera (**"Attach a photo"**, tooltip **"Attach a photo: it goes with your next
    question"**), the dictate button (**"Dictate"**) and **"Ask"** (`#ask-send`; `.ghost` while empty).
- **Below** (only while reading, VOICE-022): `#voice-row` with `#voice-state` (italic 14 px, accent: **"Getting the voice
  ready…"**, **"Speaking…"**, or the browser-blocked sentence), **"■ Stop"** (a 32 px button with a 1 px ink-2 border),
  then the **Voice** and **Speed** pickers (`select` on a 1 px ink-2 bottom rule, label italic 13 px).
- **At ≤ 380 px of panel** (a container query): the "Work on" and "Answers" labels hide, segment padding drops to 9 px,
  and `#tutor-where` hides.
- **The slash list.** A list above the box on `--panel` with a 1 px ink border. Rows are 36 px: "/cmd" (Literata 600 15)
  and its hint (italic 13 px, ink-2); the highlighted row has an accent notehead before it.
- **Photos tray (`#ask-photos`).** 56 px thumbnails above the box, each with × (**"Remove this photo"**). While
  uploading, an italic "Adding…" placeholder in a 56 px box with a 1 px dashed `--staff` border.

**4.6.8 Dictation (VOICE-052…079).**

| State | Treatment |
|---|---|
| Idle | the dictate button shows the quarter-note glyph (ink) |
| Listening | the button **inverts to performance ink** (accent fill, glyph or "■" in `--on-accent`), `.on`, pressed; the box is read-only with placeholder **"Listening… tap ■ or Ctrl+Space to stop"** (or the Space variant). No pulse. |
| Writing down | the button shows "…" in ink-2 and is disabled; placeholder **"Writing down what you said…"** |
| Errors, permission denied, nothing heard | the tested toasts (**"The microphone is blocked: allow it from the site settings."**, **"Didn't catch that. Tap 🎙 and try again."**) |

**4.6.9 Chat states.**
- **Grill.** The placeholder as tested; the only what-next link is **"End the grill: summary ›"**.
- **Drill.**
  - The chat bar status is **"Drill · S&D-1 → TAX-1 · 2 done · 7/10 marks · 3/6 decks"** (tabular). Its tooltip is the
    range.
  - Under the last answer, the drill buttons **"Hint"**, **"Show the answer"**, **"Skip"** (quiet) and **"End the
    drill ›"** (accent).
- **Practice by topic.** The status is **"Practice · TAG · Name (i/n)"**; under the last answer, **"Done › next topic"**
  or **"Done › finish the deck"** (accent).
- **Reading view (`.viewer.reading`, R).**
  - The stage hides; the thread becomes a centred column of 72 ch on `--panel` across the viewer.
  - The reading tools in the header: **−**, the percentage reset, **+**, **"Fit width"** (`.read-wide` toggles a full
    width at 92 ch).
  - Zoom scales the thread's font from 80 % to 200 %. The rehearsal letters stay at the left of each answer.
- **Print (`#print-root`): the chat printed as a performer's part.**
  - Black on white. At the top, a single line: "PART · CODE · Chat name · date" in Literata 600 13 pt with a 0.5 pt rule
    under it.
  - Each question is an italic right-aligned entry with "You (TAG slide N)". Each answer opens with its rehearsal letter
    box.
  - Hidden answers are expanded; drawings, maths and plots are printed. No colours: the accent prints as black.
  - Sheets print their A4 page alone (as classic).
- **Earlier chat page (`#chat=`).** A read-only part: the chat name (Bodoni 28), **"Copy chat"** and **"Save as PDF"**
  (accent text), then the thread at 68 ch.

### 4.7 Voice

1. **Text / Voice switch.** As in §4.6.7. Switching stops any reading (as classic).
2. **The slur on `.spoken`.**
   - The spoken sentence keeps the tested class `.spoken`, with **no background and no text colour change**.
   - A **phrase slur** is drawn over it in an overlay SVG (`.slur-layer`, absolute in `.msg-a`, `pointer-events: none`,
     `aria-hidden`):
     - one arc per line box, from `getClientRects()` merged per line;
     - the endpoints sit 7 px below the line box's top (the cap height of 17/28 Literata); the apex is
       `min(8, 3 + width / 60)` px higher;
     - stroke 1.25 px in accent, round caps;
     - open-ended where the sentence wraps (continuing lines start and end 85 % of the arc height up instead of
       hooking down).
   - A block described as a whole (table, formula, drawing) gets one arc 2 px over its top edge, 12 px high.
   - Redraw on each glow change, and on resize of `.msg-a` (ResizeObserver). Remove when the reading ends. See
     `slurOver()` in `segno.js` and `drawSlurs()` in `voice.js`.
3. **The underlay (`#underlay`)**, the signature. In the viewer, while an answer of the open course is being read aloud
   (Voice mode or ▶ Play) and the stage is visible (not in reading view):
   - `#underlay` (directly under the slide, `aria-hidden`) shows the line being heard: the same sentence's rendered
     HTML, with maths, cloned from the `.spoken` span. It is set in Literata italic 20/32, centred, max 820 px, with
     its own slur above and a caption (italic 13 px, ink-2): "the tutor, reading aloud".
   - When the voice says a **spoken-only line** (`[say: …]`, VOICE-033), the underlay shows that line with the caption
     "spoken only · not in the text". These lines appear nowhere else.
   - It changes on the beat (cut, then 78 ms opacity) and clears when the reading ends or stops.
   - Phone: 17/26, between the slide and the footer.
   - The slide re-fits once when the underlay first appears (it reserves 96 px), not on every sentence.
4. **The voice row.** §4.6.7. **"■ Stop"** under an answer while it is read (VOICE-024): a quiet text button.
5. **▶ Play** reads a finished answer with the same slur, underlay and entries; its label becomes **"■ Stop"**.

### 4.8 Practice (the étude)

- **The panel (`.tutor.focus`, 56 % wide).**
  - Header: **"Practise"** (or **"Mixed problem"**) in Bodoni 700 22 px, then the italic "étude" (14 px, ink-2), then ×
    (**"Back to the slide"**).
  - The stage shrinks to the thumbnail (260 px wide, inside the two barlines), the caption "S&D-1 s3" (italic 14,
    ink-2) and **"‹ Back to slide"** (accent).
- **Writing.** `.waiting` with the fermata: **"Writing a problem for you…"** / **"Setting up your turn…"** /
  **"Writing a fresh variation…"** / **"Finishing the problem that's already being written…"** / status lines.
- **The problem:**
  - **"From S&D-1 s2–s3"** (italic 14, ink-2);
  - the problem at 17/28;
  - the working: a `textarea` with a 1.4 px ink left rule (a barline opening the bar) and a 1 px `--staff` bottom rule,
    Literata 16/26, placeholder **"Your working… (or add a photo of it)"**, focused on desktop;
  - **"📷 Add photo"** (the camera glyph in accent plus the text), **"Send from phone"**, and the photo count
    ("1 photo added");
  - **"Hint"** (quiet) and **"Check"** (the downbeat), with "You asked for: …" for `/try` words.
- **Hints:**
  - each in a box with a 3 px ink left rule;
  - **"Hint 1"** / **"Hint 2"** in 600 14 px, followed by a performance marking in italic 13 px, ink-2: "poco a poco:
    a nudge, not the answer" for Hint 1, "più mosso: the first step" for Hint 2;
  - the hint text in italic 16/26;
  - **"Worked solution"** at the same size, without a marking;
  - the button cycles **"Another hint"** → **"Show worked example"** (as classic).
- **Marking.** **"Marking your work…"** / **"Writing your feedback…"** under the fermata. **"Check"** is disabled.
- **Result (`.result`)**, with a 1.3 px ink top rule:
  - the verdict at 18/28, prefixed **"✓ "** when correct;
  - the mistake chip: a 28 px box with a 1 px ink border, an accent mark (U+E4A0) in accent before the type, and the
    type in ink (no red, ever);
  - the feedback at 16/26;
  - the saved line, Literata 600 15, preceded by a repeat-start glyph (U+E040) in accent: **"Saved to review · back
    tomorrow"** / **"Solved with a hint · saved to review · back tomorrow"** / **"It'll come back tomorrow."**;
  - under a saved line, **the return rhythm**: `returnRhythmSVG()`, a 5-line stave with five quarter notes at
    "tomorrow · +3 days · +7 · +14 · +30", rests between growing quarter → half → whole + half → two wholes, a final
    barline, "retires". The first note is accent. Its caption (italic 13 px, ink-2): "It comes back like this while you
    get it right: each return further apart, then it retires. A miss starts it over." The rhythm is the rule, never this
    item's step;
  - **"See the full solution"** (`details`, accent);
  - the next button (the downbeat): **"Try another"** / **"Next review"** / **"Finish"** / **"Next: one mixed
    problem"** / **"Next: one line to remember"**.
- **Correct and clean.** "✓ …" and no saved line. A one-line italic marking in accent: "fine: this deck is solved"
  appears when the deck becomes solved.
- **Unreadable photo.**
  - The verdict (or **"I couldn't read that photo."**);
  - **"Try a clearer photo (flat, good light), or type the key steps."**;
  - **"Check again"** (the downbeat);
  - no rhythm.
- **Errors.** `p.err` and **"Try again"** (accent).
- **Phone photo page (`#upload=`).**
  - The header without the session bar;
  - the problem's slide reference, the problem at 16/26;
  - **"Take a photo of your working"** as a full-width 64 px downbeat;
  - **"N photo(s) sent so far."**, then **"Sending…"**, then **"Sent ✓ (N photo(s)). Check your laptop, or add
    another."**, with the button now **"Add another photo"**;
  - **"That problem has expired."** as `p.err`.

### 4.9 Reviews (`#review=`)

- Breadcrumbs `Home › CODE › Reviews`. A column of 760 px, padding 40 px.
- The counter `p.count` **"1 of 3"** (Literata 600 17) sits between a repeat start and a repeat end glyph (26 px; the
  start in accent), with "mistakes due back tonight" in italic 13 px ink-2 after it.
- Then the practice area (§4.8), with the waiting **"Writing a fresh variation…"**.
- **A clean pass.** The repeat-end glyph after the counter turns ink, and an italic accent line reads "the repeat closes:
  it comes back further apart". This line is **not** `.saved` (REV-021 says a clean solve shows no saved line). A miss
  shows **"It'll come back tomorrow."**
- **"Your note from last time"** is not available from the hub (REV-015 / `review-note` cannot be fixed); do not draw
  it.
- **Done card (`.done-card`).**
  - The coda glyph (accent, 44 px), `h1` **"Reviews done"** (Bodoni 700 32) and **"N items reviewed."**;
  - **"Continue: new slides"** (the downbeat, during a session) or **"Back to TAG · slide n"** (the downbeat link);
  - with nothing offered: `h1` **"Nothing due"**, **"Nothing to review today."** and a whole-rest glyph (44 px,
    ink-2).

### 4.10 Session steps

- **The note step (`#step=note`).**
  - `h1` **"One line to remember"** (Bodoni 700 32);
  - the subtitle as tested (italic 17, ink-2);
  - the field **"The clue I missed was…"** on a 1.3 px ink-2 rule (max 300 characters), Literata 18;
  - **"Finish"** (the downbeat) and **"Skip"** (quiet).
- **Session done.**
  - The final barline glyph and "Fine" (Bodoni italic 600 28, accent: *Fine* is the end of a piece);
  - `h1` **"Session done"**, then **"Your note will show up next time this comes back."** or **"Nice work."**;
  - one tabular line: "tonight: ca. N′" (`Date.now() − session.started`);
  - **"Home"** (the downbeat link).

### 4.11 Exam drill

**Setup (`dialog`, title "Exam drill").**
- The tested explanation, at 16/26.
- **"Decks in range":**
  - the select **"From the start up to…"**, with a small D.C. glyph and the word "da capo" (italic 13, ink-2) beside
    it;
  - the next-assessment link "Quiz 2 (W2–3)", **"All"**, **"None"**;
  - checkboxes grouped by topic under their boxed rehearsal letters, each row "TAG · W2 · Title" (15 px; 40 px rows).
- **"Format from":** practice decks as checkboxes, with the tested notes.
- **"Focus":** a textarea on a 1.3 px rule.
- **"Start the drill"** (the downbeat). **"Pick at least one deck."** as `p.err`.

**Drill turns:** §4.6.9.

### 4.12 Phone summary

| Screen | Phone treatment |
|---|---|
| Header | brand hidden; breadcrumbs scroll |
| Home | the lead stave plus compact parts |
| Course | §4.3 phone |
| Viewer | slide on top, footer, scrolling strip |
| Tutor | the open panel fills the space below the slide (the slide keeps the top 42 %), its quick actions one sideways-scrolling row; the panel header shows tools only |
| Text | a 70 % bottom sheet |
| Sidebar | over the page with the scrim |
| Touch targets | ≥ 44 px everywhere, including strip bars and session bars |

---

## 5. The visual system

### 5.1 Colour tokens

Flat colour only. Every value is inside the guard rails' SEGNO window (OKLCH h 300–345), apart from `--err`. The
contrast ratios were computed (`.agentTempWork/redesign/time/scripts/palette.py`).

| Token | Light | OKLCH (L / C / h) | Dark | OKLCH | Role |
|---|---|---|---|---|---|
| `--ground` | `#E4D8E5` | .896 / .022 / 323 | `#180F1A` | .186 / .026 / 320 | body (design.json), header, home, course |
| `--panel` | `#F1EAF2` | .945 / .013 / 322 | `#231924` | .231 / .026 / 323 | tutor, sheets, dialogs, menus, ask bar |
| `--stage` | `#E4D8E5` | = ground | `#2A1F2B` | .258 / .027 / 324 | behind the slide (dark: lighter, the glare plan) |
| `--ink` | `#251927` | .235 / .032 / 322 | `#ECE5ED` | .930 / .013 / 322 | text, black noteheads, barlines (strong) |
| `--ink-2` | `#5F5162` | .455 / .032 / 320 | `#B8ADBA` | .761 / .022 / 321 | secondary text, rests, thin barlines |
| `--accent` | `#742B7F` | .431 / .149 / 322 | `#D89CDB` | .771 / .109 / 325 | performance ink: signs of now, links, slur, downbeat |
| `--on-accent` | `#F1EAF2` | | `#180F1A` | | label on the downbeat |
| `--staff` | `#AFA3B1` | .730 / .024 / 321 | `#4E4350` | .399 / .026 / 321 | stave lines, rules, borders |
| `--err` | `#A3201A` | .466 / .168 / 28 | `#FF8A7E` | .759 / .144 / 27 | `p.err` text only (r > g + 60 and r > b + 60: 163/32/26 and 255/138/126) |

**Contrast, text on its surfaces (WCAG):**

| Pair | Light | Dark |
|---|---|---|
| ink on ground / panel | 12.2 / 14.3 | 15.2 / 13.8 |
| ink-2 on ground / panel | 5.4 / 6.3 | 8.7 / 7.9 |
| accent on ground / panel | 6.4 / 7.4 | 8.6 / 7.9 |
| err on ground / panel | 5.5 / 6.4 | 8.2 / 7.4 |
| on-accent on accent | 7.4 | 8.6 |
| on stage (dark) | ink 12.8, ink-2 7.3, accent 7.3 | |

Staff lines against the ground are 1.75 : 1 (light) and 2.0 : 1 (dark). They are structure; every meaning is carried by
noteheads (≥ 12 : 1) and words.

**Rules.**
- The accent never fills a panel, bar or background. The only filled accent shapes are the downbeat button, the
  dictate button while listening, and noteheads and signs.
- Text and chrome stay near-neutral (C ≤ 0.04).
- No `box-shadow`, gradient, glow, blur or translucent wash anywhere in the chrome. The phone scrim is the one
  exception: a dimming layer, not a colour.
- The focus ring is a 2 px accent `outline`, offset 2 px (inset −2 px on full-width rows).

### 5.2 Typography

**Vendored, all SIL OFL**, in `designs/segno/fonts/` with their licences in `fonts/licences/`. 247.6 KB in total.

| File | Source | Axes / range | Size |
|---|---|---|---|
| `Literata-Roman.woff2` | Literata (TypeTogether, google/fonts) | wght 400–700, opsz 12–36, Latin + punctuation, arrows, ′ ″ | 77.9 KB |
| `Literata-Italic.woff2` | the same | wght 400–600, opsz 12–36 | 72.2 KB |
| `BodoniModa-Roman.woff2` | Bodoni Moda (indestructible type*) | wght 400–700, opsz 20–96 | 38.3 KB |
| `BodoniModa-Italic.woff2` | the same | wght 400–600, opsz 20–96 | 43.5 KB |
| `SegnoGlyphs.woff2` | **Bravura** (Steinberg), subset to SMuFL code points (§5.4) and **renamed "Segno Glyphs"**, because Bravura's licence reserves the font name for modified versions | — | 15.7 KB |

The fonts were built by `.agentTempWork/redesign/time/scripts/build_fonts.py` (fontTools instancing plus subsetting).

**@font-face** (copy from `mockups/segno.css`; use `font-display: swap` for Literata and `block` for Segno Glyphs and
Bodoni):

```css
@font-face { font-family: "Literata"; src: url("fonts/Literata-Roman.woff2") format("woff2"); font-weight: 400 700; font-style: normal; }
@font-face { font-family: "Literata"; src: url("fonts/Literata-Italic.woff2") format("woff2"); font-weight: 400 600; font-style: italic; }
@font-face { font-family: "Bodoni Moda"; src: url("fonts/BodoniModa-Roman.woff2") format("woff2"); font-weight: 400 700; }
@font-face { font-family: "Bodoni Moda"; src: url("fonts/BodoniModa-Italic.woff2") format("woff2"); font-weight: 400 600; font-style: italic; }
@font-face { font-family: "Segno Glyphs"; src: url("fonts/SegnoGlyphs.woff2") format("woff2"); font-display: block; }
```

**Roles.**
- **Bodoni Moda only at 20 px and up:** course codes, exam names, rehearsal letters, "Tutor", answer headings, page
  titles, dialog titles, the brand, "Tonight", Roman numerals.
- **Literata for everything else**, with `font-optical-sizing: auto`.
- **Segno Glyphs for signs only.**
- KaTeX keeps its own fonts. Caveat stays for `.sheet-box`.
- No sans-serif anywhere, and no width variation (both belong to Yellow Room).

| Style | Font | Size / line | Weight |
|---|---|---|---|
| Page title (course h1) | Bodoni Moda | 48 / 48 | 700 |
| Home next-test head | Bodoni Moda | 34 | 700 |
| Done-card h1, end card h2 | Bodoni Moda | 32 | 700 |
| Practice h2 | Bodoni Moda | 26 | 700 |
| Course code (score), dialog title, "Tonight" | Bodoni Moda | 24 | 700 |
| Answer h1 / h2, "Tutor", exam names | Bodoni Moda | 22–23 / 30 | 700 |
| Rehearsal letter | Bodoni Moda | 20 | 700 |
| Answer body, Text panel, notes, problems | Literata | 17 / 28 | 400 |
| Underlay | Literata italic | 20 / 32 (phone 17 / 26) | 400 |
| Question entry | Literata italic | 16 / 25 | 400 |
| UI | Literata | 15 / 22 | 400 / 500 / 600 |
| Small, captions, lyrics, labels | Literata | 13 / 18–20 | 400 (italic for markings) |

**Rules.**
- **Nothing a student reads is below 13 px.**
- Figures: `font-variant-numeric: tabular-nums lining-nums` for counters, durations and tables.
- No `text-transform` on tested strings.

### 5.3 Grid and spacing

- An 8 px rhythm with a 4 px half step.
- Reading measure: 62–68 ch (answers fit the panel; the notes page 68 ch; reading view 72 ch, 92 ch in wide).
- Header 56 px; stage foot 92 px; panel header 56 px.
- Home padding 36 / 48; course padding 40 / 48 / 80 / 96.
- Staves: home staff gap 9 px (row 150 px); course stave 9 px (168 px); deck mini-stave 5 px; viewer strip 8 px;
  session bar 5 px; return rhythm 6 px. Glyph font-size is always 4 × the staff gap (SMuFL: 1 em = 4 staff spaces).

### 5.4 Glyphs and icons

**The SMuFL code points used** (all in the subset):

| Group | Glyphs |
|---|---|
| Navigation signs | segno E047, coda E048, D.S. E045, D.C. E046, fermata E4C0 |
| Barlines | repeat left E040, right E041, both E042, dots E043; barlines E030–E034 |
| Noteheads | whole E0A2, half E0A3, black E0A4, X E0A9 |
| Notes | whole E1D2, half up E1D3, quarter up E1D5, eighth up E1D7, flag E240 |
| Rests | whole E4E3, half E4E4, quarter E4E5, eighth E4E6; multi-measure rest parts E4EE–E4F1 |
| Articulations and pauses | accent E4A0 / E4A1, staccato E4A2, tenuto E4A4, breath mark E4CE, caesura E4D1 |
| Brackets | bracket E002–E004, brace E000 |
| Figures | time-signature digits E080–E089 (multi-measure rest numbers); metronome E1D5 / ECA5 / ECA7 / ECB7 |
| Dynamics | p E520, m E521, f E522, mf E52D, sf E536, sfz E539; hairpins E53E / E53F |

**Icons.** Solid shapes built from engraving glyphs, with no uniform-stroke outlines. The SVGs are in
`mockups/parts.js` `ICON`.

| Control | Icon |
|---|---|
| Sidebar | the system bracket |
| Search | the half-note magnifier |
| More (⋯) | three staccato dots |
| Close (×) | the X notehead |
| Attach a photo | a solid camera silhouette with a cut-out lens |
| Dictate | a quarter note |
| Open the tutor | the repeat barline |
| Star | ★ / ☆ (text, as classic) |
| Fold | ▾ (text, as classic) |
| Play / Stop | ▶ / ■ in their text labels |
| Arrows | ‹ › in Bodoni Moda |

### 5.5 Deck states as note values

Every place a deck state shows draws it as a note value: the home `.dots`, the course page's state mark, the sidebar,
the drill setup. The more ink, the further along.

| State | Glyph | Colour | Title (tested) |
|---|---|---|---|
| new | whole note E1D2 | ink-2 | "Not started" / "TAG: new" |
| started | half note E1D3 | ink | "Started" / "TAG: started" |
| read | quarter note E1D5 | ink | "Read · solve one to finish" / "TAG: read" |
| solved | eighth note E1D7 | ink | "Solved" / "TAG: solved" |

Each mark is the tested span with its `title`, containing an `aria-hidden` SVG `text` (see `drawDots()` in `segno.js`).

### 5.6 Slide framing and the glare plan

**Framing.**
- Two vertical barlines, 1.5 px ink, 9 px outside the image, the full image height. On the last slide the right one is
  a final barline.
- The bar number is above the left barline.
- No closed frame, nothing at the corners, nothing on the image. Light mode needs nothing else: white slide on heather
  is a 1.4 : 1 luminance step.

**Glare (dark mode):**
1. `filter: brightness(.86)` on `.slide-img` and thumbnails: a uniform dim, allowed down to 0.8.
2. The stage is `--stage #2A1F2B`, the lightest dark surface, not the ground `#180F1A`.
3. Barlines, strip and underlay sit in lavender ink near the slide, stepping the eye down.

Result: the slide (white × .86) against the stage is about **11.3 : 1**, against classic's 14.7 : 1. Nothing else
changes on the slide, and there is no vignette or glow (forbidden).

---

## 6. The motion system: in tempo

The tempo is ♩ = 96: a quarter note is 625 ms, an eighth 312 ms, a sixteenth 156 ms and a thirty-second 78 ms. Two
easings:
- *legato* `cubic-bezier(.45,0,.2,1)` for structure;
- *staccato* `cubic-bezier(.2,.9,.3,1)` for confirmations and entries.

| What | Duration | Easing | Notes |
|---|---|---|---|
| Hover / press colour | 78 ms | staccato | colour only |
| Page entry (deeper / back) | 156 ms | legato | translateX ±24 px → 0, opacity 0 → 1, on the new `#main` content only |
| Tutor panel open / close, sidebar push | 156 ms | legato | width |
| Phone sidebar | 156 ms | legato | translateX; the scrim fades 156 ms |
| Text panel desktop / phone sheet | 156 / 312 ms | legato | height / translateY |
| Menu, search, toast | 78 ms | staccato | opacity |
| Dialog | 156 ms | legato | opacity |
| Drawing part entry | lands on the next 16th, fades in 78 ms | staccato | opacity only, whole part |
| Non-latest parts falling back while cueing | 156 ms | legato | opacity 1 → .38 |
| Cue note engraved | with its part, 78 ms | staccato | opacity |
| Slur change | cut on the sentence change, then 78 ms | staccato | opacity 0 → 1 of the new arc |
| Underlay line change | cut, then 78 ms | staccato | opacity |
| Return rhythm | one note per eighth (312 ms), left to right, once, when the result appears | staccato | non-blocking |
| Strip notehead engraved at 500 ms (seen) | 78 ms | staccato | opacity |
| Session bar step change | 78 ms | staccato | the accent moves; noteheads swap |

**Never moves:** the slide (it swaps instantly), reading text (streamed text appears without fades), the score once
drawn, the strip except the 78 ms engraving, the thread when you have scrolled away, and the rehearsal letters. No
animation loops anywhere, nothing pulses, nothing is drawn on.

**Reduced motion.** Under `prefers-reduced-motion: reduce`:
- every CSS transition and animation duration is set to 0.01 s or less (the suite checks every element);
- drawing entries and cue notes appear instantly at their cue (no quantising wait);
- the return rhythm appears whole;
- page entries are cuts.

Every state is the same as with motion; only the transitions vanish.

**Motion while reading, per hour (a 3-hour night):** stepping slides moves nothing but one notehead. Each answer moves
its drawing parts (≈ 4 entries) and the slur and underlay (≈ 1 change per sentence while read aloud). There are no
ambient effects, so there is nothing to pause when the tab is hidden.

---

## 7. Signature moments, frame by frame

**1. The night before: the score (home).** The page arrives with a 156 ms entry, then is static.
- The eye lands on "ECON 101 Quiz 2 · tomorrow" (the largest type).
- Below, the shortest stave: tonight's bar holds 3× between repeat signs and ELA-1, ELA-2, TAX-1 as lyrics, then the
  fermata "Quiz 2 tomorrow".
- CS 201 starts its plan the evening after the quiz and ends at "Exam 1 in 8 days".
- MATH 210 rests 8 evenings, plays three decks, rests 10, runs, and ends at "Final exam ~in 23 days".

There is no animation; the image is the moment. (`shots/home-*.png`)

**2. The voice and the drawing (`viewer.html#voice=4,5,6`; `shots/viewer-voice*.png`).**

| Time | What is on screen |
|---|---|
| 0.0 s | "Getting the voice ready…", the fermata over "Thinking…" |
| 1.1 s | The heading and sentence 1 appear; the underlay under the slide reads the sentence with a slur; the thread's sentence carries the same slur |
| 9.2 s | The spoken-only line "Here is the picture: demand falling, supply rising, and the point where they cross." appears **only** as underlay ("spoken only · not in the text"); the drawing is put up with its four parts *tacet*; a slur arches over the drawing |
| 12.0 s | "The demand curve slopes down while supply slopes up." Demand and supply enter on the next sixteenth, whole, in their own colours; cue notes 1 and 2 are engraved in the margin at their heights; both carry accents |
| 14.9 s | "They cross at the equilibrium, where the price line meets both." The equilibrium and price line enter (cue notes 3, 4, accents); demand and supply fall back to .38 |
| 18.3 s | The reading ends: everything shown, no accents, the cue notes 1–4 remain as the record; the underlay clears; Copy, ▶ Play and the what-next links appear |

Reduced motion: the same frames, with every change a cut.

**3. A mistake becomes a repeat** (`shots/practice-*.png`). Check → the fermata ("Marking your work…") → the verdict,
the accented chip "Algebra slip", the feedback → "Saved to review · back tomorrow" under a repeat sign → the return
rhythm draws its five notes, one per eighth: tomorrow, +3, +7, +14, +30, retires.

---

## 8. The data mapping

### 8.1 Home score: computed in the browser from `/api/home`

| Sign | Source |
|---|---|
| Course stave and its name | `courses[]` (`code`, `title`); the lead stave (accent code and fermata) is `suggested` |
| Deck note values (`.dots`) | `topics[].decks[]` where `slides > 1`, by `state` (NAV-043) |
| Bars (evenings) and the fermata | `next.days` (≤ 28 drawn; beyond, a caesura); none if `next` is null; *senza misura* if `next.days == null` |
| Exam words | `next.name`; the when-word from `whenText(next)` (classic's function); the date from `next.date` (ISO → "Tue 24 Nov"), "~" if `next.approx`, " · scope assumed" if `next.assumed` |
| Repeat in tonight's bar and "N×" | `reviews.count` |
| The resume note (accent) and the segno on the course page | `resume` (`deck`, `slide`) |

**The plan (lyrics).**
- The decks in scope are the lecture decks whose `week` is in `next.weeks` ([lo, hi], the same rule as the hub's
  "covers"). The work left is those in scope with state `new` or `started`, in lecture order (`courseDeckOrder()`), with
  the resume deck first if it is in scope.
- **Start evening.** Sort courses by `next.days` (dated first). The soonest starts at bar 1. Each next course starts the
  evening after the previous course's exam: `start = min(prevDays + 1, max(1, days − n + 1))`, where n is its number of
  decks left. If n is more than the evenings available, put `ceil(n / evenings)` decks per bar from `start`.
- **Run.** If the last evening before the exam (bar `days`) is free and `days ≥ 3`, mark it "run" (a half note in
  accent: the Exam drill suggestion).
- **Rests.** Runs of three or more free bars become a multi-measure rest with "N evenings".
- **Geometry.** `dayW = clamp(22, (W − keyW − bar1W − labelW) / (maxDays − 1), 64)`, where `maxDays` is the furthest
  dated exam (≤ 28). Tonight's bar is 164 px; `labelW` is 170 px; `keyW` is §4.2. On the phone, see §4.2 (compact parts
  proportional to days over the horizon).

The plan is a suggestion and says so in the legend. It is recomputed on every home visit (NAV-044). Nothing is stored.

### 8.2 Tonight's programme

| Row | Computation |
|---|---|
| I Review | `reviews.count` and `reviews.minutes` |
| II New slides | the resume deck's remaining slides (`slides − resume.slide + 1`) plus the other decks planned for bar 1, each × 1.5 min, rounded, shown "ca. N′" |
| III Practise | ca. 12′ (3 × 4 min); IV Mixed ca. 5′; V Note 1′ |
| Total | the sum, "ca. N′" |
| Current movement (in a session) | `APP.session.step` |

### 8.3 Everything else

| Sign | Source |
|---|---|
| Strip noteheads (viewer) | `/api/deck` `state.seen` (already fetched with the deck), plus the 500 ms seen event (`api/seen` reply `state`) |
| Strip current notehead | `APP.n` |
| Strip and mini-stave repeats | `/api/reviews?course=` (items due today, by `deck`), fetched once per course view; refreshed after a review result |
| Course mini-staves | `state` word for new / read / solved; `/api/deck` `state.seen` for started decks, lazily per opened topic |
| "ca. N′ left in this deck" | `deck.slides`, `APP.n`, 1.5 min per slide |
| Rehearsal letters (topics) | topic index in course order (A…); "Not sorted yet" has none |
| Rehearsal letters (answers) | answer index in the chat (A…) |
| Cue notes | the answer's cue parts (`cueParts()`), in order of first mention |
| Slur and underlay | the speaker's glow spans (`.spoken`) and spoken-only `[say:]` pieces (§11.2) |
| Return rhythm | the fixed rule (1 · 3 · 7 · 14 · 30, retire after five clean). **Never an item's step.** |
| Breath mark | `APP.session.started` (localStorage `session`), plus `session.breathAt` (new key inside the same stored object) |

**Never drawn:** a review item's step or future date, a hinted flag after reload, a mistake that isn't due today, or a
"your note from last time" (REV-015 cannot be fixed in the page).

---

## 9. Accessibility

**Every sign carries its word:**

| Sign | Its word |
|---|---|
| Fermata | the exam's name, when and date |
| Repeat signs | "N×" and "mistakes due back"; on the course page "N× due"; in practice the saved line |
| Rests and multi-measure rests | "nothing planned", "N evenings" |
| Note values | their `title`s and the legend |
| Accent notehead | "tonight" (bar 1), the strip's highlighted number, "bar n of N" |
| Segno | "dal segno: where you left off" |
| Coda | "End of TAG" |
| Cue notes | their numbers; the drawing's `aria-label` keeps classic's semantics |
| Slur | none needed: it is emphasis, and `.spoken` keeps its role; the underlay caption says "the tutor, reading aloud" |
| Session bars | their tested labels |

**Screen readers.**
- All notation SVGs are `aria-hidden="true"`. The meaning lives in real text: links, buttons, titles, labels.
- The underlay is `aria-hidden` (it duplicates the thread).
- The legend is `aria-hidden`; its words are in the marks' titles and the tested labels.

**Keyboard.** Every tested shortcut stays. Strip bars are buttons ("Go to slide n") in a `role="group"` named "Slides".
Session bars are the tested buttons.

**Focus.** A 2 px accent outline everywhere, never removed.

**Touch.** ≥ 44 px targets on phones, including strip bars (min-width 44 px on phones), menu rows, segmented options
(44 px tall on phones) and the downbeat (56 px).

**Contrast.** §5.1: every text pair ≥ 5.4 : 1.

**Reduced motion.** §6.

---

## 10. Performance

- **Fonts:** 247.6 KB in total (budget 600 KB). Five woff2 files: preload Literata roman and Segno Glyphs; Bodoni and
  the italic load on demand.
- **Own JS beyond the forked app:**
  - `notation.js` ≈ 14 KB: the engine from `mockups/segno.js`;
  - `staging.js` ≈ 6 KB: slur, underlay, cue notes, entries clock;
  - `score.js` ≈ 6 KB: the plan and programme.

  Far under 400 KB.
- **Rendering cost:**
  - SVG staves are built once per page render (home: a few hundred nodes);
  - the strip is rebuilt only on a slide step, deck change or seen event (one `innerHTML`);
  - slurs are recomputed only on a glow change or `.msg-a` resize;
  - entries use one `setTimeout` per part, aligned to the beat; no rAF loops.
- **Nothing runs while idle:** no timers except the once-a-minute breath check during a session, and the hub's
  existing polls.
- **Images:** slides only (cached); no decorative images.

---

## 11. The implementation plan

### 11.1 Start

1. Copy `static/index.html`, `app.js`, `style.css`, `visuals.js`, `drafts.js` and `pcm-worklet.js` into
   `designs/segno/`. The fonts are already in `designs/segno/fonts/`. `vendor/` is served from `static/`; do not copy
   it.
2. Write `design.json` (§12). Change the favicon in `index.html`: a 32 × 32 SVG with
   `<rect width="32" height="32" rx="7" fill="#742b7f"/>` and a segno drawn in `#f1eaf2` (the guard rails want the
   icon fill to be the performance ink).
3. Run the suite at once (`$env:TUTR_DESIGN='segno'; npx playwright test` from `tests/e2e`). It must pass before you
   restyle anything.

### 11.2 New modules (plain scripts, loaded after `visuals.js`, before `app.js`)

**`notation.js`** is the engine: lift `mockups/segno.js` as it is. It holds:
- `SG` (code points), `glyph`, `word`, `lines5`, `bar`, `repStart`, `repEnd`, `finalBar`, `mmr`;
- `courseStave`, `compactStave`, `scoreSystem` (the home score), `drawDots`;
- `stripSVG`, `miniSVG`, `sessionSVG`, `returnRhythmSVG`;
- `slurOver`.

Every builder returns SVG markup that uses the CSS classes in §11.4. Generalise the inputs to take API objects (§8)
instead of the mockups' literal arrays.

**`score.js`** holds the plan and the programme (§8.1, §8.2):
- `planCourses(home)` returns, per course, `{ days, undated, noTest, reviews, plan: [{bar, tag, current}], run, exam,
  when, date, lead }`;
- `programme(course, session)` returns the five rows and the total;
- `fmtDate(iso, approx)` returns "Tue 24 Nov" / "~15 Dec".

**`staging.js`** holds the voice and drawing staging:
- `entryClock(root)`: per live answer, `t0` set at the first text;
- `enterPart(part, root)`: removes `.cue-hide` on the next 16th, fades 78 ms, engraves the cue note, sets accents;
- `engraveCue(fig, part, n)`;
- `accentParts(root, parts)`;
- `slurs.update(root)` / `slurs.clear(root)`: the overlay over `.spoken`;
- `underlay.show(html | {say})` / `underlay.clear()`;
- `wrapFigure(svgEl)`: wraps a drawing in `.figure` with its `.cues` margin.

Lift from `mockups/parts.js` (`placeCues`) and `mockups/voice.js` (`placeCuesMulti`, `drawSlurs`).

### 11.3 What changes in `app.js`, function by function

Keep every id, class, role, name, title and text the tests use (§11.6). Add classes and elements freely.

**Home and course**

| Function | Change |
|---|---|
| `showHome` | Build `.home-head`: left, the three tested elements in the same order; right, `section.programme` (§4.2). Then `div.courses.score` with one `a.course-row` per course: `.name` (`b` > `span.code` + `span.title`; `span.sub`), `dotsFor(c)`, `span.staff-wrap`. Then call `scoreSystem()` after layout (`requestAnimationFrame`) and on resize (throttled to the next frame). Empty library: §4.2. The phone uses `{ phone: true }` geometry. |
| `dotsFor` | Same group, title, label and dot titles; each dot gets `drawDots()`'s SVG. |
| `reviewLine` | Unchanged text; style only. |
| `showCourse` | Header plus the exam line (same texts). Add `div.own-stave` with the course's stave. Actions: `.btn` **"Start session"**; `p.under` review line; the Continue link with the segno SVG and the italic note; **"Exam drill ›"** with its note. Topics: the toggle button gets `span.rl` (A…), `span.tname`, `span.cover`, the count, `span.tog`. Deck rows via `deckRow`. Practice and notes as before. |
| `deckRow` | Prepend `span.mini` (`miniSVG`). The state mark becomes a note value (§5.5), keeping `title` = state label. After render, fetch `/api/deck` for started decks in opened topics and redraw their minis. Repeats come from one `/api/reviews?course=` call per course page. |
| `renderSidenav`, `sidenavDeck`, `markSidenavSlide` | Rehearsal letters on topic summaries, note-value marks, a mini-stave for the open deck, the current `.sn-slide.here` row with an accent notehead (§4.1). |

**Viewer**

| Function | Change |
|---|---|
| `buildViewer` | Inside `#stage-main`, the image lives in `div.slide-frame` with `span.barno` (`.rl` + number + "TAG · bar n of N"), `span.left-mark`, `span.bl.l`, `span.bl.r`. Keep `.slide-img`; `showSlide` must still find it with `$(".slide-img", sm)`. Add `div#underlay.underlay` (`aria-hidden`) after the frame. In `.stage-foot` add `span.strip-name` and `div.strip` (`role="group"`, `aria-label="Slides"`) before `#counter`. Keep `.mob-arrows` with its **"Previous slide"** / **"Next slide"** buttons, `#counter-m`, `#counter` and `#text-btn` as they are. |
| `showSlide` | Update `.barno`, `.left-mark`, the final-barline class on the last slide, and the strip (`stripSVG`, one `innerHTML`). End card markup per §4.5 (keep `h2` "End of TAG", the sentence, **"Try one"** and the deck links with their exact texts). Missing image: add the italic tacet note element behind the image. |
| `fitSlide` | Subtract 36 px of width for the barlines, plus the underlay's reserved 96 px of height while `#underlay` is non-empty. Keep the 1.5× cap and the portrait rule. |
| `toggleZoom` | CSS hides `.barno`, `.left-mark` and `.bl` under `.zoomed`. |
| Strip clicks | A delegated click on `.strip` bars calls the same in-place slide change as the sidebar's slide list (no history entry). |

**Tutor**

| Function | Change |
|---|---|
| `renderTutor` | Panel head: `h2` "Tutor", `#tutor-where`, `readTools()`, Read / New chat / Print, ⋯ and × (icons §5.4). `scopeSwitch()` and `viewSwitch()` add `span.nh` on the checked option. Ask area: `#ask-input` row, then the switch row (Answers switch, attach, dictate, **"Ask"**), then `voiceRow()`. The closed ask bar keeps **✦**, the box, attach, dictate, **"Ask"** and **"Open the tutor"** (the repeat-barline icon). |
| `setupResizer` | Unchanged behaviour; the `.resizer` is styled as the repeat barline. |
| `composeBox` | Return the pieces so `renderTutor` can lay them out in two rows. Keep `#ask-input`, `#ask-send` (`.ghost` while empty), `#ask-photos`, the dictate button (`.on` while listening) and all placeholders. |
| `drawThread` | Number the answers: `answerEl(m, isLast, letter)` adds `span.rl` with the letter (A, B…; after Z, AA…). Add `.has-head` when the rendered body starts with a heading. `.earlier` as §4.6. |
| `answerEl`, `answerView` | The same letter on the live answer. `answerView` calls `staging.wrapFigure()` on every svg, mermaid or plot drawing it puts up, and starts `entryClock` at the first text. |
| `svgStream`, `penOn` | **Remove the pen draw-on** (`.pen`, `.pen-fade`). Elements appear whole as they arrive. Cued parts stay `.cue-hide` until `enterPart()`. |
| `applyCues`, `showCues`, `litOnly`, `endCues` | Keep their class logic (`.cue-on`, `.cue-hide`, `.cueing`, `.cue-part`; the tests check them). Add the engraving: when a part leaves `.cue-hide`, call `engraveCue`; when `.cue-on` changes, call `accentParts`. Remove the amber glow rules from the CSS. |
| `tapCues` | Unchanged; it re-accents. |
| `glowText`, `followed`, `keepInView` | `.spoken` stays the class. Call `slurs.update(root)` after every change and `slurs.clear` at the end. **No background.** |
| `speaker` (VOICE-018…) | When a piece starts playing, call `underlay.show()` with the piece's rendered sentence HTML, cloned from the `.spoken` spans with buttons replaced by spans; or with `{say: text}` when the piece is a spoken-only line. Clear on end, stop or fail. |
| `voiceRow`, `voiceSet` | Markup unchanged; styles only. |
| `dictateButton`, `dictShow` | The quarter-note glyph when idle; while listening, the button shows **"■"** on an accent fill (`.on`); while writing, "…". Texts and titles exactly as classic. |
| `tutorAsk` | The waiting line gets the fermata SVG as its first child: `p.waiting` keeps its text. Fix `failed-question-text` (§11.5). |
| `liveTurn` | The two-notehead "desk partners" mark before the waiting text of another device's turn. |
| `openSide`, `sideAsk`, `closeSide`, `sideBack` | *Ossia* styling and header (§4.6.6). Fix `side-followup` and `read-closes-side` (§11.5). |

**Practice, reviews, session, menus and the rest**

| Function | Change |
|---|---|
| `startPracticeInPanel` | The thumbnail inside two barlines (the final barline when it is the last slide). Head **"Practise"** / **"Mixed problem"**, then "étude", then × (**"Back to the slide"**). |
| `runPractice` | The waiting fermata; hints with a 3 px ink left rule and the markings (§4.8); `textarea.answer` styling. |
| `resultEl` | The mistake chip with the accent glyph; the saved line with the repeat-start glyph; then `returnRhythmSVG()` and its caption **after** the `p.saved` element (keep `p.saved`'s text exact); "fine: this deck is solved" when `r.correct && !r.hinted` and the deck became solved. |
| `showReview` | The counter between repeat glyphs; the clean-pass line (not `.saved`); done cards §4.9. |
| `renderSessionBar` | One `sessionSVG()` as the background of the bar. Over each bar, the tested button (absolute, full bar area, transparent) with its label text visible inside. Plus the breath-mark button (§4.1). |
| `showNoteStep` | Styles; "Session done" per §4.10. |
| `openMenu`, `showUsage`, `showPhoneQr`, `sendFromPhone`, `showUpload` | Styles per §4.1 and §4.8. |
| `showHistory` | **New** (fix `history`, §11.5). |
| `toast` | Styles. |
| `openDrillSetup` | Topic groups under rehearsal letters; the D.C. glyph beside "From the start up to…". |
| `printChat` | The part header line; the rehearsal letters in print. |

### 11.4 CSS architecture

Rewrite `style.css` as one file in this order. Lift from `mockups/segno.css` and `mockups/segno-viewer.css`:

1. `@font-face`
2. tokens (light, then `prefers-color-scheme: dark`)
3. base (body, type, links, focus, `.g` glyph class)
4. chrome (header, crumbs, icon buttons, buttons, chips, rehearsal letters)
5. notation SVG classes (`svg .staff`, `.barline`, `.barline.strong`, `.thick`, `.sg`, `.ink`, `.ink2`, `.acc`, `.w`,
   `.lyric`, `.lbl`, `.soft`, `.barno`, `.cnt`, `.num-lbl`, `.exam`, `.hairpin`, `.slur`, `.sess-lbl`…)
6. session bar
7. home
8. course page
9. sidebar
10. viewer (stage, slide frame, arrows, underlay, stage foot, strip, transcript, zoom, end card)
11. separator
12. tutor panel
13. thread and answers
14. answer rendering (tables, terms, citations, spoilers, details, code)
15. figures, cue notes, cue states (remove classic's glow and pen rules)
16. plots and mermaid
17. ask area, slash list, photos, voice row, dictation
18. side sheets
19. practice, result and return rhythm
20. reviews, note step, done cards
21. dialogs, menu, search, toasts, QR
22. phone (`@media (max-width: 760px)`)
23. the `.tutor` container queries
24. `prefers-reduced-motion`:
    `*, *::before, *::after { transition-duration: .01s !important; animation-duration: .01s !important; }`, and
    staging.js reads `matchMedia` to skip quantising
25. print

### 11.5 The fixes declared in `design.json`

Read each test before you change anything; they are the acceptance criteria.

1. **`history`** (tests `01-navigation/menu.spec.ts` around lines 280–310, `02-tutor/chats.spec.ts` around lines
   340–420; spec NAV-092, CHAT-013, CHAT-014). Implement `showHistory()` with the `#history-dlg` in `index.html`:
   - the title **"History · CODE"** or **"History"**;
   - the list from `GET /api/chats` (current course, or all on home), starred first, each group newest first;
   - each `.hist-row`: the star toggle (`POST /api/chat/update {id, starred}`), the title (click to rename through the
     same field as the chat bar; `/api/chat/update {id, title}`), `CODE · DECK · N question(s) · date · Open ›`
     (`POST /api/chat/open` then go to the course's resume deck with the panel open), and **Delete** with
     `confirm("Delete this chat?")` (`POST /api/chat/delete`);
   - empty states as in §4.1.
2. **`error-red`** (`02-tutor/streaming.spec.ts:284`, plus LIVE-004 and SIDE-008). `.err` text colour is `--err`
   everywhere `p.err` appears.
3. **`search-escape`** (`01-navigation/chrome.spec.ts:279–300`). In the search input's `keydown`, on Escape:
   `e.preventDefault(); e.stopPropagation(); closeSearch();`. The document-level Escape handler must return at once
   when the event came from inside `#search` or was already handled, so the ⋯ menu, zoom and the Text panel stay as
   they were.
4. **`failed-question-text`** (`02-tutor/streaming.spec.ts:294`). When `tutorAsk` fails and the Ask box is empty, put
   the question's text back into `#ask-input` and push it into the shared draft (`draftTyped`), so the test's
   `toHaveValue` sees it. Photos already come back (ERR-003).
5. **`side-followup`** (`02-tutor/side.spec.ts:119`). In `sideAsk`, if the side answer is still streaming, keep the
   follow-up in a queue (and in the box) and send it when the current side answer ends. Never drop it.
6. **`read-closes-side`** (`02-tutor/side.spec.ts:231`). The handler that closes side sheets on "a tap on the chat above
   the sheet" must only count clicks inside `#thread`, never on `.panel-head` controls such as **"Read"**.

**Not declared:**
- `new-chat-during-answer`: possible on the page side, but it touches live sync. Add it only if you make its test pass,
  and then declare it.
- `review-note` and `drill-blank`: hub-side, so they cannot be fixed.

A fix that passes without being declared fails the run, and a declared fix that fails also fails the run.

### 11.6 Contract checklist (verify each against `tests/e2e/specs`)

**Hooks** (BRIEF §5.4): all kept with their meaning. Especially:
- `#main`, `#thread`, `.ans` / `.ans.live`, `.msg-q`, `.msg-foot`, `.chat-bar`, `.earlier`, `.waiting`, `p.err`;
- `#counter`, `#counter-m`, `#transcript`, `#text-btn`, `#stage-main` (+ `.zoomed`), `.viewer` (+ `.reading`,
  `.read-wide`), `#next`;
- `#tutor`, `#tutor-where`, `#ask-input`, `#ask-send` (+ `.ghost`), `#ask-photos`;
- `#session-bar` segments (`.done`, `.current`);
- `#search-results` (+ `.sel`), `#menu-btn`, `#nav-scrim`, `#slides-only-row`, `#voice-row`, `#voice-state`,
  `#print-root`, `.toast`;
- `.katex` / `.katex-display`, `.spoken`, the cue classes, `.cue-svg`;
- `.side-anchor`, `section.side-sheet`, `.spoiler` (+ `.shown`), `.mermaid-box`, `svg.plot`, `.sheet-box`, `.vis-note`;
- `.topics section` with toggle buttons, `.topic`, `.courses a`, `.practice-list` (+ `.open`), `.result`;
- `.sn-slide` (+ `.here`), `.hist-row`, `.drill-topic`, `.panel-head`, `.panel-actions`, `.notes-line`;
- the dictate `.on`, `img[alt="Slide n: …"]`, `link[rel=icon]`, the svg cue ids.

**Words.**
- Every string in §4 that is **bold-quoted** stays exact.
- The ✦ stays in the ask bar.
- Do not put `text-transform` on tested strings.
- The new words are all additions: "tonight", "N×", "N evenings", "run", "cresc.", "Tonight", "five movements",
  "attacca", "ca. N′", "dal segno…", "a full run…", "étude", "tacet…", "the tutor, reading aloud", "spoken only · not in
  the text", "retires", "Take ten", "Fine", the legend.

**Home paragraphs.** `#main p` nth(0) is the next-test line and nth(1) the review line. The programme is a `section`
with `h2` and `ol`; the legend is a `p` **after** the score (allowed: only nth(0) and nth(1) are pinned).

**Layout relations.**
- Desktop:
  - the side arrows are visible, and `#counter` is under the image;
  - the brand is visible;
  - the tutor is a right-hand `complementary` with a `separator` (keys ±40, min 300, max 75 %, double-click reset,
    width remembered);
  - the sidebar pushes `main` (no backdrop);
  - the slide is fitted and ≤ 1.5×; `Z` and double-click toggle 2×.
- Phone:
  - the brand is hidden; the footer holds **"Previous slide"**, `#counter-m`, **"Next slide"** and `#text-btn` under the
    slide; the side arrows are hidden;
  - taps on the slide halves and swipes step slides;
  - `#transcript` is a bottom sheet at 70 % of the viewport (within the 60–80 % the tests allow);
  - the sidebar sits over the page with `#nav-scrim` and starts closed.

**Theme.** The body background is exactly `rgb(228, 216, 229)` in light and `rgb(24, 15, 26)` in dark. There is no
theme button.

**Reduced motion.** Every duration is ≤ 0.01 s.

**NAV-043.** Exactly one titled mark per lecture deck with more than one slide inside each course link's group, and
nothing else titled inside it: the glyph SVGs carry no `<title>`.

### 11.7 Order of work

Run the suite after each step.

1. Copy, `design.json`, favicon, fonts, tokens, base and chrome. **Suite.**
2. Notation engine, plus home (score, programme, phone parts, empty and undated states). **Suite** (home, layout and
   user-data specs).
3. Course page (rehearsal plan, minis, lazy seen data, repeats). **Suite.**
4. Viewer (slide frame, barlines, strip and its clicks, end card, Text panel, zoom, phone footer). **Suite** (viewer and
   layout specs).
5. Tutor panel, thread and answers (rehearsal letters, entries, waiting fermata, rendering styles). **Suite** (tutor
   specs).
6. Drawings: entries on the beat, cue notes, accents; remove the pen. **Suite** (`rendering.spec`).
7. Voice: slur overlay, underlay, voice row, dictation states. **Suite** (voice specs).
8. Practice, reviews, session bar with the breath mark, note step, drill setup, search, menu, dialogs, toasts, print.
   **Suite.**
9. The six fixes, one at a time, each declared as it passes. **Full suite.**
10. Phone, dark, reduced motion and print passes against the shots; 40-slide strip and six-course home checks; the
    performance check. **Full suite** (twice: NAV-096 is flaky).

### 11.8 Risks and mitigations

| Risk | Mitigation |
|---|---|
| The home score is too dense with long tags or many decks | The three-line lyric stagger; tags never truncated; rows grow to 168 px when a bar holds more than 3 notes. Above 28 evenings, a caesura. Test with 6 courses and 15 decks. |
| The underlay duplicates content and names | `aria-hidden`, buttons cloned as spans, ids stripped from the clone |
| Entry quantising delays a `.cue-on` the tests wait for | At most 156 ms; under reduced motion, none. The tests poll with seconds of timeout. |
| Slur geometry is wrong after reflow | Recompute on `.msg-a` ResizeObserver and on font load (`document.fonts.ready`); the overlay is `pointer-events: none` |
| Bodoni at small sizes | Never below 20 px; the rest is Literata |
| Fonts flash | Literata `swap` with preload; glyphs `block` (15.7 KB) |
| Hidden 300 px panel overflow | The container queries (§4.6.7); display maths scrolls |
| History tests' exact strings | Read the specs first |

---

## 12. `design.json`

```json
{
  "title": "Segno",
  "tagline": "Your semester as a score: every exam a fermata, every mistake a repeat.",
  "background": { "light": "rgb(228, 216, 229)", "dark": "rgb(24, 15, 26)" },
  "icon": { "fill": "#742b7f" },
  "fixes": ["history", "error-red", "search-escape", "failed-question-text", "side-followup", "read-closes-side"]
}
```

The file exists at `designs/segno/design.json`. Remove a key from `fixes` if its fix cannot be made to pass, and add
`new-chat-during-answer` only when its test passes.

---

## 13. Files

```
designs/segno/
  DESIGN.md                this plan
  design.json              identity, backgrounds, icon, fixes
  fonts/
    Literata-Roman.woff2     Literata-Italic.woff2
    BodoniModa-Roman.woff2   BodoniModa-Italic.woff2
    SegnoGlyphs.woff2        (Bravura subset, renamed per its Reserved Font Name)
    licences/  Literata-OFL.txt  BodoniModa-OFL.txt  Bravura-OFL.txt  NOTICE.txt

.agentTempWork/redesign/time/
  mockups/   home.html  course.html  viewer.html (#bottom, #w300, #voice=1–7)  practice.html
             segno.css  segno-viewer.css  segno.js  parts.js  voice.js
  shots/     home-*  course-*  viewer-*  viewer-bottom-*  viewer-300-*  viewer-voice4-*  viewer-voice5-*  viewer-voice6-*  practice-*
  scripts/   build_fonts.py  palette.py  (font build; contrast and OKLCH check)
```
