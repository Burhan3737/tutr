# SEGNO — build notes

The approved design (`DESIGN.md`) built as a working Tutr in `designs/segno/`. Every screen is in the score's world:
heather stock and one plum performance ink, Bodoni Moda for big words, Literata for everything read, Bravura's signs
(subset and renamed "Segno Glyphs"), flat colour throughout. Classic's behaviour (routing, streaming, voice, dictation,
live sync, drafts) is kept; markup and presentation changed around it.

## How to run

- The app: start the hub with `--design segno` (the launcher menu lists it as **Segno**).
- The design lab (fake AI and voice, the showcase library):
  `python .agentTempWork/redesign/lab/lab.py --port 8971 --design segno`
- The suite: from `tests/e2e`, `$env:TUTR_DESIGN='segno'; npx playwright test --workers 3`.

## Files

| File | What it is |
|---|---|
| `index.html` | classic's page: the segno favicon (plum `#742b7f` rounded square), font preloads, solid engraving-glyph header icons (system bracket, half-note magnifier, staccato dots), the new scripts |
| `style.css` | rewritten in DESIGN §11.4's order: fonts, tokens (light and dark), base, chrome, notation classes, session bar, home, course, sidebar, viewer, separator, tutor, thread, answer rendering, drawings and cue notes, plots, ask area, side sheets, practice, reviews, dialogs, phone, container queries, reduced motion, print |
| `notation.js` | the notation engine lifted from the mockups' `segno.js` (namespace `Notation`): staves, the home score system and bracket, deck-state note values, the viewer strip, mini-staves, the session stave, the return rhythm, slur paths |
| `score.js` | `Score`: the plan (one deck an evening up to each exam), tonight's programme, date and "when" words — computed in the browser from `/api/home`, never stored |
| `staging.js` | `Staging`: drawing parts entering whole on the 16th-note beat, cue notes engraved in a drawing's margin, accents, the phrase slur over `.spoken`, the underlay |
| `app.js` | classic's app, transformed function by function (DESIGN §11.3) |
| `visuals.js` | classic's, with plot series painted from the stylesheet (ink solid, performance ink dashed, then dash patterns) and Mermaid on the `base` theme with the design's tokens |
| `fonts/` | Literata, Bodoni Moda, Segno Glyphs, all SIL OFL (licences and the Bravura renaming notice in `fonts/licences/`) |

## What was built, screen by screen

**Chrome.** 56 px header on the stock: system-bracket sidebar toggle, "Tutr" in Bodoni, a staff-coloured rule, crumbs
(sideways-scrolling on phones), the half-note magnifier, staccato dots for ⋯. In a session the crumbs read
"Session · CODE" with "End session". The ⋯ menu is a flat card (checkboxes drawn as a square that fills with a
notehead). Search is a sheet with the topic's boxed rehearsal letter on each hit, the highlighted hit marked by an ink
rule and an accent notehead. Dialogs are flat panels with Bodoni titles and an X-notehead close. Toasts are flat. Errors
(`p.err`) are in the error red after a caesura.

**Session bar.** A stave of five bars I–V across the top: done bars hold a black notehead, the current one a
performance-ink notehead with an accent, the rest whole rests; durations from tonight's programme right-aligned in each
bar; *attacca* once at the left; a final barline. The tested step buttons lie over the bars. After 80 minutes a breath
mark and "Take ten" appear (checked once a minute; the break is remembered in the stored session).

**Home: the full score.** The three tested lines (Bodoni next-test head, the downbeat "Start session · CODE", the review
line) beside *Tonight's programme* (five movements with what each holds, durations in ′, the running step in accent,
done steps with a notehead). Below, one stave per course, bracketed: the instrument name, the deck states as note values
in the key-signature zone (whole/half/quarter/eighth = not started/started/read/solved), tonight's bar (repeat signs and
"N×" when reviews are due, the resume deck as an accented performance-ink note, "1 tonight"), one bar per evening with
the planned decks as notes and their tags as lyrics, rests and multi-measure rests ("N evenings"), "run" on the last free
evening, the exam's final barline and fermata with its name, when and date, and a crescendo hairpin; the legend below.
States: no test (dashed stave, "no test in your deadlines"), undated (*senza misura*), more than 28 evenings (caesura),
empty library (an empty stave with a whole rest). Phone: the lead stave in full, the other courses as compact parts.

**Course page: the rehearsal plan.** Bodoni code, italic title, the exam line, the course's own stave, the downbeat, the
review line, the segno before "Continue reading" (*dal segno*), "Exam drill ›" (*a full run*). Topics are rehearsal
sections (boxed letters; "Not sorted yet" has none) with the cover note ("in Quiz 2 · 1× due"), each deck a passage
with its mini-stave (bars = slides: seen noteheads, rests, the resume slide accented, a final barline when solved, repeat
signs with "N×" when reviews are due). Started decks fetch their seen slides when their section opens. Practice as a
list of its own, notes lines with underlined accent links.

**Sidebar.** Course switcher, the course in Bodoni, topics with rehearsal letters, decks with their note values; the
open deck shows its mini-stave and its slide list (italic bar numbers, the current row in accent with a notehead).

**Viewer.** The slide stands between two barlines (a final barline on the last slide), the rehearsal letter, the bar
number and "TAG · bar n of N" above the left barline, "ca. N′ left in this deck" above the right. At the foot: the deck's
name in Bodoni, the stave strip (one bar per slide, clickable, repeats when reviews are due, a coda), the counter, Text.
Bodoni ‹ › page turns. The end card is the coda ("End of TAG", Try one, the deck links, *attacca*). A missing image keeps
its barlines around a *tacet* note. Zoom hides the apparatus. The Text panel rises from the foot (a 70 % sheet on
phones). Dark mode dims the slide to .86 on the lighter stage (the glare plan). Phone: slide on top, the ‹ n / N › Text
footer, the strip as a sideways-scrolling row of ≥ 44 px bars, the ask bar at the bottom.

**Tutor.** The separator is a repeat barline (thin, thick, two dots). Head: Bodoni "Tutor", the italic where, Read / New
chat / Print, ⋯, the X notehead. "Work on" and "Answers" are segmented controls whose chosen option carries a notehead.
Questions are right-aligned italic entries closed by a barline; answers open with boxed rehearsal letters (A, B, C… in
the chat), Bodoni headings beside the letter, Literata 17/28, tables with ink and staff rules, dotted-accent terms, italic
accent citations, hidden answers as *tacet · tap to show*, a hairline over Copy / ▶ Play and the what-next links.
Waiting is a fermata (static), with two noteheads before it for another device's turn. The closed tutor is a flat ask
bar with ✦ and the repeat-barline "Open the tutor". Side questions are an *ossia* sheet (double rule, a small ossia
stave by the label). Dictation: a quarter-note button that inverts to performance ink while listening. Reading view,
print (a performer's part with rehearsal letters), and the read-only earlier chat page are styled to match.

**Drawings.** No draw-on: a named part enters whole on the next sixteenth of the answer's beat clock (♩ = 96), fading in
78 ms; a cue note (notehead and number, in order of first mention) is engraved in the drawing's margin at the part's
height; the parts named by the latest sentence carry an accent (>) and the others fall back to .38. At the end everything
shows, nothing is lit, and the cue notes stay as the record of the build. Plots are drawn in ink and performance ink;
Mermaid in the tokens.

**Voice.** The spoken sentence gets a phrase slur (an arc per line, open-ended at wraps), never a background. While an
answer of the open course is read aloud, the underlay under the slide shows the line being heard (with its own slur,
"the tutor, reading aloud"), including the spoken-only lines ("spoken only · not in the text") that appear nowhere else.
The voice row: Speaking… in accent, ■ Stop, Voice and Speed.

**Practice (the étude).** The thumbnail between barlines, "Practise · étude", the problem, the working field opened by a
barline, the camera glyph in accent, hints as performance markings ("poco a poco: a nudge, not the answer", "più mosso:
the first step"), the verdict, the mistake chip with an accent, the saved line after a repeat-start sign, then the
**return rhythm** (the review rule: tomorrow, +3, +7, +14, +30, retires; its notes appear one per eighth), "fine: this
deck is solved" when a clean solve finishes the deck.

**Reviews, session steps, drill.** The review counter between repeat signs ("mistakes due back tonight"); a clean pass
closes the repeat ("the repeat closes: it comes back further apart"); done cards under a coda (a whole rest when nothing
was due). The note step in Bodoni; "Session done" under *Fine* with "tonight: ca. N′". The drill setup groups decks under
rehearsal letters, with *da capo* beside "From the start up to…".

## Deviations from DESIGN.md (and why)

1. **Glyphs inside tested text are drawn by CSS, not SVG `<text>`.** The tests read the exact text of answers, waiting
   lines, errors, the Continue link, topic headers, review counters and hint labels, and count the SVGs inside dialogs
   and Mermaid boxes. So the answers' rehearsal letters (`data-rl` + `::before`), the waiting fermata, the error caesura,
   the cue notes and accents, the repeat signs around "1 of 3", the topic letters and cover notes, and the deck-state
   marks on deck rows and in the sidebar are CSS pseudo-elements (or masks); they look as designed. The SVG notation
   (staves, strip, mini-staves, session bar, return rhythm) is used where no test reads the text.
2. **Markup order in a few rows.** Topic headers keep "›" first in the markup (tests pin "›Name0/1") and the grid shows
   it last; deck rows put the mini-stave last in the markup (their text must start with the tag) and the grid shows it
   first; the segno before "Continue reading" sits outside the link (its text and name are pinned exactly).
3. **Home rows keep the folder order** (NAV-002 pins it). The lead course is marked by its accent code and fermata, not
   by being first; on the phone "1 tonight" marks the lead (full) stave.
4. **Tutor drawings sit on a light plate** (`--plate`) in both themes. The tutor is told to draw "dark strokes on a white
   background", so on the dark panel a real drawing would vanish; the mockup's drawing used `currentColor`.
5. **The QR code is always plum-black on the light stock**, also in dark mode (an inverted code scans badly on some
   phones). DESIGN asks for `--ink` on `--panel`, which inverts in dark mode.
6. **Session bar labels have a stock-coloured knockout** behind them so they read where they cross the staff lines.
7. **Text selection is a neutral staff tone**, not performance ink (the accent never fills a background).
8. **The plan includes one-slide lecture decks** as work left (they get no dot, per NAV-043).
9. **A spoken line that covers a drawing** gets the underlay ("spoken only · not in the text") but no slur over the
   drawing in the thread: classic's block finder doesn't locate a streamed drawing, and I kept that logic as it is.
10. **Nested side sheets** don't visibly stack: classic shows one sheet at a time (‹ restores the previous one).
11. **The strip's 500 ms engraving** shows when you move on: the current bar keeps its accented notehead meanwhile.
12. **On a narrow slide** (under ~300 px: a phone with the tutor open while the underlay shows) the "ca. N′ left in this
    deck" marking steps aside so it doesn't collide with the bar label.
13. **The handwritten sheet** (```` ```sheet ````) keeps Caveat on its A4 page but in plum-black ink on a heather-white
    page instead of classic's navy (no blue in the world).
14. **Phone touch targets** that classic left small (star, chat title, fold, Copy, ▶ Play, what-next links, earlier chats,
    ■ Stop, sidebar slide rows) are raised to 44 px.

## Fixes declared in design.json

`history`, `error-red`, `search-escape`, `failed-question-text`, `side-followup`, `read-closes-side`,
`new-chat-during-answer`. Each was declared only after its test failed as "expected to fail, but passed".

- **history:** the History dialog restored (title "History · CODE" / "History", starred first then newest, star,
  rename, "CODE · DECK · N questions · date · Open ›", Delete with a confirm, empty states).
- **error-red:** `p.err` in the error red (`#A3201A` / `#FF8A7E`).
- **search-escape:** Escape in the search box closes only the search.
- **failed-question-text:** a failed question's words go back in the Ask box (and the shared draft).
- **side-followup:** a follow-up sent while the side answer is still written waits in the box and goes next.
- **read-closes-side:** only a tap on the thread closes a side question, never the panel head's Read.
- **new-chat-during-answer** (not in the plan's list; the plan allowed it if its test passed): after New chat, the turns
  still being answered finish in the chat they were asked in, out of sight. The device that pressed New chat drops them
  at once; another device keeps them on screen but orphaned, so a deleted chat's failed answer still shows its error
  (CHAT-013) while a finished answer leaves instead of pulling the old chat back (CHAT-009 / LIVE-008).

## Final full-suite result

`$env:TUTR_DESIGN='segno'; npx playwright test --workers 3` on the final files: **590 passed, 0 failed** (19.2 min,
desktop and mobile projects), with all seven fixes declared. This run came after the two verification fixes below; the
build before them had also passed 590/590 (22.4 min) and passed independent verification.

How it got there:
- Baseline (the untouched classic copy, `fixes: []`): only NAV-100 and NAV-103 failed, as expected (they read
  design.json's colours), which proved the harness served this folder.
- Subset runs while building: 01-navigation 146/150 and 02-tutor 177/181, the only failures being the fixes passing while
  still undeclared ("expected to fail, but passed"); each was then declared.
- First full run: 588 passed; the two failures were `new-chat-during-answer` passing while undeclared (then declared)
  and CHAT-008 reading a chat file at the instant the hub rewrote it (a harness race under machine load: it passed in
  isolation and in the final run).

## After verification: two visual fixes (CSS only)

The verifier found two small glitches; both were fixed in `style.css` alone (no markup, text or logic changed), checked in
the lab (desktop, dark, phone) and followed by the full run above.

1. **The answer's tools row sat on three baselines** ("Copy" about 8 px above "▶ Play" on desktop, 13 px on the phone;
   Play above the what-next links). Cause: `.copy-one` was an inline-flex box without `align-items: center`, Play was
   centred, and the floated `.msg-foot` carried a 4 px top padding. Fix: a finished answer (`.ans:not(.live)`) lays out
   as a wrapping flex row with `align-items: baseline` (the body at full width, then Copy, ▶ Play and, pushed right,
   the what-next links); the clearfix and float are retired there. Measured after: Copy and Play share one baseline and
   the links align with them (desktop and phone). The answer's top (letter, heading, maths, drawing margin) is unchanged.
2. **On a phone with the tutor open, the rehearsal-letter box above the slide lost ~3 px of its top border** under the
   header rule: that state had 26 px above the slide, the label needs 30 px. Fix: 32 px above the slide on phones, with
   or without the tutor (the label's box is now whole, with 2 px of air, in both).

## Known issues

- **CHAT-008 can race on a busy machine:** the test reads `me/chats/<id>.json` while the hub is rewriting it ("Unexpected
  end of JSON input"). It is the harness and the hub, not the page; it passed in isolation and in the final run.
  NAV-096 (the known one-in-ten request race) did not occur.
- **A spoken line that covers a drawing** shows in the underlay but puts no slur over the drawing in the thread (see
  deviation 9).
- **The breath mark** ("Take ten" after 80 minutes of a session) is checked once a minute; it was verified by reading the
  code and the stored session, not exercised by the suite or the lab (both are far shorter than 80 minutes).
- **The lab's voice is silent and near-instant**, so the underlay, slurs and entries were checked with slowed speech in a
  scratch script (`.agentTempWork/redesign/build-segno/voice-shot.mjs`); the voice specs all pass.
- **Home rows keep the library's folder order**, so on a phone the lead course's full stave can come after a compact
  part (it carries "1 tonight" wherever it sits).
- **The session bar is deliberately small** (a 5 px stave); its labels are 13 px and knocked out of the staff lines.
