# Yellow Room: the design plan

> The design as approved, kept as written. It was built in `designs/yellow-room/` as one of several switchable
> designs; it is now Tutr's only design and lives in `static/`, with in-app themes added (see `BUILD-NOTES.md`,
> "Themes"). Paths and the `design.json` / `TUTR_DESIGN` mentions below describe that first build.

Designer MATTER. Slug `yellow-room`, display name **Yellow Room**.

The rendered evidence for everything below is in `.agentTempWork/redesign/matter/shots/`; the page that produced each
shot is in `.agentTempWork/redesign/matter/mockups/`. The mockups use this document's tokens and components verbatim:
`mockups/yr.css` is the stylesheet to port, `mockups/kit.js` the wafer, die and drawing helpers, `mockups/screens.js`
the screen skeletons.

---

## 1. Essence and the world

**Essence.** You study in a lithography bay lit by blue-free amber light. Your courses are silicon wafers, the slide is
a reticle on a precision stage, and colour exists only where white light falls: on the slide, and on whatever the tutor
is showing you.

**The world.**

Chip fabs light their lithography areas ("yellow rooms") with filtered amber light, so photoresist is never exposed by
accident. In that light the world has one hue: honey walls, umber shadows, bronze machines.
- **The light.** Only the things being examined stand under white light: the reticle on the stepper's stage, and
  whatever is under the inspection lamp. Light sources (pilot lamps, a red tally lamp, an illuminated key) glow their
  own colour.
- **The wafers.** Your courses are 300 mm silicon wafers. Each lecture deck is a die. The colour of a die is the colour
  silicon takes as a film grows on it, which is how engineers read a wafer: bare grey, then bronze, violet, blue, and
  gold when every slide has been seen. A solved deck carries a scribed pass mark.
- **Reviews.** A review due today is an ink dot on its die (fabs really do mark dies for re-test this way). A clean
  re-test lifts the ink and scribes the pass mark: the fab's re-test, made kind.
- **The tutor.** It is the inspection station beside the stage: a column of honey paper in a dark bezel. When it talks
  about part of a drawing, that part, and only that part, takes white light and shows its true colour.

The fab is the set, never the script.
- None of its words reach the interface. The labels are the app's own words; the world is told only by light,
  material and motion.
- The student never needs a glossary at 11 pm.

**Why it serves studying.**
- **Colour is scarce, so it is a pointer.** The only colours on screen are the slide, the drawing part being named, and
  the spoken sentence's white band. The eyes go exactly where the attention should be.
- **Blue-free light suits the evening** before a quiz, when most of the studying happens.
- **The wafer is legible.** It is a picture of the course the student can read at a glance: what the quiz covers, how
  much of it is still bare, and what is due today.

**Night is the hero.** In dark mode:
- the bay goes umber-black and the slide is the only cool light in the room;
- an amber bias light steps the eye down from the slide's white to the dark;
- the wafer under the inspection lamp is the only thing with colour on the home screen.

---

## 2. The laws of the world

1. **Amber is the room.**
   - Every surface is lit by blue-free amber light: honey by day, umber at night.
   - There is no other ambient colour, and no grey.
   - All interface colour stays in hue 55–100 (guard rails §2.1).
2. **White light is attention.**
   - It falls only on what is being examined:
     - the slide;
     - the named part of a drawing;
     - the spoken sentence;
     - the focused control;
     - the current selection (search result, slide in the sidebar, segment of a switch);
     - the examined object (the wafer on the chuck, the review item under re-test, a correct result).
   - Under white light things show their true colour; nowhere else.
3. **Light sources glow their own colour.** Nothing else glows.
   - Amber pilot lamps mean on, done or active.
   - The red tally lamp means recording.
   - Red fault readouts show errors.
   - The illuminated amber key is the primary action, one per screen.
4. **The course is a wafer.**
   - Decks with more than one slide are dies.
   - A die's colour is the share of its slides you have seen.
   - A scribed check means solved. An ink dot means a review due today. A clean review lifts it.
5. **Precision, not ornament.**
   - The slide sits in a 1 px keyline with four alignment marks, and is never touched, moved, tinted or filtered.
   - Motion is a damped machine: fast, exact, no bounce, no loops.
   - Nothing moves beside text you are reading, except what follows the voice.
6. **Plain words.** The fab is shown, never named. Every label is the app's own wording (or plain English added beside
   it). None of the guard rails' vocabulary reaches the screen: no wafer, die, lot, reticle or probe in the interface.
7. **Night is the hero.** Dark mode is not an inversion. It is the same room with the lights down, warmer and deeper,
   with the slide as the only cool light.

---

## 3. Spatial model and navigation

You look down at machine tables from slightly above. There is no walking and no camera flight. Things move on stages and
rails, as they do in a fab. Every route keeps the classic URL, Back/Forward behaviour and keyboard contract.

| Route | Place | Composition (desktop) |
|---|---|---|
| `#` home | the table | The hero object (the suggested course's wafer on its vacuum chuck, under the inspection lamp), the card beside it (next test, Start session, review line, scope legend), and the rack of every course below (small amber wafers in course links). |
| `#c=` course | the map | Two columns: the course's wafer (460–480 px, under the lamp, dies as links, the next test's bracket) and the course record (title, actions, topics, practice, notes). Hovering a deck row lights its die, and hovering a die lights its row. |
| `#c=&d=&s=` viewer | the stage | The stage bed holds the slide in its keyline with four alignment marks, jog keys at the sides and the lip below (field map, `#counter`, Text, and the Ask box when the tutor is closed). The station opens on the right. |
| `#review=` reviews | re-test | Two columns: the course's wafer with today's due dies inked and the one under re-test bracketed; today's queue and the re-test card. |
| `#c=&notes=` notes | a sheet | A honey paper sheet on the bay. |
| `#chat=` old chat | a sheet | A honey paper sheet with Copy chat and Save as PDF. |
| `#upload=` phone | the handheld | One column: the problem, a viewfinder plate and one amber key. |
| `#step=note` | the card | "One line to remember" with the route summary. |

**Transitions.** Every one is non-blocking, so the DOM is final at once and no click or keypress can be lost.

| Change | What moves | Duration and easing | Reduced motion |
|---|---|---|---|
| Home → course (click a course) | The clicked rack wafer travels and grows into the course page's wafer position (FLIP with the Web Animations API); the record cross-fades in. | 240 ms `cubic-bezier(.3,0,0,1)`; cross-fade 120 ms | cut |
| Course or home → deck (click a die or deck row) | A 1 px keyline ghost grows from the die's rectangle to the slide's keyline. No white flash, no fill. | 180 ms `(.3,0,0,1)`, then fades out over 60 ms | cut |
| Deck opens (first slide of a deck) | The four alignment marks converge from 8 px outside to rest: "aligned". | 160 ms `(.3,0,0,1)`, once per deck | none |
| Slide → slide | The image swaps in place, instantly. The marks draw 2 px inward and back. The field map square and counter change. | marks: 90 ms in and out, `(.3,0,0,1)` | none |
| Tutor opens or closes | The station slides on its rail (width 0 → stored width). | 220 ms `(.3,0,0,1)` | cut |
| Sidebar | Width 0 → 300 px, pushing `main`. Phone: slides in over the page with the scrim fading. | 200 ms `(.3,0,0,1)`; scrim 160 ms | cut |
| Text panel | Rises from the lip (desktop: 44% of the stage; phone: a 70 vh sheet). | 200 ms `(.3,0,0,1)` | cut |
| Practice starts | The stage swaps to the thumbnail reticle; the station widens to 56%. | 220 ms width; content cut | cut |
| Dialogs | Rise 6 px and fade in; the scrim fades. | 140 ms `(.3,0,0,1)` | cut |
| Menu, slash list | Drop 4 px and fade in. | 120 ms | cut |
| Toast | Rises 8 px and fades in; gone after 2.4 s. | 160 ms | cut |

**Where the tutor lives.**
- **Closed:** the Ask box sits in the stage's lip, to the right of the readout. It is a machined slot, not a floating
  pill.
- **Open:** the station is the right-hand panel. It is a 7 px dark bezel round honey paper, and its separator is a rail
  with a knurled carriage (the `separator` "Resize the tutor panel…", with ←/→ ±40 px, 300 px to 75%, double-click reset
  and the stored width, exactly as classic).

---

## 4. Every screen and state

For each state below: what it is, which tested elements it holds, and the shot that shows it. Shot names refer to
`shots/<name>-desktop.png`, `-desktop-dark`, `-phone` and `-phone-dark` unless noted.

### 4.1 Chrome

**The rail (header).**
- 56 px on desktop, 52 px on phones, on the bay colour, with a machined groove line underneath.
- From left to right:
  - ☰: the "Show or hide the topics sidebar" icon, the lot-list glyph.
  - The brand link "Tutr home": a die-grid glyph whose centre die is lit, then "Tutr" in Archivo 680 at width 116.
    Hidden on phones.
  - A short groove divider, then the crumbs (`nav` "Where you are", 14 px; the current crumb at weight 620).
  - The search button (reticle glyph) and ⋯ (`#menu-btn`, three alignment ticks).
- During a session, the crumbs read "Session · <code>", with **End session** (a small key) before search.
- Shots: every screen.

**The session bar** (`#session-bar`, above the rail).
- A 34 px route of five stations ("Review", "New slides", "Practise", "Mixed", "Note"), joined by a rail line.
- Each station is a button carrying a pilot lamp:
  - done (`.done`): a steady amber lamp and ink text;
  - current (`.current`, `aria-current="step"`): white light;
  - to come: an unlit lamp.
- The `aria-label`s are "Session step n: <label>".
- Shots: `s-bar`, `r-done`.

**Search** (Ctrl/Cmd+K).
- The scrim, then a 700 px panel: a 58 px field with the reticle glyph, and `#search-results` (each result: the 13 px
  path line, then the snippet with the match in bold). The selected result (`.sel`) is under white light.
- "Nothing matches "…"." is shown as an empty line.
- Escape closes only the search (the `search-escape` fix).
- Phone: a full-screen sheet.
- Shots: `d-search`, `d-nomatch`.

**The ⋯ menu** (`#menu`, `role=menu`).
- A 330 px machined panel. History; Model (select, "Opus 5.5 · 96"); Stick to slides <code> and Show words while
  dictating, as real checkboxes drawn as lamps (lit amber when checked); Open on your phone (when offered); Usage with
  its total in tabular figures.
- Hover and keyboard selection are white light.
- Shot: `d-menu`.

**Dialogs.**
- History (`#history-dlg`), Usage (`#usage-dlg`), the QR dialog (`#qr-dlg`), the drill setup and the side-question
  sheets share one frame: honey paper with an 8 px bezel, the header at 19 px Archivo 680 width 110, and a close key.
- The scrim is amber-black.
- On phones the dialogs are bottom sheets (max 88 vh).

**Toasts** (`.toast`). A small paper tag rising above the bottom, with a lamp (amber for information, red for a
failure). Shot: `d-toast`, and `states`.

### 4.2 Home

The DOM order is pinned by NAV-040 and NAV-104: the first `<p>` in `#main` is the next-test line, the second the
review line, and nothing before them is a `<p>`.

**The night before a test** (`home`).
- **Left: the chuck and wafer.**
  - A 470 px wafer (a 46 px larger chuck of concentric vacuum grooves) under the inspection lamp, with a soft pool of
    white light on the table round it.
  - **Dies.** One die per lecture deck with more than one slide, in lecture order, laid out by the die-fitting
    algorithm (`kit.js`, `K.layout`). Each die is a link (`a`, with `aria-label` "<tag> · <title> · n of N slides seen
    · <state>[ · k due today]") to the deck at its last slide.
  - **What each die carries:**
    - its thin-film colour (the share seen; §8);
    - the tag (13 px, 640, width 92) and "seen/total" (13 px, tabular);
    - a scribed check when solved;
    - up to three ink dots for reviews due today on that deck.
  - **The next test's scope** is a dashed bracket round the covered dies, with a tab carrying its name ("Quiz 2").
- **Right: the card** (paper, 440 px):
  - **Caption:** "Next test" with a lamp (a `div`, not a `p`).
  - **`p.next-line`:** the course code and test at 32 px weight 680 width 112; the "when" at 50 px weight 330 width 125
    on its own line; then the topics. The two " · " separators stay in the text but are set at `font-size: 0`, so the
    line's text is exactly "ECON 101 Quiz 2 · tomorrow · Elasticity, Taxes and Welfare".
  - **The primary action:** the amber key "Start session · <code>" (54 px).
  - **`p.under`:** "3 quick reviews · ~4 min first · Just the reviews".
  - **The scope legend** (a `div`): "Quiz 2 covers ELA-1, ELA-2, TAX-1 · 2 of 13 slides seen", "3 due today on S&D-2,
    ELA-1, TAX-1", and one line explaining the colour.
- **Below: "Your courses",** a row of course links in `nav.courses`. Each is one `a.course-row` holding:
  - a 76 px mini wafer under amber light; its dies are the NAV-043 dots group;
  - the name: "<code> <title>", with the sub-line "<test> <when>" or "<N> topics";
  - a chevron.
- **The examined course's row** is under white light, and its mini wafer shows true colour.

**Other home states:**
- **No upcoming test** (`home-notest`): the line reads "No upcoming tests found in your deadlines.", the first course
  sits on the chuck, and there is no bracket.
- **Nothing due** (`home-nothingdue`): "Nothing due. Pick up at ELA-1 →", no ink dots, and the scope legend without its
  due line.
- **The empty library** (`home-empty`):
  - The chuck is empty (the grooves and the vacuum port), beside "The table is empty" (34 px) and "Your library has no
    courses yet. Put a course folder with a course.json in your library and it appears here."
  - `.courses` is present and empty, with no Start session and no "No upcoming tests" (NAV-090).
- **Six courses** (`home-six`, full page): the rack wraps to two rows of three.

**Phone** (`home-phone`):
- The wafer is sized so the chuck fits the column: wafer = `min(470, viewport width − 32 px page padding − 46 px chuck
  rim)`, which is 334 px on a 412 px phone. The tags stay 13 px.
  - The `home-phone` shot used viewport − 56, so its chuck clips a few pixels at the right; build it with this rule. The
    same applies on the course and review pages.
- The card follows at full width, with a 56 px Start key.
- The rack becomes one column of course rows.

**The inspection lamp** (desktop only, optional polish):
- While the pointer is over the hero wafer, a soft white specular highlight follows it (CSS variables `--gx`/`--gy`,
  updated on each animation frame).
- The die under the pointer adds a one-line reading under the card's legend: "ELA-1 · Price elasticity of demand · 2 of
  4 seen · Started · 1 due today".
- No idle motion. Paused when the tab is hidden. Off on phones and under reduced motion.

### 4.3 Course page

**The default state** (`course`, full page).

**Left (sticky): the map.**
- The caption line: a lamp and "8 decks · 1 solved".
- The 460 px wafer on its chuck, with dies as links and the next test's bracket.
- The legend: "Not started", "Part seen", "Read", "Solved" and "Review due today", each with its own swatch or glyph.

**Right: the record.**
- `h1.page-title` (the code, 40 px, weight 700, width 114) and `p.page-sub` (the title).
- The next-test line: "Quiz 2 · tomorrow · covers Elasticity, Taxes and Welfare", plus " (scope assumed)" when the
  scope is assumed (`course-assumed`).
- The amber key **Start session**, then the review line.
- **Continue reading: ELA-1 · slide 2 ›** (a link) and **Exam drill ›** (a link-button).
- **Topics** (`.topics`, one `section.topic` per topic):
  - Each has a toggle `button[aria-expanded]` with a caret, the name (17 px weight 640) and `solved/total`.
  - The decks unfold beneath. Each `a.deck-row` holds:
    - a swatch with the die colour, keeping the state label as its `title`, plus a corner ink dot if any review is due;
    - "**<tag>** · <title>";
    - a week chip;
    - "n of N slides" (or "Solve one to finish" when read).
  - "Textbook: …" sits under the decks.
- **Practice** (`.practice-list`): "Practice", "Homework and practice exams", then deck rows counting "pages".
- **Notes and documents** (`p.notes-line`): "Your class notes: W1 W2", "Mock tests & cheat sheets: midterm cheatsheet",
  "Labs: lab-1", "Voice tutor: What your tutor remembers".

**Linked highlight.** Hovering or focusing a deck row lights its die (white edge, brighter), and the reverse (the
`course` shot shows ELA-1).

**Other course states:**
- **15 decks** (`course-fifteen`): the fitting algorithm keeps 13 px tags at 15 dies on 480 px; above 24 dies, the
  tags drop to the die's first 5 characters and the seen line goes.
- **No decks** (`course-nodecks`): a bare wafer, "No decks yet", "Nothing due.", and a paper note explaining where decks
  come from. No topics, no Continue reading, no Exam drill (NAV-104).

**Phone:** the map comes first at full width, then the record.

### 4.4 Viewer

**The slide** (`viewer`, `viewer-sort` with the two-colour bar chart, `viewer-tax`).
- **The stage bed** is the honey bed (`--bed`), with a 24 px grid of vacuum points at 10% opacity and a soft pool of
  exposure light round the slide. In dark mode it is umber-black with the amber bias light round the slide.
- **The reticle** wraps `img.slide-img`:
  - 6 px padding and a 1 px quartz keyline (white at 78% on light, cream at 22% on dark);
  - the four alignment marks (a registration cross with an open centre, a 4 px box and two vernier scales), 26 px
    square, 26 px off each corner, `aria-hidden`.
  - The image is fitted exactly like classic `fitSlide` (never above 1.5×), allowing for the 6 px reticle padding and
    the stage padding (44 px top, 92 px sides, 26 px bottom).
- **Jog keys** (`#prev` "Previous slide (←)", `#next` "Next slide (→)"): 38 × 104 px machined keys, 26 px from the
  stage edges, with an engraved chevron. When disabled they are unlit at 45% opacity.
- **The lip** (64 px, under the stage):
  - the field map, `#counter` (Archivo 640, width 112, 16 px, tabular) and `#text-btn` "Text" (under white light when
    `aria-pressed=true`);
  - "2×" when zoomed;
  - the closed tutor's Ask box: the ✦ mark, `#ask-input`, Attach a photo, Dictate, `#ask-send` "Ask" (`.ghost` while
    empty) and Open the tutor.

**The field map.**
- A grid of 9 px squares, one per slide, with columns `ceil(√(1.7 n))` capped at 10, so 4 slides make 2 × 2 and 40 make
  8 × 5.
- Seen squares are filled (ink-2); the current one is under white light with an ink frame; unseen squares are outlined.
- It is `aria-hidden`, and it is a grid, never a line (guard rails).
- Shown at 4 and 40 slides in `states` and `viewer-forty`.

**The Text panel** (`#transcript`).
- A paper sheet rising from the lip to 44% of the stage, with "Slide n · <title>" as its heading over a rule, then the
  rendered Markdown and maths (`viewer-text`).
- A raw deck shows "Text layer only; equations and diagrams may be missing." and the text pre-formatted
  (`viewer-raw`).
- On phones it is a bottom sheet of 70 vh with a grip (NAV-046).

**Other viewer states:**
- **Zoom 2×** (`viewer-zoom`): the stage scrolls; the marks are hidden; "2×" sits in the lip.
- **The end card** (`viewer-end`, `viewer-endsolved`):
  - The keyline and marks frame an empty plate (hatched bed).
  - In it: the state ("Read · solve one to finish" with its gold swatch, or ✓ Solved), "End of <tag>" (34 px), the
    tested sentence, the amber key **Try one**, and "‹ Previous deck: …" / "Next deck: … ›".
  - The counter shows "N / N" and Text is hidden.
- **A missing image** (`viewer-missing`): the plate is hatched with "No image for this slide". `img` keeps its alt and
  opacity 0.001.
- **"Unknown course." and the hub not responding** (`viewer-unknown`, `viewer-hub`): a fault readout (§4.6) centred on
  the bay, as `#main p.err`.
- **The sidebar** (`viewer-sidebar`; complementary "Topics"):
  - 300 px on `--bay-2`, pushing `main`.
  - The course switcher (`.sn-switch`, the current one lit), the course link, then each topic as a group (`.sn-topic`
    with its count).
  - Each deck row has its die swatch, the tag, the title and a week chip.
  - The open deck lists its slides (`.sn-slide`); the current one (`.here`) is under white light and kept in view.
  - Then the Practice group.
  - On phones it slides over the page (width min(86vw, 340 px)) above `#nav-scrim`, closing on the scrim, a link or
    Escape.
- **1920 px wide** (`viewer-wide`): the fit rule caps the slide at 1.5× natural size, and the bed fills the rest.

**Phone viewer** (`viewer-phone`).
- The slide sits at full width, centred in the stage.
- The lip becomes the footer: "Previous slide", `#counter-m` and "Next slide" as 52 × 44 px keys, plus Text (40 px) at
  the right.
- The Ask box is full width beneath, 48 px tall, in the thumb zone.
- Tapping either half and swiping step slides; pinch zoom is the browser's.

### 4.5 The station (the tutor)

Shots `t-*`.

**The open panel** (`t-answer`; default width 440 px, the bezel included).
- **`.panel-head`:**
  - "Tutor" (h2, 17 px weight 680 width 110) and `#tutor-where` ("S&D-1 s2", 13 px tabular);
  - the reading tools (shown in the reading view);
  - Read (`#read-btn`), New chat and Print as quiet text buttons;
  - ⋯ (with "Copy chat as Markdown");
  - × ("Close the tutor").
- **`.panel-actions`:**
  - the scope switch (`radiogroup` "Work on": This slide / Whole deck), drawn as a recessed two-position selector with
    the chosen segment under white light;
  - the nine actions as 28 px keys in a 3-column grid, keeping classic's labels and titles (one list,
    `QUICK_ACTIONS`, feeds the grid and the Modes list);
  - shown only while the chat is empty: `.panel:has(#thread .msg-q) .panel-actions { display: none }` hides it as
    soon as the thread has a question (typed, slash, from another device, or opened from disk), and New chat brings
    it back.
- **`#thread`** is the honey paper.
- **The ask area:**
  - the Answers switch (`radiogroup` "Answers": Text / Voice; Voice carries a lamp, lit when chosen);
  - the compose box (✦, `#ask-input`, photo, dictate, `#ask-send`). In the open panel the Answers switch shares a
    row (`.ask-tools`) with a small key "✦ Modes" (`.modes-key`, pushed right) that opens `.modes-pop`, a `.pop`
    dialog "Modes" anchored above the whole ask area so the key stays visible (`.lit` while open; a second click
    closes it): the scope switch and the nine actions, two to a row on a phone or at 300 px. The ✦ at the start
    of the box (`.modes-btn`) opens the same list as a mouse shortcut (hidden from the accessibility tree, so the
    key is the one control). Changing the scope there redraws the panel with the list open again; keys pressed
    inside it stay in it; Esc, a click outside, or choosing closes it. In the closed ask bar the ✦ stays a plain mark;
  - `#voice-row` while reading.

**At 300 px** (`t-narrow`):
- The where-stamp drops under the title, and the tools stay on one line (container query below 400 px).
- The actions go two to a row.
- Display maths scrolls horizontally inside `.katex-display`; the panel never scrolls sideways.

**The empty chat** (`t-empty`): "Ask anything about this slide, or type / for a mode." (plus the Voice sentence in
Voice mode). Then `.earlier`: "Earlier chats in this course:" and up to five chats as link-buttons, ★-prefixed when
starred.

**A question** (`.msg-q`):
- A paper-2 strip with a 3 px rule-coloured edge, Archivo 560 at 15/21.
- The fold toggle (▾, "Hide the answer" / "Show the answer", `aria-expanded`) and the where-label (" · s2") in ink-2,
  tabular.
- Dictated questions keep 🎙; photos show as 64 × 48 thumbnails.

**The chat bar** (`.chat-bar`): sticky at the thread's top. The star (☆/★ "Star this chat" / "Unstar this chat",
`aria-pressed`; an amber star when on), the name (a button "Rename this chat"; click to edit as an input "Chat name"),
and any drill or practice status on the right with a lamp.

**Waiting and status** (`t-s0`, `t-s1`).
- `p.waiting` reads "Thinking…", "Writing a worked example…" or "Reading the whole deck…" with a lit lamp.
- Under it runs **the scan line**: a 2 px rule with a bright amber segment travelling across it, 1.6 s per pass
  `(.3,0,0,1)`. It is the only moving waiting indicator, and it runs only until the first text arrives. With "Writing…"
  the line is still.
- Status lines replace the text ("Reading the slide…").

**Streaming** (`t-s2`, `t-s3`).
- `.ans.live` text appears as it arrives, in Archivo 430 at 16/26, width 99.
- Headings 18/24 at 660 width 108; maths KaTeX at 1.08 em; tables with paper-2 header cells and rule lines.
- Citations are machined tags (`.cite`, 13 px 620). Terms are dotted-underline buttons. Hidden answers (`.spoiler`)
  are a hatched bar until shown.
- Drawings follow §7.1.

**Settled** (`t-s4`, `t-answer`).
- Under the answer: **Copy** (`.copy-one`) and **▶ Play** (`.play`) as small keys, then `.msg-foot` on the newest
  answer.
- The first what-next action is the amber key ("Try one on this ›", "Try one on this deck ›" or "Your turn: finish from
  here ›"). "Go deeper" is a quiet link.
- In a grill the only action is **End the grill: summary ›** (`t-grill`). In a drill the keys are **Hint**, **Show the
  answer**, **Skip** and **End the drill ›** (`t-drill`). In Practice by topic: **Done › next topic** or **Done › finish
  the deck** (`t-topic`).

**The drill status** on the chat bar: a lamp and "Drill · ELA-1 → TAX-1 · 3 done · 7/10 marks · 2/3 decks · 1 to
revisit" (its title holds the range). **The Practice by topic status:** "Practice · S&D-1 · Equilibrium (2/3)" (its
title lists the plan).

**Errors** (`t-failed`): the **fault readout** (§4.6) in place of the answer.

**The slash list** (`t-slash`):
- A machined pop-over above the compose box listing every command with its hint.
- The highlighted row is under white light; ↑/↓, Tab and Enter work as classic.

**Side questions** (`t-side`, `t-sidenested`, `t-sideerr`; `section.side-sheet`).
- A paper slip clipped over the lower 58% of the panel.
- Its header holds ‹ "Back to the previous side question" (when nested), "On the side · not added to your chat" and ×
  "Close the side question".
- Then `.side-anchor` quoting the term or selection, the answer, and its own compose box ("Ask a follow-up").
- **Nested sheets** stack: the one beneath shows 4% dimmer at its top edge.
- **Errors** appear as the fault readout inside the sheet.
- **"Ask about this"** (on selecting text) is a small amber key placed under the selection.

**Photos** (`t-photos`).
- `#ask-photos` sits above the compose box. "Adding…" is a hatched 58 × 44 plate; each thumbnail is a framed
  photograph with × ("Remove this photo").
- On phones the camera offers "Take a photo" / "Choose a picture" in a pop-over. On a laptop reachable from a phone:
  "Choose a file" / "Take it with your phone".

**A turn from another device** (`t-live`): the question strip carries "from another device" with a lit lamp at its right
end. The waiting line reads "Answering a question from another device…".

**The reading view** (`t-reading`; `.viewer.reading`, `.read-wide`).
- The stage leaves; the station becomes a single 860 px column of paper centred on the bay (full width with "Fit
  width").
- The header shows zoom − / 110% / + / Fit width.
- Read is under white light while on.

**Print** (`print`, full page). The chat on white for `#print-root`:
- a header rule with "Tutr · <code> · <deck>" and the date;
- the title, the italic meta line, then each "You (<tag> slide n): …" and each answer;
- drawings and plots in true colour on white; hidden answers expanded;
- no amber, no lamps.

A `.sheet-box` prints alone, as classic.

**Voice** (`t-voice`, `t-voiceready`, `t-voiceblocked`, `sig-cue-strip`).
- **The voice row** (`#voice-row`): a paper-2 strip with `#voice-state` ("Getting the voice ready…" with an unlit lamp,
  "Speaking…" with a lit lamp), ■ Stop (a small key), the Voice select and the Speed select. It wraps on narrow panels.
- **When the browser blocks playback,** the row shows the full blocked sentence, with no Stop.
- **While a Voice answer reads,** the only control under it is ■ Stop.
- **The spoken sentence** (`.snt.spoken`) is a band of white light: `#FFFFFF` with a soft white glow on light paper, or
  `#4C473F` with white text on night paper. A block said as one line (a drawing, a table, a formula) is lit whole.

**Dictation** (`states`):
- **Idle:** the mic glyph.
- **Listening:** the dictate key becomes a red tally lamp on a dark key (`.on`, `aria-pressed`, title "Stop and type out
  what you said (Ctrl+Space)"). The box is read-only with "Listening… tap ■ or Ctrl+Space to stop".
- **Writing:** "…" on a disabled key, with "Writing down what you said…".
- **Errors and permission denied** are toasts with a red lamp: "The microphone is blocked: allow it from the site
  settings."
- **Nothing heard:** "Didn't catch that. Tap 🎙 and try again." with an amber lamp.

### 4.6 Errors and the fault readout

Every `p.err` is a fault readout:
- a dark inset (`--fault-bg`) with an inner shadow;
- a red lamp at the left;
- the message in red Archivo 560 at 14/20: `#FF5A48` on light (5.6:1), `#FF6B57` on dark (7.1:1).

**Why red is allowed:** displays are light sources, so the readout may glow red under the law. Its text passes
ERR-001's red check (r > g + 60 and r > b + 60), so the design declares `error-red`.

The readout is used in the thread, in side sheets, in practice ("Try again" follows), in Usage (a failed call), and on
the page for "Unknown course." / "Unknown deck." / "Not found." / "The hub isn't responding. Start it again with
start.bat, then retry.".

### 4.7 Practice

Shots `p-*`. Starting a problem:
- **The stage** swaps to the thumbnail reticle: a 300 px slide in a keyline with small marks, "S&D-1 s3", and "‹ Back to
  slide".
- **The station** widens to 56% and becomes the practice panel: "Practise" or "Mixed problem", × "Back to the slide".

**The states:**
- **Writing** (`p-writing`): "Writing a problem for you…" with the scan line (or "Setting up your turn…", or "Writing a
  fresh variation…").
- **The problem** (`p-problem`):
  - "From S&D-1 s2–s3" with a lamp, and the problem in reading type;
  - the answer well (`textarea` "Your working", placeholder "Your working… (or add a photo of it)"), recessed, under
    white light on focus;
  - "Add photo" and "Send from phone" (plus "N photos added");
  - Hint (a quiet link) and the amber key **Check**.
- **Hints** (`p-hints`): "Hint 1", "Hint 2", then "Worked solution" as paper-2 boxes with a ruled edge. The button reads
  Another hint, then Show worked example, and is gone after the solution.
- **Marking** (`p-marking`):
  - Check is disabled.
  - The **probe pads** (eight small pads) light one after another, 1.2 s a cycle, with "Marking your work…" (then
    "Writing your feedback…").
  - The pads come down once per problem.
- **Wrong** (`p-wrong`), in `.result`:
  - **The ink mark** drops onto the verdict (160 ms) beside "Method right, an algebra slip in step 2.".
  - **Then:** the mistake tag "Algebra slip" and the feedback.
  - **The saved line:** "Saved to review · back tomorrow" (no mark on the wafer until tomorrow, §8).
  - **Last:** "See the full solution" (a disclosure) and the amber key **Try another** (or the session's next step).
- **Right** (`p-right`): the result is under white light, with ✓ in true green and "See the full solution". **Right with a
  hint** (`p-righthint`) adds "Solved with a hint · saved to review · back tomorrow".
- **Unreadable photo** (`p-unreadable`): "I couldn't read that photo.", "Try a clearer photo (flat, good light), or type
  the key steps." and **Check again**.
- **Send from phone** (`p-qr`): the QR dialog "Send a photo from your phone" with the QR on white (scannable), the
  tested sentence, and "Waiting for the photo…" with a lamp.
- **The phone photo page** (`u-before`, `u-after`; `#upload=`):
  - the slide reference and the problem;
  - a viewfinder plate ("Your page goes here: flat, in good light");
  - one 64 px amber key, "Take a photo of your working", then "Add another photo";
  - the status, "Sent ✓ (1 photo). Check your laptop, or add another.".
  - The session bar is hidden.

### 4.8 Reviews

Shots `r-*`.

**"1 of 3"** (`r-one`).
- **Left:** the course's wafer (340 px). Today's due decks carry their ink dots, and the deck under re-test is bracketed
  under white light. A legend: the ink dot means "A review due today. A clean answer lifts the mark and solves its
  deck."; a hollow ring means "Answered today, not cleanly: it comes back tomorrow."
- **Right:**
  - the count (`p.count`, "1 of 3");
  - the queue: one item per due review, holding its mark, **tag** and concept. The current item is under white light,
    a cleared one shows ✓, one coming back tomorrow shows a hollow ring.
  - The re-test card follows, with the same practice states.

**Repair** (`r-repair`).
- A clean answer (correct, no hint):
  - the result is under white light;
  - "The mark is lifted from S&D-2: cleared for today.";
  - on the wafer, S&D-2's ink lifts and its scribed check is drawn (REV-014 makes the deck solved).
- Otherwise the tested "It'll come back tomorrow." shows, and the queue item's mark becomes a hollow ring.

**"Reviews done"** (`r-done`): "Reviews done", "3 items reviewed.", one tag per item (cleared, or back tomorrow), and
**Continue: new slides** (in a session) or "Back to <tag> · slide n".

**"Nothing due"** (`r-nothing`): "Nothing due" and "Nothing to review today.".

### 4.9 Sessions, the drill, and Practice by topic

- **The bar:** §4.1.
- **"One line to remember"** (`s-note`):
  - the title (40 px), the subtitle ("Shown next time this comes back." or "Nothing was missed today; a line still
    helps.");
  - a 54 px field "The clue I missed was…" (white light on focus), the amber key **Finish** and **Skip**;
  - the route summary: four lit stations with what was done.
- **"Session done"** (`s-done`): the done card, with "Your note will show up next time this comes back." or "Nice
  work.", **Home**, and five lit stations.
- **The drill setup** (`d-drill`).
  - The dialog "Exam drill" with the tested explanation.
  - **Decks in range:**
    - the quick choices: the select "From the start up to…", the link "Quiz 2 (W2–3)", All and None;
    - one checkbox per lecture deck "<tag> · W<week> · <title>", grouped under `.drill-topic` headings. The boxes are
      real inputs drawn as recessed squares, lit with a check when ticked.
  - **Format from:** one box per paper, and "None ticked: the format of the course's assessments.".
  - **Focus:** a textarea with its placeholder.
  - **Start the drill:** the amber key.
  - **The range on a wafer:** at the right on desktop, a 200 px wafer shows the ticked decks inside a bracket labelled
    "Drill" (`aria-hidden`), updated as boxes change.
  - "Pick at least one deck." appears as a fault readout.
- **The drill and topic statuses and buttons:** §4.5.

### 4.10 Notes, the tutor's memory, an old chat

- `notes`: a paper sheet (760 px) with the rendered Markdown, maths and a table.
- `memory`: "What your tutor remembers" as a notes page.
- **An old chat** (`#chat=`): the same sheet, with Copy chat and Save as PDF as small keys.
- **"Not found."** is a fault readout.

---

## 5. The visual system

### 5.1 Colour tokens

Every value is inside the guard rails' YR bounds (light body L .86–.90, C .05–.08, h 80–100; reading surfaces L .82–.94,
C .04–.08; dark body L .15–.22, C .010–.025, h 60–80). The OKLCH values were computed by
`.agentTempWork/redesign/matter/scratch/palette.py`.

**Light ("bay lit")**

| Token | Hex | OKLCH | Use |
|---|---|---|---|
| `--bay` (body) | `#EDD9B5` | .893 / .052 / 82 | the room; `design.json` light `rgb(237, 217, 181)` |
| `--bay-2` | `#E9D3AD` | | sidebar, session bar |
| `--bed` | `#E1C8A2` | .844 / .058 / 78 | the stage bed |
| `--lip` | `#E7D0AA` | .867 / .056 / 80 | the lip under the slide |
| `--paper` | `#F5E6C9` | .929 / .042 / 84 | the station, sheets, dialogs, the card |
| `--paper-2` | `#F0DDBC` | .905 / .048 / 82 | questions, table headers, hint boxes |
| `--well` | `#F7EACE` | .940 / .039 / 86 | inputs |
| `--ink` | `#302318` | .268 / .028 / 62 | text |
| `--ink-2` | `#6A5540` | .469 / .041 / 65 | secondary text |
| `--rule` / `--rule-2` | `#CEBB9E` / `#B39A79` | | lines, outlines (non-text) |
| `--go` | `#C47F12` | .653 / .137 / 70 | the illuminated primary key (label `#302318`, bezel `#302318`) |
| `--lamp` | `#F2A635` | | pilot lamps (light sources) |
| `--lit` | `#FFFFFF` | | white light: selection, focus, examined |
| `--band` | `#FFFFFF` | | the spoken sentence |
| `--window` / `--window-lit` | `#F2E1C1` / `#FFFFFF` | | a drawing window unlit / lit |
| `--bezel` | `#3E3022` | | the station and dialog frames |
| `--chuck` | `#3B2E20` | | vacuum chucks |
| `--fault-bg` / `--fault` | `#24180E` / `#FF5A48` | | the fault readout |
| `--pass` | `#1F7A45` | | ✓ under white light |
| ink dot | `#17110B` with a specular highlight | | the review mark |

**Dark ("bay at night")**

| Token | Hex | OKLCH | Use |
|---|---|---|---|
| `--bay` (body) | `#18110B` | .185 / .017 / 62 | `design.json` dark `rgb(24, 17, 11)` |
| `--bed` | `#0F0A06` | .150 / .013 / 64 | the stage bed, under the bias light |
| `--paper` | `#241C14` | .233 / .019 / 67 | the station, sheets |
| `--paper-2` | `#2D251B` | | questions, headers |
| `--well` | `#1D1610` | | inputs |
| `--ink` | `#EDE0C8` | .911 / .035 / 83 | text (cream) |
| `--ink-2` | `#C0AA8D` | .750 / .047 / 75 | secondary text |
| `--go` | `#E3A23A` | .757 / .139 / 75 | the primary key (label `#18110B`) |
| `--lit` / `--band` | `#4C473F` (text `#FFFFFF`) | .400 / .015 / 80 | white light falling on dark material: selection, focus, the spoken sentence |
| lit, strong | `#EFE9DE` (text `#1B140D`) | | a correct result, the primary key's focus |
| `--window` / `--window-lit` | `#15120F` / `#1D1B18` | | drawing windows. Never white at night; the lamp lights the parts, not the panel. |
| `--fault-bg` / `--fault` | `#110B07` / `#FF6B57` | | the fault readout |
| `--bezel` | `#0B0806` | | frames |
| bias light | `rgba(242,166,53,.17)` within 60 px, `.08` within 210 px | | round the slide |

**Contrast of every text style** (WCAG ratios, computed):

| Text | Light | Dark |
|---|---|---|
| ink on bay / bed / lip / paper / paper-2 / well / lit / window | 11.0 / 9.4 / 10.2 / 12.4 / 11.4 / 12.8 / 15.2 / 11.8 | 14.3 / 15.1 / 14.1 / 12.9 / 11.6 / 13.7 / n/a / 14.3 |
| ink-2 on bay / lip / paper / paper-2 / well | 5.1 / 4.7 / 5.7 / 5.3 / 5.9 (never on bed: 4.35) | 8.3 / 8.2 / 7.5 / 6.7 / 8.0 |
| the primary key's label | 4.6 | 8.4 |
| the spoken band | 17.7 | 9.2 |
| fault readout text | 5.6 | 7.1 |
| ✓ on a lit result | 5.3 | 5.8 (`#17663A`) |
| die tags (ink or white chosen by the die's luminance; `K.textOn`) | ≥ 4.6 on every oxide stop | same |

### 5.2 Typography

**Archivo** (Omnibus-Type, SIL Open Font License 1.1; no Reserved Font Name), as one variable family on two axes:
- vendored as `designs/yellow-room/fonts/Archivo-YR.woff2` (114.5 KB) and `Archivo-YR-Italic.woff2` (127.3 KB), with
  `Archivo-OFL.txt`;
- subset to Latin (U+0000–017F), General Punctuation, super and subscripts, arrows and common maths symbols;
- axes limited to weight 300–800 and width 62–125.

```css
@font-face { font-family: "Archivo YR"; src: url("fonts/Archivo-YR.woff2") format("woff2");
  font-weight: 300 800; font-stretch: 62% 125%; font-style: normal; font-display: swap; }
@font-face { font-family: "Archivo YR"; src: url("fonts/Archivo-YR-Italic.woff2") format("woff2");
  font-weight: 300 800; font-stretch: 62% 125%; font-style: italic; font-display: swap; }
```

Dingbats the font lacks (✓ ★ ☆ ▶ ■ ✦ ⋯ 🎙) fall back to `"Segoe UI Symbol"`. Where the design shows them as glyphs it
uses its own SVG icons, but the tested text stays.

| Role | Size / line | Weight | Width (`font-stretch`) | Notes |
|---|---|---|---|---|
| The "when" on the card | 50/52 | 330 | 125% | tracking −.025em |
| The next test on the card | 32/36 | 680 | 112% | |
| Page title (course code, done cards) | 40/44 (38 for done) | 700 | 114% | tracking −.02em |
| End-card title, dialog-page headings | 34/38 | 700 | 112% | |
| Panel and dialog titles | 17–19 | 680 | 110% | |
| Answer headings | 18/24 (h3 16.5) | 660 | 108% | |
| Answer text, problems | 16/26 | 430 | 99% | the reading face; never below 16 |
| UI text | 15/22 | 450 | 100% | |
| Keys | 14 (13 in the actions grid) | 580 | 104% | |
| Captions, meta, where-stamps | 13/18 | 500–600 | 100% | the minimum anywhere |
| Die tags | 13 | 640 | 92% | ≥ 4.6:1 on every die colour |
| Counters, numbers | 16 | 640 | 112% | `font-variant-numeric: tabular-nums lining-nums` |

Nothing a student must read is below 13 px. KaTeX stays at 1.08 em, exactly classic.

### 5.3 Grid, spacing and shape

**Spacing.** A 4 px base, used at 4, 6, 8, 10, 12, 14, 16, 18, 22, 26, 34 and 44.
- Pages have 30–64 px gutters.
- The home grid is two columns: the stage at `minmax(0, 1fr)` and the card at 440 px, with a 56 px gap and a 1320 px
  maximum width.
- The course page is 520 px + `minmax(0, 1fr)` with a 48 px gap.

**Heights.**
- Keys: 36 px (30 small, 54 big, 56 on phones). The rail: 56 px. The lip: 64 px. The session bar: 34 px.
- The default station width is 440 px (`--panel`). The practice station is 56%.

**Radii by object.**
- Keys 3–5 px; the selector 5 px; paper 2 px; dialogs 6 px; the wafer round.
- There is no single radius applied everywhere.

**Depth.** Machined edges only:
- an inset top highlight (`--hi`) and a contact shadow (`--lo`);
- one soft drop shadow for objects that sit on the bay (card, dialogs, chuck).

No blur, no glass, no translucency except the scrim.

### 5.4 Materials

| Material | Rendering |
|---|---|
| **Polished silicon** | A 140° linear gradient `#D5D9DD → #A6ADB4 → #C5CACF → #90979E`, a conic thin-film tint (lavender, cyan, gold, rose at 15–22%), a 2 px white edge and the notch. Under amber light: `filter: sepia(1) saturate(1.35) hue-rotate(-8deg) brightness(.92) contrast(.92)`. |
| **Dies** | The oxide colour (§8) plus a diagonal sheen gradient, with a 1 px dark edge. |
| **The vacuum chuck** | `repeating-radial-gradient` grooves, 13 px pitch. |
| **Anodised keys and jogs** | A vertical (or horizontal for jogs) gradient `--key-top` → `--key-bot`, an inset top highlight and a 1 px soft edge. |
| **Quartz** | The 1 px keyline. |
| **Cleanroom paper** | Flat `--paper`, with no texture, grain or noise anywhere. |
| **The ink dot** | Radial gradients: a near-black body with a specular highlight. In dark mode, a hairline amber rim. |

### 5.5 Iconography

The design's own SVG icons: a 20 px box, 1.5 px strokes, square caps, mitre joins, 45° chamfers. Their sources are in
`mockups/kit.js` (`K.icon`, `K.brand`, `K.amarks`).

| Icon | Shape |
|---|---|
| sidebar | lot list: three rules and a chevron |
| search | reticle: a circle with four ticks and a handle |
| more | three alignment ticks |
| close | × |
| prev / next | chevrons, square caps |
| camera | an aperture |
| mic | a capsule |
| open the tutor | a panel arrow |
| star | filled / outline |
| play / stop | solid triangle / square |
| copy | two offset frames |
| print | a printer |
| caret, fold | chevrons |
| brand | a die grid with its centre die lit white |
| favicon | the same grid on a `#c47f12` rounded rect (`rx="8"`) |

### 5.6 Slide framing and the glare plan

**Framing.** The slide is never touched: no filter, tint, overlay or radius on the image.

Round it, from the inside out:
- 6 px of bed;
- the 1 px quartz keyline;
- the four alignment marks, 26 px off the corners.

Nothing overlaps the image.

**Light mode.**
- The bed (`#E1C8A2`) carries a soft pool of exposure light centred on the slide (a radial gradient to
  `rgba(255,250,238,.55)`).
- The step from the slide's white to the pool is 1.25:1, and to the bed 1.62:1.
- The surround is calm and warm, and the white slide reads as lit, not cold. The colour-rich bar chart (`viewer-sort`)
  keeps its exact blues and oranges.

**Dark mode.**
- The bed is `#0F0A06`, with an amber bias light outside the image (three box-shadows: 1 px at 10%, 60/22 px at 17%,
  210/70 px at 8%).
- The step from the slide's white to the lit ring at its edge is 13.9:1, against 19.7:1 to the bare bed. Classic's
  dimmed slide (`brightness(.88)`) on its ground is 14.7:1.
- So Yellow Room is gentler at the edge without touching the image.
- The brief now allows a brightness reduction down to 0.8. This design uses none: the light round the slide does the
  work, and the slide stays the only cool light in the room.

---

## 6. The motion system

**Character.** A damped machine: fast acceleration, critically damped, never a bounce, never a decorative ease-in.

| Name | Curve | Use |
|---|---|---|
| `--machine` | `cubic-bezier(.3, 0, 0, 1)` | everything that moves |
| `--bloom` | `cubic-bezier(.2, 0, 0, 1)` | colour arriving under the beam |
| linear | `linear` | the beam's raster and the scan line's travel |

| What moves | Duration | Curve | Notes |
|---|---|---|---|
| Alignment marks on a slide step | 90 ms in + 90 ms out, 2 px | machine | outside the image |
| Alignment marks on a deck load | 160 ms, from 8 px out | machine | once per deck |
| The beam writing a drawing part | 160 ms per part | linear `clip-path: inset(0 0 100% 0)` → `inset(0)` | each part once; if the text outruns it, it finishes instantly |
| Colour bloom (a part takes white light) | 220 ms | bloom | CSS `filter` transition on SVG parts |
| Fade back to spill | 220 ms | bloom | |
| The window lamp coming on | 500 ms | bloom | the background colour only (light mode); parts take full colour |
| The spoken band moving to the next sentence | 120 ms | machine | |
| Brackets snapping round a part | 0 ms (they appear with the colour) | | never animate position |
| The scan line (waiting) | 1.6 s per pass, looped | machine | only until the first text arrives |
| Probe pads while marking | 1.2 s cycle, 8 steps | steps | only while marking |
| The ink mark dropping on a wrong verdict | 160 ms drop + 80 ms spread | ease-in, then machine | once |
| Repair (ink lifts, check scribed) | 160 ms lift + 200 ms stroke | machine; stroke-dashoffset | once per clean review |
| Wafer travel home → course | 240 ms | machine | FLIP, non-blocking |
| Die → stage ghost keyline | 180 ms | machine | no fill, no flash |
| Station, sidebar, Text panel | 200–220 ms | machine | width or height |
| Dialogs, menus, toasts | 120–160 ms | machine | 4–8 px + opacity |
| Lamp warm-up on a full page load | 480 ms, once | ease-in | the bay's lamps; not on route changes |
| The inspection lamp (home, desktop) | follows the pointer, once per animation frame | | hover only; paused when hidden |

**What never moves:**
- the slide image (no travel, settle, fade, scale or filter);
- text once written;
- the wafer's dies (they never re-lay out on hover);
- the panel, unless dragged;
- anything behind the slide.

There are no idle loops. The only loops are the scan line and the probe pads, and both run only while the student
waits.

**The motion inventory: what can move while text is on screen.** The estimates assume an evening of 3 h with 500 slide
steps, 25 questions, 6 drawings and 10 practice checks.

| Motion | Near reading text? | Per hour | Each | Total per hour |
|---|---|---|---|---|
| Mark lock on step | no (outside the image, at the corners) | ~170 | 180 ms, 2 px | ~31 s |
| Scan line | under the waiting line only, before any text | ~8 | 2–8 s | ~40 s |
| Beam per drawing part | in the drawing window | ~8 (2 drawings × 4 parts) | 160 ms | ~1.3 s |
| Colour bloom on cue | in the drawing window, following the voice or text | ~10 | 220 ms | ~2 s |
| Spoken band | in the text: the voice-follow device itself | continuous in Voice mode | 120 ms per sentence | n/a |
| Probe pads | in the result area, while marking | ~3 | 2–6 s | ~12 s |
| Ink drop / repair | the result card, once each | ~3 | 160–360 ms | ~1 s |

**Mark lock at 500 steps.** The lock is a 2 px, 180 ms excursion of four 26 px marks, outside the image and never in
the reading area. Over 500 steps it adds up to about 90 s of peripheral motion a night. If inspectors still find it a
tic, the fallback is to animate only on deck load (one constant to change: `--lock-px: 0` on steps).

**Reduced motion** (`prefers-reduced-motion: reduce`):
- **CSS:** every transition and animation duration is set to `.01s` (the global rule in `style.css`).
- **JS motion stops:**
  - the pointer lamp is not attached;
  - the scan line and probe pads are still (a static amber segment, and three pads lit);
  - the beam is skipped (parts appear whole);
  - colour changes are instant;
  - the ink and repair are drawn in their final state;
  - the FLIP and the ghost keyline are skipped.
- **Stills:** `sig-cue-play-still-*.png` and `home-still-*.png`.

---

## 7. Signature moments, frame by frame

### 7.1 Colour on cue (`sig-cue-strip-light.png`, `-dark.png`; player: `mockups/cue-play.html`; still: `sig-cue-play-still-*.png`)

The scripted answer's drawing has four named parts: `demand` and `supply` in sentence 1, and `eq` and `price-line` in
sentence 2.

**The rule:**
- **Unlit window.** While a drawing is being described (`.ans.cueing`), its window is unlit (`--window`). Every drawn
  part that is not under the beam is in the room's amber (`filter: var(--amber-mono)`), and parts not yet named are
  hidden (`.cue-hide`, DRW-006).
- **The beam.** The parts named by the latest sentence (`.cue-on`) take white light: their true colour, a white glow,
  and four hairline brackets round their union.
- **Spill.** Parts lit earlier (`.cue-seen`) keep a spill of colour (`filter: sepia(.62) saturate(.9)`), so demand stays
  readably red and supply blue when the beam moves on.
- **The lamp.** When the description ends (the answer completes, the reading ends, or two sentences pass without a
  part), `.cueing` goes: the lamp comes on, every part is in true colour, and nothing is bracketed.
- **Drawings without named parts arrive lit.** Plots (`svg.plot`) and Mermaid diagrams without cues are under the lamp
  from the start, so a two-series plot is readable at every frame.

**Text clock** (the stream at the lab's pace):

| t | Frame |
|---|---|
| 2.0 s | The svg block closes. The window is unlit; the axes, P/Q/D/S and "E (20, 60)" are amber; the four named parts are hidden; "Writing…" with the scan line still. |
| 2.5 s | Sentence 1 arrives: demand turns true red and supply true blue, with brackets round both. |
| 3.1 s | Sentence 2: E (orange) and the price line take the beam; demand and supply drop to spill. |
| 3.7 s | Two sentences pass without a part: the lamp comes on (500 ms); every part is in true colour, with no brackets. |
| 4.4 s | Settled: Copy, ▶ Play and "Try one on this ›" under the answer. |

**Voice clock** (the paced reading):

| t | Frame |
|---|---|
| 0:06 | The spoken line "Here is the picture…": the window is put up unlit and lit whole as a block (the band ring); the parts are hidden. |
| 0:09 | Sentence 1 spoken: its band of white light; demand and supply bloom (220 ms). |
| 0:13 | Sentence 2: the beam moves to E and the price line; the earlier parts are in spill. |
| 0:17 | "The table shows…": the table is lit whole; the drawing holds its state. |
| 0:31 | The reading ends: the lamp comes on, and the voice row goes. |

### 7.2 The night table (`home-desktop-dark.png`)

There are no frames: it is a still.
- The room is umber-black.
- The one coloured object is the wafer under the inspection lamp: gold for read decks, blue for the deck half-seen, grey
  for bare silicon, three ink dots, and the dashed Quiz 2 bracket.
- The one glowing object is the amber Start key.
- "tomorrow" is set at 50 px width 125.

Nothing moves.

### 7.3 Repair (`r-one` → `r-repair` → `r-done`)

| t | Frame |
|---|---|
| 0 ms | **Check** pressed: the probe pads come down (once), "Marking your work…". |
| result | The result card takes white light: "✓ Right on both…". |
| +0–160 ms | On the wafer, the ink dot on S&D-2 lifts (scale 1 → .6, rise 4 px, fade). |
| +160–360 ms | The scribed check draws on the die (stroke-dashoffset); the queue item's mark becomes ✓. |
| end | "The mark is lifted from S&D-2: cleared for today." and **Next review**. |

### 7.4 Aligned (deck load)

| t | Frame |
|---|---|
| 0 ms | The slide is shown at once; the four marks sit 8 px out. |
| 0–160 ms | The marks converge to rest (machine curve). |
| after | On each later step, the marks give a 2 px, 180 ms tick; the image never moves (`step-desktop.png`). |

---

## 8. The data mapping

| Visual | Source (API field) | Computed in the browser |
|---|---|---|
| Which wafer is on the chuck | `/api/home` `suggested` | |
| The next-test line, the scope bracket, "covers…" | `course.next` (`name`, `when` through `whenText`, `topics`, `assumed`) | covered dies = lecture decks whose `topic` is in `next.topics` |
| Dies (one per lecture deck with `slides > 1`) | `course.topics[].decks[]` (`tag`, `title`, `slides`, `state`, `last`, `week`) | `K.layout` places them; lecture order = week, then order |
| A die's colour (the share seen) | `/api/deck?course=&tag=` → `state.seen.length` / `slides` (one read-only GET per die, in parallel) | `K.oxide(fraction)`: 0 → silicon grey; then tan, bronze, violet, royal blue, light blue, pale green-gold, light gold; 1 → gold. Before the counts arrive (or for rack wafers): new = 0, started = .5, read and solved = 1 |
| The scribed pass mark | `state === "solved"` | |
| Ink dots (≤ 3 per die) | `/api/reviews?course=` → items (`deck`) | grouped by deck; **means due today, nothing else** |
| "N due today on …", the review line | `course.reviews.count`, `minutes`, items' `deck` | |
| Rack wafers | the same course data | state-only colours, under amber; no extra requests |
| "2 of 13 slides seen" (scope legend) | die seen counts | sum over the covered dies |
| Field map | `/api/deck` `slides`, `state.seen`, current `n` | |
| The sidebar's die swatches | as the dies | |
| Review queue items | `/api/reviews` (`id`, `concept`, `deck`, `mistake`) | outcome per item from the check reply (`correct` and `saved`), this page's lifetime only |
| Repair (ink lifted, check scribed) | the check reply: `correct` true and `saved` false on a review problem | the deck's solved state is re-read (`refreshDeckState`) |
| The hollow "back tomorrow" ring | the check reply: `saved` true | shown only on this page, never on a wafer |
| The drill range wafer | the drill setup's checkboxes | live, from the ticks |
| Drill and topic statuses | `chat.drill`, `chat.practice` (classic `drillStatus`, `topicPracticeStatus`) | |
| Usage | `/api/usage` | |
| History | `/api/chats` (`id`, `title`, `starred`, `course`, `code`, `deck`, `count`, `updated`) | filtered to the course, starred first then newest (the hub's order) |

**Never shown:**
- a review step, a due date or a schedule;
- a mistake not due today on a wafer;
- a hinted solve after a reload;
- any per-item history.

A mark dropped at a wrong answer is in the result card only. The wafer shows it the day it falls due.

**Requests.**
- Home adds one `/api/deck` per die of the suggested course (≤ 15, in parallel, read-only) and one `/api/reviews`.
- The course page adds one `/api/deck` per die and one `/api/reviews`.
- These are cached for the life of a route, and are re-read on each visit (NAV-044 and NAV-066 freshness).

---

## 9. Accessibility

- **Contrast:** §5.1. Every text pair passes AA in both themes; non-text UI boundaries pass 3:1 (keys carry a 1 px
  edge; the amber key carries a 1 px umber bezel).
- **Focus** (`:focus-visible`):
  - Keys and links take white light and the four alignment corners (`.bk::after`: 9 px arms, 2 px ink, 6 px outside).
  - Inputs take white light and a 1 px ink outline with a soft glow.
  - Focus never relies on colour alone: the corners are ink.
- **Keyboard:** unchanged from classic (routes, arrows, PageUp/Down, T, Z, R, W, /, [, Ctrl/Cmd+K, Space hold-to-talk,
  Ctrl+Space, the Escape order).
  - Hero wafer dies and course-page dies are links in reading order.
  - The separator keeps ←/→.
- **Names:**
  - Dies have full `aria-label`s.
  - The dots group keeps "N of M decks solved", and each die span's `title` is "<tag>: <state>".
  - The alignment marks, field map, wafer texture, scope bracket, drill-range wafer and lamps are `aria-hidden`; their
    information is also in text.
- **Colour is never the only channel:**
  - Die states also carry "seen/total", the check, the ink dot and the legend.
  - Drawing parts keep their shapes and labels.
  - The spoken band is a band.
  - Errors are worded and carry the readout frame.
- **Touch:** every phone target is ≥ 44 px (footer keys 52 × 44, Start 56 px, the photo key 64 px).
- **Reduced motion:** §6.
- **Dictation, voice and live sync** keep their tested names and states.

---

## 10. Performance plan and budget

| Item | Budget | Plan |
|---|---|---|
| Fonts | ≤ 600 KB | 242 KB (two WOFF2), `font-display: swap`, preloaded |
| Own JS beyond the fork | ≤ 400 KB | `world.js` (wafer, oxide, field map, marks, icons, brackets) about 14 KB; changes in `app.js` about 20 KB |
| CSS | | about 45 KB, one file |
| Images | none | every material is CSS or SVG; no bitmaps |
| Slide stepping | instant | the image swaps in place; the next image preloads (classic); no animation touches the image |
| Streaming | no jank | colour filters apply only to the small SVG of a drawing being described; brackets are recomputed only when `.cue-on` changes (`getBBox` on ≤ 6 parts) |
| Home | first paint < classic + 30 ms | the wafer paints from course data at once; die colours update when the `/api/deck` replies land (no layout shift: only fills change) |
| Ambient effects | pause when hidden | the pointer lamp listens only on desktop, only while the pointer is over the wafer, and detaches on `visibilitychange`; the scan line and pads are CSS and stop with the state |
| Phones | scale down | no pointer lamp; no grid texture behind the slide; mini wafers are HTML spans (cheap); dialogs are bottom sheets |
| Avoid | | `backdrop-filter`, animated box-shadows, full-page filters. The amber filter applies to SVG parts only, never to a container holding the slide. |

---

## 11. The implementation plan

### 11.1 Folder

`designs/yellow-room/`, holding:
- `index.html`, `app.js`, `style.css`, `visuals.js`, `drafts.js`, `pcm-worklet.js` (copied from `static/`, then
  transformed);
- the new `world.js`;
- `fonts/` (vendored: `Archivo-YR.woff2`, `Archivo-YR-Italic.woff2`, `Archivo-OFL.txt`);
- `design.json`;
- this `DESIGN.md`.

`vendor/` stays shared from `static/`.

### 11.2 `index.html`

- **The favicon:** the die-grid icon. Its rounded `rect rx="8"` has `fill="#c47f12"` (the lowercase match NAV-103 does).
- **Preload** both fonts.
- **Header markup:** keep every id and label (`#nav-btn` "Show or hide the topics sidebar", the brand `a.brand`
  "Tutr home", `#crumbs` "Where you are", `#search-btn`, `#menu-btn` "More"); swap the inner SVGs for the design's icons.
- **The menu:** turn the two checkboxes into lamp-styled real inputs (`appearance: none`). Keep `#slides-only-row`,
  `#dict-preview-row`, `#phone-item` and `#usage-sum`.
- **Dialogs:** keep `#history-dlg`, `#usage-dlg` and `#qr-dlg`, adding the bezel class.
- **Scripts:** load `world.js` before `app.js`.

### 11.3 `world.js` (new)

Port it from `mockups/kit.js`:
- `ICON`, `BRAND`;
- `alignMarks()`;
- `fieldMap(n, seen, here)`;
- `OXIDE`, `oxide(f)`, `textOn(rgb)`;
- `layoutDies(n, R, aspect, gap, edge)`;
- `waferSVG(dies, opts)` (dies as links, the scope bracket with its tab placed on a cell with free space above, ink
  dots, pass marks, the lit die);
- `waferMini(decks, size)` (HTML spans, the dots group);
- `inkDot()`;
- `bracketCues(root)` (§11.4).

### 11.4 `app.js`: function by function

**Home and course.**
- **`showHome`.** Build the hero (the chuck and `waferSVG` of the suggested course's dies), the card (caption `div`,
  `p.next-line` with the spans, the Start key `.key.go.big`, `p.under`, the legend) and `nav.courses` (one `a.course-row`
  per course with `waferMini`). Keep `#main p` order and NAV-090.
  - Then fetch `/api/reviews` and the dies' `/api/deck` (`Promise.all`, guarded by `routeToken`), and update fills and
    dots in place.
- **`dotsFor`** becomes `waferMini`: the same aria-label and title, with one titled span per lecture deck where
  `slides > 1`, and nothing else titled.
- **`showCourse`.** Two columns: the map (sticky) and the record. Keep:
  - `h1.page-title`, `p.page-sub` and the next line (+ " (scope assumed)");
  - "Start session" (`.key.go`), the review line;
  - "Continue reading…" (`a.link`), "Exam drill ›" (`button.link`);
  - `.topics > section.topic > button[aria-expanded]`, `.practice-list`, `p.notes-line`.
  - Add the linked hover: `mouseenter` / `focusin` on rows and dies toggle `.lit`.
- **`deckRow`:** a swatch with `title=stateLabel(state)` (the classic dot's title moves to the swatch), plus the ink
  corner when due. Keep the text and chips.

**The viewer.**
- **`buildViewer`.**
  - Stage markup: `#stage-main` holds `.reticle` (the `alignMarks` + the img).
  - The jog keys `#prev`/`#next` keep their labels.
  - `.stage-foot` becomes the lip:
    - `.mob-arrows` keeps "Previous slide" / `#counter-m` / "Next slide";
    - then `.fieldmap`, `#counter` and `#text-btn`;
    - when the tutor is closed, the ask bar renders into the lip.
  - Swipe, tap and dblclick handlers are unchanged.
- **`showSlide`.** Unchanged logic. In addition, update the field map, run `markLock()` (WAAPI on the four marks, 2 px,
  skipped under reduced motion) and, on a deck change, `markAlign()` (8 px, 160 ms). Never touch the img's transform or
  filter. The end card becomes the empty plate with marks.
- **`fitSlide`:** subtract the reticle's 12 px.

**The tutor.**
- **`renderTutor`.**
  - **Closed:** the ask bar's compose box goes in the lip.
  - **Open:** `.tutor` gets the bezel class; the `.panel` markup is as now. Keep every label, title and id
    (`#tutor-where`, `#read-btn`).
  - `scopeSwitch` and `viewSwitch` become the selector styling; the lamp goes in the Voice option.
  - The actions keep their `button` titles.
- **`drawThread`, `answerEl`, `answerTools`.** The same structure and classes (`.ans`, `.msg-a`, `.msg-q`, `.chat-bar`,
  `.earlier`, `.msg-foot`). Copy and ▶ Play become `.key.small`. The first what-next button gets `.key.go`; the rest stay
  links.
- **`answerView`, `applyCues`, `showCues`, `endCues`, `litOnly`.**
  - Keep the cue machinery and its classes.
  - Add `cue-seen` to a part once it has been `.cue-on` (a `Set` on `root.cue`).
  - Call `bracketCues(root)` after each `applyCues`: remove the old `g.cue-brackets`, take the union `getBBox()` of the
    `.cue-on` parts per svg, and append 4 L-paths 7 px outside.
  - The `.diagram` holding a cue-svg gets `.cue-host`.
  - `endCues` removes the brackets. `.cueing` leaving turns the lamp on (CSS).
- **`svgStream`, `penOn`.** Replace the pen stroke with the beam: on each new part, animate `clip-path` from
  `inset(0 0 100% 0)` to `inset(0)` over 160 ms linear (WAAPI). If streaming is ahead, run it at once. Skip it under
  reduced motion.
- **`glowText` and `.spoken`:** CSS only.
- **`sideAsk`, `openSide`:** the sheet markup is unchanged (`section.side-sheet`, `.side-anchor`). The `side-followup`
  fix is in §11.6.
- **`composeBox`, `dictateButton`, `dictShow`:**
  - the classes for the slot;
  - the dictate key's `.on` state shows the red tally lamp;
  - "…" while writing;
  - placeholders and titles unchanged.
- **`voiceRow`, `voiceSet`:** row markup, a lamp in `#voice-state`, unchanged texts.

**Practice and reviews.**
- **`startPracticeInPanel`, `restoreStage`.** The thumbnail becomes `.thumb-ret` with small marks (the same img, caption
  and "‹ Back to slide"). `.tutor.focus` is 56%.
- **`runPractice`, `resultEl`.**
  - Probe pads during marking (a 1.2 s CSS steps animation; once per problem).
  - The wrong result: the ink drops on the verdict (WAAPI, 160 ms + 80 ms).
  - The pass result: `.result.pass` (white light).
  - The words are unchanged.
- **`showReview`.**
  - Two columns: the wafer (course data, plus the `/api/deck` seen counts and the review items' dots) and the queue,
    then the practice area.
  - In `afterResult`: on a clean result, run the repair animation (`liftInk(tag)` then `scribe(tag)`) and update the
    queue item; otherwise show the hollow ring.
  - The done card shows the per-item tags.

**Sessions, menus and dialogs.**
- **`renderSessionBar`:** stations with lamps. Keep the buttons, `aria-label`, `aria-current`, `.done` and `.current`.
- **`showNoteStep`:** restyle, plus the route summary. The words are unchanged.
- **`openMenu`, `closeMenu`, `showUsage`, `showPhoneQr`, `sendFromPhone`:** classes only, plus the Usage big numerals.
- **`showHistory`:** new; the `history` fix is in §11.6.
- **`openSearch`, `closeSearch`, the search keydown:** the `search-escape` fix is in §11.6.

**Other.**
- **`toast`:** adds a lamp (amber, or red when the text names a failure).
- **`showUpload`, `showOldChat`, `showNotes`, `printChat`:** classes. Print CSS: black on white for `#print-root`.

### 11.5 `visuals.js` and `style.css`

**`visuals.js`.**
- `VIS_COLORS` is replaced at runtime by theme: light `["#C8462E", "#2C62B8", "#1F8A5B", "#8A4FC8", "#B36B10",
  "#0F7C8C"]`, dark `["#FF7E66", "#79A6F2", "#5FCB93", "#BB91F2", "#F2AE52", "#45C3D2"]`.
- The Mermaid `initialize` uses `theme: "base"` with the `themeVariables` in `mockups/kit.js` (`K.mermaidInit`) and the
  font family "Archivo YR".
- The plot classes are styled by `style.css`.

**`style.css` architecture** (one file, in this order):
1. `@font-face`;
2. tokens (`:root` light; `@media (prefers-color-scheme: dark) :root`);
3. base;
4. materials (`.paper`, `.bezel`, `.lamp`, `.bk`);
5. keys and links;
6. the rail and session bar;
7. home and the wafer;
8. course;
9. viewer, stage and lip;
10. sidebar;
11. station and thread;
12. drawings and cues;
13. voice and dictation;
14. practice and review;
15. dialogs, menu, search, toast;
16. phone (`@media (max-width: 760px)`);
17. container queries (the station below 400 px);
18. reduced motion (`*{transition-duration:.01s!important;animation-duration:.01s!important;animation-iteration-count:1!important}`);
19. print.

Port from `mockups/yr.css`, dropping the mockup-only `.t-light` and `.t-dark` classes.

### 11.6 The declared fixes (`design.json` `fixes`)

| Key | Change | Test |
|---|---|---|
| `history` | `showHistory()` opens `#history-dlg` (the heading `#history-title`). The title is "History · <code>" in a course (route, session or deck) or "History" on home. The list comes from `/api/chats`, filtered to the course (or all courses on home). Each row is a `div.hist-row`: the star button ("Star this chat" / "Unstar this chat", `aria-pressed` → `/api/chat/update {starred}`); the title button ("Rename this chat" → an input "Chat name", Enter or blur saves through `/api/chat/update {title}`, Esc cancels); the meta button "<code> · <deck> · <n> question(s) · <d Mon> · Open ›" → `openChat(id)`; and **Delete** → `confirm("Delete this chat?")` → `/api/chat/delete {id, client}` → the row is removed, and if it was current, `deck.chat = null` and the thread is redrawn. The empty states are "No tutor chats in <code> yet." / "No tutor chats yet." It must raise no page errors. | menu.spec NAV-092 ×2, chats.spec CHAT-013/014 |
| `error-red` | `p.err` is the fault readout with text `#FF5A48` (light) / `#FF6B57` (dark). | streaming.spec ERR-001 |
| `failed-question-text` | In the `tutorAsk` catch: if `#ask-input` is empty, put `question` back (only for typed questions, not actions) and call `draftTyped(ta)` so the draft syncs. | streaming.spec ERR-001 |
| `search-escape` | In the `#search-input` keydown: on Escape, `e.stopPropagation(); e.preventDefault(); closeSearch();`. | chrome.spec NAV-079 ×2 |
| `side-followup` | In `sideAsk`: `if (s.busy) { if (question) s.queued = question; return; }`, and after the answer finishes (success or failure), `if (s.queued) { const q = s.queued; s.queued = null; sideAsk(q); }`. Show the queued question at once as a `p.msg-q`. | side.spec SIDE-003 |
| `read-closes-side` | In the document click handler that closes the side sheet, only close for clicks inside `#thread` (not `.panel-head`, `.panel-actions` or `.ask-area`). | side.spec SIDE-007 |
| `new-chat-during-answer` | Track `APP.currentChat[course]`, set by `newChat` (null), `openChat`, `liveChatSwitch`, snapshots and the first saved answer of a new chat. When a turn finishes (`tutorAsk` completion for the asker; `liveTurn` `turn_done` → `liveRefresh` for others) for a chat that is not current, remove that turn's question, answer and waiting elements and do not adopt the chat. The answer stays saved in the old chat on the hub (pinned as-is). | chats.spec CHAT-009 LIVE-008 (two devices) |

**If `new-chat-during-answer` can't be made to pass reliably in two days of work, remove its key from `fixes`:** an
undeclared fix must not pass. The other six are small.

### 11.7 The order of work

Each step ends by running its specs, then the full suite (`$env:TUTR_DESIGN='yellow-room'; npx playwright test` from
`tests/e2e`).

1. **Copy and skeleton:** copy the files, vendor the fonts, add the tokens and base, the header and favicon, and
   `design.json`. Run NAV-100 and NAV-103.
2. **The viewer:** stage, reticle, marks, jogs, lip, field map, phone footer and `fitSlide`. Run 01-navigation viewer,
   layout and layout.mobile.
3. **The station:** panel, keys, selectors, thread, answers, tools, scan line, fault readout (`error-red`). Run 02-tutor
   panel, streaming and rendering.
4. **Colour on cue:** cue classes, `cue-seen`, brackets, the beam, the window lamp, the visuals palette. Run rendering
   and 04-voice reading and streaming.
5. **Home and course:** `world.js`, wafers, card, rack, the dots group, the map and record. Run home, course-page and
   library.
6. **Practice, reviews, sessions, the drill.** Run 03-practice and 01 session.
7. **Dialogs:** the menu, Usage, QR, search (`search-escape`) and History (`history`). Run menu and chats.
8. **The remaining fixes:** `failed-question-text`, `side-followup`, `read-closes-side`, `new-chat-during-answer`. Run
   side, streaming, chats and live.
9. **Phone:** every screen at ≤ 760 px. Run the mobile project.
10. **Polish:** dark mode, reduced motion and print; a performance pass; the full suite three times (NAV-096 is the
    known flake).

### 11.8 Risks and mitigations

| Risk | Mitigation |
|---|---|
| Hooks and words drift while restyling | The checklist in §11.9. Grep `tests/e2e/specs` before changing any string; restyle by adding classes, never renaming. |
| Home `#main p` order; `.courses a` count; the dots group's titles | The hero has no `<p>` and no links inside `.courses`; the card's caption is a `div`; die links live outside `.courses`; only the mini dies carry `title` inside the group. |
| Amber filter on SVG parts in Safari (filters on SVG groups may be ignored) | A fallback rule for `@supports not` and Safari: unlit parts get `stroke: var(--amber-line)` and `fill` overrides instead of the filter (classic does the same for its glow). |
| `getBBox` on hidden parts (`.cue-hide`) | Brackets only measure `.cue-on` parts, which are never hidden. |
| Per-die `/api/deck` requests | Only the suggested or open course; parallel; read-only; the wafer is drawn before they return. |
| Reduced-motion test (every computed duration ≤ .01 s) | The global rule plus JS guards; no inline `transition` without the guard. |
| The station's width at 300 px | Container queries (§4.5), checked at 300 px (`t-narrow`). |
| `new-chat-during-answer` | §11.6 fallback. |
| Amber comfort | The palette is inside the guard-rail bounds and tested beside sepia and classic (`comfort-*`). The reading surfaces are the sepia-like paper, never the bay. |

### 11.9 Checklist: hooks, words and layout relations

**Hooks** (BRIEF §5.4), each kept on an element of the same meaning:
- `#main` (also `<main>`), `#thread`;
- `.ans` (+ `.live`), `.msg-q`, `.msg-foot`, `.chat-bar`, `.earlier`, `.waiting`, `p.err`;
- `#counter` (in the lip), `#counter-m` (phone footer), `#transcript`, `#text-btn`, `#stage-main`;
- `.viewer` (+ `.reading`, `.read-wide`), `#next`;
- `#tutor`, `#tutor-where`, `#ask-input`, `#ask-send` (+ `.ghost`), `#ask-photos`;
- `#session-bar`, `#search-results` (+ `.sel`), `#menu-btn`, `#nav-scrim`, `#slides-only-row`, `#voice-row`,
  `#voice-state`, `#print-root`, `.toast`;
- `.katex`, `.katex-display`, `.spoken`;
- `.cue-on`, `.cue-hide`, `.cue-part`, `.cueing`, `.cue-svg`;
- `.side-anchor`, `section.side-sheet`, `.spoiler` (+ `.shown`);
- `.mermaid-box`, `svg.plot`, `.sheet-box`, `.vis-note`;
- `.topics` (`section`s with toggle `button`s), `.topic`, `.courses` (links only), `.practice-list` (+ `.open`);
- `.result`, `.sn-slide` (+ `.here`), `.hist-row`, `.drill-topic`, `.panel-head`, `.panel-actions`, `.notes-line`;
- session segments `.done` / `.current`, `.zoomed`, the dictate `.on`;
- svg cue ids `[id$="<id>"]`, `img[alt="Slide n: …"]`, `link[rel="icon"]`.

**Words.** Every visible label, title, placeholder and message in classic stays character for character, including
"Start session · <code>", "Just the reviews", "Open the tutor", "Previous slide (←)", "Next slide (→)", "Try one",
"Exam drill ›", "Ask", "Check", "Hint", "Nothing due.", "Unknown course.", "Writing a problem for you…" and the dialog
titles. **Added** words only: "Next test" (card caption), "Your courses" (rack head), the scope legend lines, "The table is
empty…", "No image for this slide", "Waiting for the photo…", "Your page goes here: flat, in good light", "No photos
sent yet.", "The mark is lifted from <tag>: cleared for today.", the legend words. None of them contains a fab term.

**Layout relations** (BRIEF §5.7):
- **Desktop:** the side jog keys are visible; `#counter` is in the lip below the image; "Tutr home" is visible; the
  station is the complementary "Tutor" to the right of the slide, with the separator (←/→ ±40 px, 300 px to 75%,
  double-click reset, remembered); the sidebar pushes `main` (no scrim); the slide is fitted at ≤ 1.5×; Z / double-click
  zooms 2×.
- **Phone:** the brand is hidden; the slide is on top with the footer below (Previous slide / Next slide, `#counter-m`,
  `#text-btn`); the side keys are hidden; tap halves and swipes step; `#transcript` is a 70 vh bottom sheet; the sidebar
  overlays with `#nav-scrim`, closes on scrim, link or Escape, and starts closed.
- **Theme:** follows the system; no theme button.
- **Body backgrounds:** `rgb(237, 217, 181)` and `rgb(24, 17, 11)`.

---

## 12. `design.json`

```json
{
  "title": "Yellow Room",
  "tagline": "An amber-lit lab where colour falls only on what you're studying",
  "background": { "light": "rgb(237, 217, 181)", "dark": "rgb(24, 17, 11)" },
  "icon": { "fill": "#c47f12" },
  "fixes": ["history", "error-red", "failed-question-text", "search-escape", "side-followup", "read-closes-side", "new-chat-during-answer"]
}
```

Every key in `fixes` has a concrete change in §11.6. **A declared fix that doesn't really pass fails the suite, and so
does an undeclared fix that does.** So the builder keeps this list in step with what the build actually fixes. If
`new-chat-during-answer` is dropped, remove its key.

---

## 13. The mockups: files, parameters and shots

**Where things are.**
- **Pages:** `.agentTempWork/redesign/matter/mockups/`. Open a page from disk in Chromium; it fetches nothing. Each
  page follows the system theme, and `?theme=dark` or `?theme=light` forces one.
- **Shots:** `.agentTempWork/redesign/matter/shots/`. `<name>-desktop.png` (1440 × 900, light), `-desktop-dark`,
  `-phone` (Pixel 7, light) and `-phone-dark`. Shots named `-light`, `-dark` or `-still` were made at custom widths or
  with reduced motion.

**The code to lift.**
- **`yr.css`:** the whole stylesheet (tokens, materials, every component, phone, container queries, reduced motion).
  Port it into `style.css`, dropping the `.t-light` / `.t-dark` mirror classes (the mockups add them so side-by-side
  panels can force a theme; the app uses the media query).
- **`kit.js`:**
  - the icons and brand;
  - `K.md` (a faithful copy of the app's `renderMd` pipeline);
  - `K.inlineSvg` (prefixed ids, `.cue-part`);
  - `K.cueState`, `K.brackets` and `K.speak` (how the cue and spoken states look);
  - `K.oxide`, `K.textOn`, `K.layout`, `K.waferSVG`, `K.waferMini`;
  - `K.amarks`, `K.fieldmap`, `K.opline`;
  - `K.PLOT` (the plot palettes) and `K.mermaidInit`.
  - Port the wafer and icon parts into `world.js`.
- **`screens.js`:** the viewer and station skeletons (`S.viewer`, `S.station`, `S.voiceRow`, `S.q`, `S.tools`,
  `S.answer`).
- **`lab-content.js`:** the lab's scripted answers, used as content.

| Mockup | Parameters | Screen | Shots |
|---|---|---|---|
| `home.html` | `s=` (default night), `notest`, `nothingdue`, `empty`, `six` | home: the wafer on its chuck, the card, the rack | `home`, `home-notest`, `home-nothingdue`, `home-empty`, `home-six`, `home-still-*` |
| `course.html` | `s=` default, `fifteen`, `nodecks`, `assumed`; `open=<topic>`, `hover=<tag>` | course page: wafer map and course record | `course` (full page), `course-fifteen`, `course-nodecks`, `course-assumed` |
| `viewer.html` | `v=` `slide` (default), `text`, `raw`, `zoom`, `sidebar`, `end`, `endsolved`, `missing`, `unknown`, `hub`; `slide=sort` or `tax` (colour-rich slides); `n=1–3`; `big=1` (40-slide field map) | the viewer with the tutor closed (stage, reticle, marks, jogs, lip, Ask box) | `viewer`, `viewer-text`, `viewer-raw`, `viewer-zoom`, `viewer-sidebar`, `viewer-end`, `viewer-endsolved`, `viewer-missing`, `viewer-unknown`, `viewer-hub`, `viewer-sort`, `viewer-tax`, `viewer-forty`, `viewer-wide-*` (1920 px) |
| `tutor.html` | `v=` `answer` (default), `voice`, `voiceready`, `voiceblocked`, `stream&k=0–4`, `thread`, `empty`, `slash`, `side`, `sidenested`, `sideerr`, `photos`, `live`, `failed`, `grill`, `drill`, `topic`, `reading`; `w=300` (narrow); `scroll=drawing` or px; `slide=sort` | the viewer with the station open: every tutor state | `t-answer`, `t-voice`, `t-voiceready`, `t-voiceblocked`, `t-s0`…`t-s4`, `t-thread`, `t-narrow`, `t-empty`, `t-slash`, `t-side`, `t-sidenested`, `t-sideerr`, `t-photos`, `t-live`, `t-failed`, `t-grill`, `t-drill`, `t-topic`, `t-reading` |
| `cue.html` | | the signature strip: colour on cue, Text clock and Voice clock, five frames each | `sig-cue-strip-light`, `sig-cue-strip-dark` |
| `cue-play.html` | | the signature playing (Voice clock, loops every 17 s); under reduced motion, the finished still | `sig-cue-play-*`, `sig-cue-play-still-*` |
| `practice.html` | `v=` `writing`, `problem`, `hints`, `marking`, `wrong` (default), `right`, `righthint`, `unreadable`, `qr` | practice: thumbnail reticle and the practice panel | `p-writing`, `p-problem`, `p-hints`, `p-marking`, `p-wrong`, `p-right`, `p-righthint`, `p-unreadable`, `p-qr` |
| `review.html` | `v=` `one` (default), `repair`, `done`, `nothing` | reviews: wafer, queue, re-test card, repair | `r-one`, `r-repair`, `r-done`, `r-nothing` |
| `dialogs.html` | `v=` `history` (default), `historyhome`, `historyempty`, `drill`, `usage`, `phone`, `menu`, `search`, `nomatch`, `toast` | History, drill setup, Usage, "Open on your phone", the ⋯ menu, search, a toast | `d-*` |
| `session.html` | `v=` `bar` (default), `note`, `done`, `notes`, `memory` | session bar on the viewer, "One line to remember", "Session done", a notes page, the tutor's memory | `s-bar`, `s-note`, `s-done`, `notes`, `memory` |
| `upload.html` | `v=` `before` (default), `after`, `print` | the phone photo page before and after "Sent ✓"; the chat print | `u-before`, `u-after`, `print` |
| `states.html` | | focus, hover, selection, disabled and error on amber; lamps; dictation; voice row; the type scale; the field map at 4 and 40 | `states` (light: full page) |
| `comfort.html` | | the reading column beside classic and a sepia or night reading mode, at 1:1 | `comfort-desktop`, `comfort-desktop-dark` |
| `step.html` | | three consecutive steps with a fixed measuring guide: the image never moves | `step-light`, `step-dark` |

**Shots to ignore.** `t0-*` and `t1-*` are early iterations. Where they disagree with the later shots, `t-answer-*` is
the target.

---

## 14. Builder notes: what you must know

1. **Start from classic and keep the DOM contract.** Restyle by adding classes and wrapping, and never rename a hook or
   a word (the checklist is §11.9). The riskiest pins:
   - home's `#main p` order (the next-test line first, the review line second);
   - `.courses` holding course links only;
   - the dots group: one titled span per lecture deck with more than one slide, and nothing else titled inside it;
   - `#counter` in the lip below the image.
2. **The image is sacred.** No filter, transform, transition or overlay ever touches `img.slide-img`. The marks, keyline,
   pool and bias light are all outside it. Dark mode uses no brightness reduction.
3. **The amber filter is for drawing parts only,** and only while `.ans.cueing`.
   - Never put it on a container that holds the slide or text.
   - Plots and Mermaid diagrams without cue parts are never filtered.
   - At the end of a description (`.cueing` removed), every part is in true colour with no brackets (DRW-006).
4. **Colour means attention, so ration it.**
   - White light (`--lit`) is the only highlight: focus, selection, current, examined, a correct result, the spoken
     sentence.
   - The amber key (`.key.go`) is for the single primary action per screen.
   - Lamps are only for status.
5. **Data honesty.** Ink dots come only from `/api/reviews` (due today). There is no step, schedule or due date
   anywhere, and a wrong answer's mark appears on the result card only.
6. **Fab words never reach the interface.** Wafer, die, lot, reticle, probe and bin are design vocabulary, not copy. The
   added copy is listed in §11.9.
7. **Reduced motion** is global (`.01s` for every duration), and the JS motion has guards (§6).
8. **Fonts:** both WOFF2 files and the OFL text are already in `fonts/`. Use `font-stretch` for width (the `@font-face`
   rule declares the 62–125% range).
9. **Order of work:** §11.7. Run the suite after each step.
