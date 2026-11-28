# Yellow Room: build notes

The approved design (`DESIGN.md`, designer MATTER) built as a complete, working Tutr. It was first built beside the
original page as one of several switchable designs (`designs/yellow-room/`); it was then chosen as Tutr's only design
and now lives in `static/`, the other designs and the launch-time design menu removed. Classic's logic (data flow, streaming, voice, dictation, live sync, drafts) is kept; markup and presentation were
rebuilt round it, and the seven page-side known defects are fixed.

## How to run it

- The app: `start.bat`, or `python server.py --open`.
- The suite, from `tests/e2e`: `npx playwright test`.

## Themes

The design has one look in many lights, chosen in the app from **⋯ → Theme** and applied at once (no restart, no
reload). No theme is a hand-written palette: `style.css` §2 holds only the design's two lights, Day (`:root`,
`[data-mode="light"]`) and Night (`[data-mode="dark"]`), and `theme.js` computes every other theme from one of them.

A theme is four settings:

| Setting | Values | What it does |
|---|---|---|
| mode | light, dark | starts from Day or Night |
| room | amber, orange, red, rose, plum, lilac, indigo, blue, teal, green, olive, neutral | turns every surface, ink, rule and shadow to that hue in OKLCH, keeping each colour's lightness, so the light/dark structure of the design stays exactly as it was; neutral keeps amber's hue at 12% of its colour; at night the room's colour is strengthened (×1.7) so it shows |
| lamp | the same, without neutral | turns the lamps, the main (go) key, the lamp rings and, at night, the glow round the slide, the pool of light and the bed's dots |
| contrast | soft, standard, high | pushes surfaces and ink together (soft: dimmer paper, slightly lighter ink, less colour) or apart (high), and weakens or strengthens shadows and edges |

After computing, every text/background pair is checked against WCAG ratios and the moving side's lightness nudged
until it passes (ink on bay, paper and well 7:1, 12:1 at high contrast; secondary ink 4.5:1, 7:1 at high; key ink,
lit ink, band ink and window ink 7:1; ink on the go key 4.5:1, 7:1 at high). So any combination, including one the
student makes, stays legible; the suite checks every named theme and a spread of made ones.

`theme.js` runs in `<head>` before anything is drawn. It reads Day and Night from the stylesheet (CSSOM), works out the
chosen theme, and sets `<html data-theme="<id>" data-mode="light|dark">` plus the computed tokens as inline custom
properties. Day and Night themselves set none, so they are exactly the stylesheet's colours. The choice is kept per
browser (`localStorage` `theme`; the student's own settings in `themeCustom`), followed by other tabs, and announced
with a `themechange` event: `visuals.js` switches the plot palette and Mermaid colours by mode on it, and the Theme
dialog redraws. The dialog's swatches and colour chips are drawn with the same engine (`TutrTheme.look()`), so each
shows exactly the colours it would give.

The named themes are saved settings (`THEMES` in `theme.js`): Auto; light: Day, Day high contrast, Dusk (soft),
Paper (neutral), Cleanroom (blue/blue), Sage (green/green), Rose (rose/rose), Lilac (lilac/lilac); dark: Night, Night
high contrast, Sodium (orange/orange), Graphite (neutral), Indigo (indigo, amber lamps), Lagoon (teal/teal), Forest
(green, olive lamps), Plum (plum/plum), Safelight (red/red). To add one, add a line there; to add a colour, add a hue
to `HUES`. Nothing else changes.

## Files

| File | What |
|---|---|
| `theme.js` | the theme engine and the named themes (above) |
| `index.html` | the rail with the design's own icons (lot list, die-grid brand with its centre die lit, reticle search, three alignment ticks), the die-grid favicon on `#c47f12` (`rx="8"`), the menu with lamp checkboxes, the dialogs (a drawn × close key), the Archivo preload, `world.js` before `app.js` |
| `world.js` (new, ~19 KB) | the world's objects: icons, alignment marks and their motion, the field map, the thin-film colour scale (`oxide`) and contrast pick (`textOn`), the die-fitting layout (memoised), the wafer SVG (dies as links, ink dots, scribed pass marks, the dashed scope bracket and its tab), the chuck, the small wafer of a course link, the cue brackets, the beam |
| `app.js` | classic's app, transformed screen by screen (below); the fixes |
| `style.css` | one file in the design's order: fonts, tokens (Day and Night), base, materials, keys, rail and session bar, home and the wafer, course, viewer, sidebar, station and thread, drawings and cues, ask area / voice / dictation, practice and review, dialogs / menu / search / toast, motion, phone, the station's container query, reduced motion, print |
| `visuals.js` | plots in the design's two palettes (light / dark, chosen by the theme's mode), Mermaid on the `base` theme with the design's theme variables and Archivo |
| `drafts.js`, `pcm-worklet.js` | unchanged copies |
| `fonts/` | Archivo (OFL), vendored by the designer |

## What was built, screen by screen

### The world, everywhere
- **Tokens** exactly as DESIGN §5.1 (light "bay lit", dark "bay at night"), body `rgb(237, 217, 181)` / `rgb(24, 17, 11)`.
- **Archivo** (variable weight and width) for every word; KaTeX stays at 1.08 em.
- **Materials:** paper, machined keys (`.key`, `.btn`), the illuminated amber key (`.go`, one primary action per
  screen), pilot lamps, ink dots, the fault readout, the recessed well for every text field, white light (`--lit`)
  for focus, selection, the current thing and a correct result. Focus on keys and rows is white light plus four ink
  alignment corners; links and icon keys take an ink outline.
- **Motion** (§6), all non-blocking, all skipped or cut to 0.01 s under reduced motion: marks converge on a deck load
  (160 ms) and tick 2 px on each step (180 ms; `LOCK_PX` in `world.js` turns the tick off), the beam writing each
  drawing part (160 ms, clip-path, WAAPI), colour bloom and spill (220 ms filters), the window lamp (500 ms), the
  spoken band (120 ms), the scan line while waiting (stops with the first text, "Writing…" is still), probe pads while
  marking, the ink mark dropping on a wrong verdict, repair (ink lifts, pass mark scribed), the home → course wafer
  FLIP (240 ms), the die → slide ghost keyline (180 + 60 ms), station / sidebar / Text sheet, dialogs, menus, toasts,
  and the lamps' warm-up on a full page load.

### Chrome
- The rail: lot-list toggle, die-grid brand (centre die lit), crumbs after a groove, reticle search, three-tick ⋯.
  During a session the crumbs read "Session · <code>" with **End session** as a small key.
- The session bar: five stations on a rail, done ones with a lit lamp, the current one under white light.
- Search: a machined panel (full screen on phones); the selected result under white light; the match marked.
- The ⋯ menu: 330 px panel, white light on hover, lamp-socket checkboxes (real inputs), the Usage total.
- Dialogs (History, Usage, QR, Exam drill): paper in an 8 px bezel, 19 px titles, a drawn × close key, bottom sheets on
  phones. The drill setup shows the ticked range on a 200 px wafer, live.
- Toasts: a paper tag with an amber lamp, a red one for failures.

### Home
- The suggested course's wafer on its vacuum chuck under the inspection lamp (desktop: a soft highlight follows the
  pointer and the die under it is read out under the legend). Dies laid out by the fitting algorithm, in lecture
  order, as links to each deck's last slide; thin-film colour by the share seen (from one read-only `/api/deck` per
  die, drawn first from the course data and put right when the counts land); seen/total; scribed pass marks; up to
  three ink dots for today's reviews (`/api/reviews`); the next test's dashed bracket and tab.
- The card: "Next test" caption (a `div`), the next-test line (`p.next-line`: code and test, the "when" at 50 px,
  the topics; separators kept in the text at `font-size: 0`), the amber Start key, the review line, the scope legend.
- "Your courses": one course link per course with its 76 px amber-lit small wafer (the NAV-043 dots group), the
  suggested course's link under white light, its wafer in true colour.
- Empty library: the empty chuck, "The table is empty", and the empty `.courses`.
- Phones: wafer = min(470, viewport − 78), the card at full width, one column of course links.

### Course page
- Left (sticky): "N decks · M solved", the 460 px wafer (480 above 12 dies; tags drop to 5 characters above 24 dies),
  the legend. Right: title, subtitle, next-test line (+ "(scope assumed)"), Start session, review line, Continue
  reading, Exam drill, topics (caret "›", name, solved/total), deck rows with their die swatch (state as its title,
  ink corner when due), week chip and "n of N slides", Practice, notes and documents. Hovering or focusing a row lights
  its die and the other way round. A course with no decks shows a bare wafer and a note.

### Viewer
- The stage bed (grid of vacuum points, a pool of exposure light; at night an amber bias light round the slide, done
  with box-shadows outside the image). The slide in its keyline with four alignment marks; never filtered, moved or
  overlaid, no brightness reduction at night. Jog keys, the lip (field map, counter, Text, "2×" when zoomed), the
  closed tutor's Ask box machined into the lip. Text rises as a paper sheet. End card and a missing image are empty
  plates with the marks, sized like a 16:9 slide. Sidebar with die swatches, the current slide under white light.
- Phones: the slide fills the stage, the footer has 52 × 44 keys, `#counter-m`, Text, and the Ask box below it. With
  the tutor open, the slide stays on top at full width and its own height (a box a hair taller than 16:9, at most 42%
  of the screen), the footer shrinks to 36 px keys with 44 px hit areas, and the chat takes the rest (below).

### The station (tutor)
- A 7 px bezel round honey paper; the knurled resize rail; header with the where-stamp and quiet text keys; the scope
  selector; the nine actions as keys in a 3-column grid (2 below 400 px; on phones they share one sideways-scrolling
  row with the scope selector); question strips
  with the fold "▾"; answers in Archivo 430 at 16/26; Copy and ▶ Play as small keys; the first what-next action as
  the amber key; drill and Practice-by-topic statuses with a lamp; side questions as a paper slip; photos as framed
  thumbnails; turns from another device marked "from another device" (CSS, so the question's text is untouched);
  the reading view as one paper column on the bay; print on white with a header rule.
- Colour on cue: while a drawing is described (`.cueing`) its window is unlit and every part not under the beam is in
  the room's amber (`filter` on SVG parts only); the named parts (`.cue-on`) take white light and true colour, with
  four hairline brackets round their union (measured only when what is lit changes); parts described earlier keep a
  spill (`.cue-seen`); as text, two whole sentences without a part end the description and the lamp comes on. Plots
  and Mermaid arrive in true colour (their own palettes in `visuals.js`). Finished answers draw their SVG inline (as
  a streamed answer does), so a drawing's lines and labels take the window's ink at night; an SVG still shown as an
  image (notes, an old chat) gets a pale window at night instead.
- Voice row with its pilot lamp (lit while speaking), ■ Stop as a small key; dictation: mic icon, a red tally lamp on a
  dark key while listening, "…" while writing (the key's own text stays 🎙 / ■ / … for the tests).
- Phones, tutor open (Pixel 7, 412 × 839 viewport): rail 52, slide 412 × 232 in a 234 px box, footer 44, header 44,
  the scope selector and actions in one 48 px row that scrolls sideways, then the thread, then the Text / Voice
  selector and the Ask box (102). The chat's title bar is a 44 px row that scrolls away with the thread (pinned only
  while it carries a drill's or a topic practice's progress), so the answer reads in a **312 px** window (classic:
  301). Every key there keeps a 44 px hit area: the visible keys are 36 px and a `::before` box reaches into the row's
  spare height.

### Practice, reviews, sessions, notes
- Practice: the stage keeps a 300 px framed copy of the slide with small marks; the station widens to 56%; "From …"
  with a lamp; the recessed answer well; Check as the amber key; hints in ruled boxes; probe pads while marking; the
  ink mark dropping on a wrong verdict; a correct result under white light with ✓ in green.
- Reviews: the course's wafer with today's due dies inked and the one under re-test bracketed, the legend, the queue
  (current item under white light, ✓ when cleared, a hollow ring when it comes back tomorrow), the re-test card; a
  clean answer lifts the ink and scribes the pass mark ("The mark is lifted from <tag>: cleared for today."); the done
  card lists one tag per item.
- Sessions: "One line to remember" with the 54 px field, the amber Finish, Skip and the route summary as lit chips;
  "Session done" with Home and the five stations.
- Phone photo page: the problem, a viewfinder plate, one 64 px amber key, the status line.
- Notes, the tutor's memory and old chats: a honey paper sheet on the bay.


## Deviations from DESIGN.md

Each is small; none changes the world or a signature. Most are forced by a test pin.

| # | DESIGN.md says | Built | Why |
|---|---|---|---|
| 1 | Die links labelled "<tag> · <title> · n of N slides seen · <state>" | "<tag>, <title>: n of N slides seen, <state>[, k due today]" | Tests find deck rows with `getByRole('link', { name: /S&D-1 · Supply and demand 1/ })` (strict): a die named the same way would be a second match, and visible while its row is collapsed. |
| 2 | The closed tutor's Ask box sits in the lip | It does on screen: the closed `#tutor` aside is placed over the right of the lip (absolute), not moved into the lip's DOM | TUT-001 looks for the ✦, the Ask box and its keys inside `#tutor`. |
| 3 | Dialog close keys: the × icon | A CSS-drawn × | The QR dialog may hold one `<svg>` only: its code (NAV-089, PRAC QR, PHOTO-007). |
| 4 | Topic carets: a chevron | The "›" character, rotated when open | NAV-005 pins the toggle's text as "›Alpha0/1". |
| 5 | Mic and camera as glyph-free icons | SVG icons, with the tested glyph kept as visually hidden text (🎙 / ■ / …, "📷 Add photo") | The dictation tests read the key's text; practice finds "📷 Add photo" by name. |
| 6 | Turns from another device: "from another device" with a lamp in the question strip | Drawn by CSS (`::after`) | The question strip's text is pinned exactly (TUT, LIVE). |
| 7 | Colour on cue: two sentences without a part bring the lamp on | In Text; in Voice the beam holds until the reading ends | DESIGN's own voice clock holds the drawing's state through the table; the voice tests read the lit part at the sentence after. |
| 8 | Reviews wafer: dies as links | Not links (`aria-hidden`; the queue carries the same facts) | A click away mid-review would drop the problem being worked. |
| 9 | Nested side questions: the sheet beneath shows 4% dimmer | One sheet at a time | Classic takes the sheet beneath off the page (and back with ‹); kept as is. |
| 10 | Field map: 9 px squares, ≤ 10 columns | The same up to 40 slides; 6 px squares above 40; hidden above 160 | A long deck would overflow the 64 px lip. |
| 11 | Preload both fonts | The roman only | The italic is used for print meta and emphasis; preloading it costs 127 KB on every page and a console warning. |
| 12 | Session route summary "Review · 3 re-tested", "New slides · ELA-1 read" … | Same wording; "New slides" names the course's resume deck | The session doesn't record which deck was read. |
| 13 | Plot text | 17 / 19 px in the plot's 560-wide viewBox | Drawn ~390 px wide in the station, these read at 12–13 px; DESIGN's sizes would read at 8–11 px. |
| 14 | Focus: white light and four corners on keys and links | Keys, jogs, course rows and deck rows take the light and corners; links and icon keys an ink outline | Corners round inline links in running text would crowd the line. |
| 15 | style.css ≈ 45 KB | ≈ 100 KB, unminified | Readable source; no build step. |
| 16 | The chat bar: sticky at the thread's top | Sticky, except on a phone with the tutor open: there it is one 44 px row that scrolls away with the thread (still pinned while it shows a drill's or a topic practice's progress) | On a Pixel 7, with the slide at full width and every key at 44 px, a pinned bar would take 44 of the answer's 312 px and leave less than classic's 301 (see "After verification"). |


## Fixes declared (`design.json`)

All seven page-side defects are fixed and declared:

```json
"fixes": ["history", "error-red", "failed-question-text", "search-escape", "side-followup", "read-closes-side", "new-chat-during-answer"]
```

| Key | What changed | Its tests |
|---|---|---|
| `history` | `showHistory()` is back: ⋯ → History opens `#history-dlg`, titled "History · <code>" in a course (route, session or deck) or "History" on home; the chats from `/api/chats` (filtered to the course), each a `.hist-row` with ☆/★ (aria-pressed), the renamable title ("Chat name" input), "<code> · <deck> · n questions · <d Mon> · Open ›" (opens it) and **Delete** (`confirm("Delete this chat?")`, `/api/chat/delete`, the row goes; if it was on screen the thread empties). Empty states: "No tutor chats in <code> yet." / "No tutor chats yet." | NAV-092 ×2, CHAT-013, CHAT-014 |
| `error-red` | Every `p.err` is the fault readout: red text (`#FF5A48` light, `#FF6B57` dark) on a dark inset with a red lamp. | ERR-001 |
| `failed-question-text` | A typed question that fails goes back into the Ask box when the box is empty (its input event saves it as the draft). | ERR-001 |
| `search-escape` | Escape in the search box closes the search and stops there (`stopPropagation`). | NAV-079 ×2 |
| `side-followup` | A follow-up sent while the side answer is still being written is shown at once and asked when that answer ends (success or failure). | SIDE-003 |
| `read-closes-side` | Only a click inside `#thread` closes the side sheet; Read, the scope switch and the Ask box don't. | SIDE-007 |
| `new-chat-during-answer` | Each turn remembers how many chat switches the page had seen when it was asked (New chat and opening a chat here, every `chat` event from another device, a switch found on catching up). A turn that finishes after a switch, saved in a chat other than the one now on screen, takes its question and answer off the screen and does not bring its chat back; a failure still shows its error (ERR-002). The answer stays saved in its own chat on the hub. | CHAT-009 (two devices) |


## After verification: the phone tutor

The independent verification passed the suite (590 / 590) and found one real usability fault: on a phone (Pixel 7)
with the tutor open, the answer just asked for could not be seen. The thread was 134 px tall and its sticky title bar
took 60 px of it, leaving a 74 px window (classic shows about 300 px). The causes: the stage held 46% of the height
while the tutor was open, and the scope selector, the actions (wrapping to a second row), the title bar, the footer
and the Ask area had all been raised to 44 px for touch.

Fixed in `style.css` only, as layout (no markup, text or logic), in the phone media query under `.viewer.ask-open`.
Pixel 7, 412 × 839 viewport:

| Part | Before | After | How |
|---|---|---|---|
| Stage (slide + footer) | 362 (46%) | 278 | the stage takes its content's height (at most 42%); `#stage-main` is a full-width box a hair taller than 16:9 (`aspect-ratio: 16 / 9.1`, no padding), so `fitSlide` still measures a fixed room and the slide stays 412 × 232 |
| Footer (lip) | 54 | 44 | 36 px keys, each with a 44 px hit area (`::before`) |
| Scope selector + actions | 118 (two rows) | 48 | one row that scrolls sideways; 36 px keys and selector buttons with 44 px hit boxes |
| Chat title bar | 60, sticky | 44, scrolls away | the star 44 × 44, the title 44 px tall; still pinned while it carries a drill's or a topic practice's progress |
| Ask area | 126 | 102 | 4 px padding and gap; the Ask box 48 px; Text / Voice 36 px buttons with 44 px hit boxes |
| Thread | 134 | 312 | |
| **Answer window** | **74** | **312** | classic: 301 |

Found and fixed on the way (same file, phones only): Copy drew at 30 px (`.key.small` outranked the phone rule), now
36 px with its 44 px hit area; the question fold's hit box was clipped by its strip's `content-visibility: auto`, so
question strips are `visible` on phones; Read and Print in the tutor header get `min-width: 44px`; "Go deeper" is
44 px tall beside the 44 px amber key.

Checked in the lab (port 8961; classic on 8962 for comparison) with
`.agentTempWork/redesign/build-yellow-room/probe-phone.mjs` (the verifier's measurement, plus a hit test of every key
at ± 21 px from its centre):
- phone, light and dark: a 312 px window, the slide at 412 × 232, no page errors; every key in the footer and the
  tutor passes the hit test at the end of the answer, at the top of the thread, and with the action row scrolled to
  its end;
- the verifier's own `phone-tutor-probe.mjs` against the fixed build: `visibleBelowSticky_px` 312 in light and dark,
  21–23 lines of answer on screen (it was 74 px and 3 lines);
- phone with the tutor closed: boxes and screenshot identical to before;
- desktop (1400 × 900): every measured box identical before and after; the screenshots differ only in the thread's
  content (the lab's chat had grown between runs) and a few anti-aliased pixels of the mic icon;
- the reading view on a phone: as before (stage and actions hidden, its own pinned title bar).


## Final full-suite result

**590 passed, 0 failed, 0 flaky** (16.6 min, `--workers 3 --reporter=line`, desktop and mobile projects; all 7
mobile tests among them), against `TUTR_DESIGN=yellow-room` with all seven fixes declared, after the phone-tutor fix
above; the full log is `.agentTempWork/redesign/build-yellow-room/run-full-2.txt`. It was run once, after the last
change to the design's code (only these notes changed afterwards).

Before that fix, the build had passed the same way (590 / 590, 36.9 min, on a machine shared with two other builders'
suites; `run-full-1.txt`), and then passed the independent verification.

On the way there:
- the baseline (the untouched classic copy, `"fixes": []`): 588 passed, NAV-100 and NAV-103 failing as expected;
- the navigation specs on the first build: 146 / 150 (the Text sheet covering the jog keys ×2, the topic caret
  pinned as "›", the QR dialog holding a second `<svg>`), all fixed and re-run;
- the tutor, practice and voice specs: two real failures (a class added to live drawings stopped the finished answer
  keeping its inline drawing), fixed; one environmental (REV-016, a Windows file lock on `hub-state.json` held by
  another process), passing 3 / 3 on its own.


## Known issues

- **NAV-096** is classic's known one-in-ten request race ("Unknown course." vs "Unknown deck."); unchanged here.
- **Windows file locks on this machine.** During development one review test (REV-016) failed once with the hub's own
  "Access is denied" on replacing `hub-state.json` (another process, e.g. TortoiseGit's cache or a virus scan, had the
  file open); it passed three times in a row on its own. The hub reads and writes the state under one lock, so the
  page's extra reads can't cause it; it is environmental, and would hit classic the same way.
- **Die colours cost requests.** Home, the course page and the reviews page add one read-only `/api/deck` per die
  (≤ 15, in parallel) and one `/api/reviews`; each `/api/deck` reply carries the deck's slide texts. Over a slow
  tunnel the colours settle a moment after the page (the wafer is drawn first from the course data, so nothing waits
  and nothing moves).
- **Nested side questions** show one sheet at a time (classic's behaviour), not the designed stack.
- **Phone small keys:** Copy and ▶ Play are 36 px tall with their hit area extended to 44 px; the fold "▾" is 30 px
  with a 44 px hit area. (Both were short until the verification fix: Copy drew at 30 px because `.key.small`
  outranked the phone rule, and the question strip's `content-visibility: auto` clipped the fold's hit box.) Controls
  inside an answer's running text (glossary terms, slide chips, a fold-out's summary) stay at the text's line height,
  like links in a sentence.
- **The inspection lamp** (the soft highlight following the pointer over the home wafer) is subtle by intent; it is
  off on phones and under reduced motion.
- **The lab's `tutor-reading` shot** presses R while the Ask box still has the focus, so it types "r" there (as on
  classic); the reading view itself opens with Read or with R outside a text field.

