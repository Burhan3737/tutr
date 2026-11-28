# Lemma: build notes

**Lemma** (`designs/lemma/`) · *Understanding, constructed.* Built from `DESIGN.md`, the mockups in
`.agentTempWork/redesign/mind/mockups/` and the kit (`kit/lemma.css`, `kit/lemma.js`, `kit/screens*.js`).

## How to run it

- The app: start the hub with `--design lemma` (or the launcher's Lemma entry).
- The design lab (faked AI and speech, the showcase library):
  `python .agentTempWork/redesign/lab/lab.py --port 8981 --design lemma`
- The suite, from `tests/e2e`: `TUTR_DESIGN=lemma npx playwright test --workers 3`

## Files

| File | What |
|---|---|
| `index.html` | classic's page with Lemma's favicon (a rounded `#3a88b5` square, a white triangle and chord), the Jost preload, construction icons in the header, `figure.js` and `construct.js` before `app.js`. Every id and class kept. |
| `style.css` | rewritten from `kit/lemma.css` in the order of DESIGN.md §12.2: fonts, tokens (light and dark), base, signs and icons, header, buttons, home, figures, course, viewer, tutor panel, answers, construction states, side sheets, practice, review, session, sidebar, dialogs/menu/search/toast, phone, print, reduced motion. No rounded corners, gradients, glows or soft shadows; `box-shadow` appears only as hard inset rules (the 3 px selection bar, a button's pressed stroke, the rule under a block said whole). |
| `figure.js` | `window.Figure`: the exam figure's geometry ported from the kit (`geometry`, `partition`, `lens`, `orient`, the bend rule) and every renderer as SVG strings: `exam`, `freeLemma`, `mini`, `zigzag`, `seg4`, `vline`, `pentagon`, `divider` (+ `dividerStep`), `arcCross`, gap and scaffold glyphs, icons; plus entry construction (`construct`), the gap seal and the recap helpers. Geometry is cached per deck list. |
| `construct.js` | `window.Construct`: drawings constructed and inked by weight (§7.3), Mermaid and plot construction, the wait construction (§4.13) and the provenance figure (§4.12). Web Animations only, finishable, skipped under reduced motion and when the tab is hidden. |
| `app.js` | classic's app with the changes of DESIGN.md §12.3 (below). |
| `visuals.js` | Lemma's plot inks (ink / construction-blue text, told apart by dash too) and Mermaid on the `base` theme in Jost with the theme's colours. |
| `drafts.js`, `pcm-worklet.js` | unchanged copies. |
| `fonts/` | Jost roman and italic (variable, OFL), vendored by the designer. |

## What was built, screen by screen

- **Tokens and type.** The palette of §6.1 in light and dark (`--ground`, `--sheet`, `--stage`, `--field`, ink 1–3,
  construction blue and its text, vermilion gap and its text, rules, `--sel`), Jost for everything with the KaTeX fonts
  as the sign fallback (∴ ∵ ✓ ▶ ■), tabular figures for every count. Square corners, 1–1.75 px rules, no shadows.
- **Header.** Construction icons (three ruled lines, a circle with a ruled tangent, three points), the brand mark (an ink
  triangle with a construction chord and an apex point), crumbs, "Session · code / End session" during a session.
- **Home: the proposition page.** `h1` *Theorem.* / *Conjecture.* / *Lemma (TAG).* run in with the tested next-test line
  (`#main p` nth 0, unchanged text), "Scope assumed…" as a span; Start session as the ruled, unfilled button; the exam
  figure (§4: cyclic polygon / lens / segment, bend rule, partition above 8 decks, orientation search, ticks, vertex arcs,
  gaps and scaffolds, *left off*, tags with `seen/slides` or *proven*), constructed on entry; the Proof: step 1 *Close
  the gaps.* holding the tested review line (`#main p` nth 1) and the list of due items with gap or scaffold glyphs
  (*outside this theorem* when so), step 2 *Construct the unread sides* with links to each deck's first unseen slide,
  step 3 *Ink each side*, and *Proof complete.* with "Exam drill on <name> ›" and ∎ when every covered side is inked and
  no gap is due; *Further theorems*: the tested course rows with "· k gaps to close", *the theorem above*, and the 60°
  zig-zag (one `span.zz` per lecture deck with more than one slide, the tested titles and label). Empty library: *No
  courses yet.*, a note and a construction point. The **recap** (§8.1): a `localStorage` snapshot per course; on the
  next visit to the same exam, newly seen slides are ruled, newly proven sides ink and closed gaps seal, at most 1.5 s;
  any key, click or scroll finishes it.
- **Course page: the Elements.** Head grid: the tested `h1`, subtitle, next-test line, Start session, review line,
  Continue reading, Exam drill ›; the theorem at 40% with its caption (*Theorem.* name, when: the lecture decks of weeks
  a–b). Plates: ruled 1.25 px ink, "§n" (drawn, not text: the tested header text stays `›Name0/1`), the name, solved/total,
  a caret; deck lines with "Lemma n.m" (drawn), the four-state segment (`role=img`, label and title = the state), "TAG ·
  title", week, slides; gaps cut into the segments of decks with an item due. Practice with the *Exercises* gloss.
  *Appendix* holding the tested notes lines.
- **Notes page.** A 720 px Jost column, ruled tables, KaTeX; "Not found." in `--ink-2`.
- **Viewer.** The bare slide on `--stage` (dark: `brightness(.86)` on a stage one step above the ground); ruled chevron
  arrows; the foot: the miniature of the theorem with the open deck's side and the slide's pivot (or the deck's own
  lemma outside the exam), the divider glyph that steps on every slide change (forward and back are mirror swings), the
  counter, Text with a construction underline when pressed. The ask line: the pivot mark, the box (one line), photo,
  dictate, Ask, Open the tutor, ruled 1.25 px ink beneath. End card: the theorem with this deck's side fully
  constructed (or its lemma), *Lemma n.m, constructed.* / *proven.*, the tested heading, sentence, Try one and deck
  links. Missing image: an empty slide-sized area. Text panel: a sheet with a ruled top under the foot (phone: a 70%
  bottom sheet), its heading in construction blue.
- **Sidebar.** The theorem (272 × 230) at the top with the open deck's tag in construction blue and its caption; the
  course switcher; the course; topics as `details` with "§n" drawn before the tested summary text; decks with four-state
  segments; the open deck's slides beside a vertical ruled line drawn at the rows' measured centres (seen: construction
  circle, current: the compass mark, unseen: a point, due: the line broken with vermilion bars; inked when proven).
  Phone: overlays at 86 vw with the ground-coloured scrim at 0.86.
- **Search, menu, dialogs, toast.** Sheets framed by 1.5 px ink, no backdrop dimming; selected rows with `--sel` and a
  3 px construction bar; the toast in ink with ground-coloured text.
- **History (new, fixes `history`).** `#history-dlg`: "History · code" (or "History"), starred / others, rows with the
  star, the renamable title, "code · deck · N question(s) · updated · Open ›" and Delete (confirm, POST
  `/api/chat/delete`, the current chat cleared).
- **Tutor panel: the second sheet.** The separator is one `--rule-2` line ruled top to bottom as the panel opens, with a
  pivot grip; the head unchanged in order; *Work on* and *Answers* as two-position rulers (radiogroups, ←/→ move); the
  nine actions as quiet links. Questions without bubbles (fold chevron drawn, the tested ▾ kept as text), answers in Jost
  17/1.62 with ruled tables, terms with a dotted construction underline, citations as construction-blue underlined
  buttons, hidden answers as dashed blanks, details with a › caret.
- **Settled answer.** The genre gloss for Before you start / Worked example / grill summary / Big picture / Cheat sheet
  (*Preliminaries.*, *Example.*, *Remark.*, *Figure.*, *Summary of results.*) as a separate element; ∎ right-aligned
  after the last block; the **provenance figure** (∵ *because*; each cited deck a free lemma with its cited slides as
  located points tied by dashed construction lines to the answer's point ∴ *this answer*; web links as lines to the
  point at infinity; caption buttons "TAG sN" with `aria-label` "Source: TAG slide N" and no title), constructed once
  when the live answer settles; then Copy · ▶ Play and the what-next links.
- **Waiting: the wait construction.** `div.lm-wait`, a sibling after `.waiting`: the course's theorem with the asked
  slide located; each status draws its construction (the divider walking a deck's side for "Reading the X slides", a
  sweep and the search's hits from `/api/search` for "Searching the course", a ray to a book, notes or photo, a line to
  the point at infinity for the web) and adds a numbered step. On first text it folds into one summary line above the
  answer ("Constructed from … · searched “…”, k hits · the web"); removed at settle and on errors. Another device's turn
  gets the same construction from its status lines.
- **Drawings: construction to ink, by weight.** Each part is ruled from its start (a pivot at its start) or swept from
  12 o'clock (a pivot and a turning radius), in its own colour at 0.75 px, filled shapes outlined in their fill colour,
  dashed strokes ruled solid, arrowheads hidden; it inks to its authored width when its sentence names it (held at
  max(3 px, w + 1.5)), when its figure is decided without cues, or at settle; Voice constructs a part when its sentence
  reveals it and inks it at once. Instruments live at the drawing's root and are erased. The catch-up rule finishes
  constructions that fall behind a cue. Mermaid and plots construct once drawn. The cue classes are classic's,
  untouched.
- **Voice and dictation.** The spoken sentence underlined in construction blue (no background); a block said whole gets a
  construction rule under it; the dictate button: the capsule, then a swept construction ring around ■ while listening
  (never red, never pulsing), "…" while writing (the tested glyphs stay the button's text).
- **Side sheets.** Over the lower 60% of the panel, ruled 1.5 px ink on top, *On the side · not added to your chat* in
  construction blue, the anchor, ‹ and × as drawn icons.
- **Practice: the Exercise.** The stage shrinks to the thumbnail; the head *Practise* / *Mixed problem* with the
  *Exercise* gloss; "From TAG sN–sM" in construction blue; the working field ruled square; hints as scaffold boxes; the
  result ruled 1.75 px ink: the verdict (✓ when correct), the gap line (gap glyph, "Gap:", the tested mistake chip),
  feedback, the tested saved line, the **honesty line** ("This gap opens on TAG, at slide(s) …, tomorrow, when it falls
  due. Nothing on the figure changes tonight." / "It comes back tomorrow; its gap stays open until then." / "Its
  scaffold opens on TAG tomorrow…"), and, after a clean solve that really solved the deck on disk, *Lemma constructed
  and inked:* with a 60 px figure.
- **Review: Close the gaps.** *Close the gaps.*, the tested count, the practice area; on the right the item's gap on the
  theorem (emphasised) or on its deck's lemma, captioned; a clean answer seals it (bars fade, an ink stroke is ruled
  across); the done card with the figure of what is still due.
- **Session.** The pentagon (sides in step order: done inked, current in construction with the compass, to come dotted)
  before the five tested buttons set as words (done with a small ✓, current underlined in construction blue). Note step
  with the ruled field; Session done closes the pentagon (last side ruled, ∎).
- **Drill.** Four-state segments in the deck options; the range preview (the cyclic figure of the ticked decks,
  recomputed on change, captioned); the chat bar's drill status preceded by a 20 px figure of the range (asked decks
  ruled, full marks unaided inked).
- **Upload page, earlier chat, print.** Restyled; ∎ after each answer in the earlier chat and in print; print omits the
  provenance figure, the wait construction and the rulers.
- **Phone.** Classic's phone layout contract restyled: slide on top, the footer (‹ n/N ›, the miniature and divider,
  Text), the ask line with 44 px targets; the panel below the slide when open; the sidebar overlay; 44 px rows.
- **Reduced motion.** Every CSS transition off and animations at 0.001 s; every Web Animation skipped (figures, drawings,
  the wait, the recap, the divider, the seal): each moment is its final frame.

## Deviations from DESIGN.md, and why

1. **Orphaned turns (fix 7) are narrower than §12.6 says.** This page's own New chat (and opening an earlier chat here)
   orphans every turn in flight, its own included; a chat switch from another device orphans only the other devices'
   turns. Orphaning this page's own turn on a remote switch hid the error the tested CHAT-013 expects ("That chat was
   deleted while it was answering." where it was asked).
2. **Tested glyphs stay as text.** The ask line's ✦, the fold's ▾ and the dictate button's 🎙 / ■ are tested text, so
   they stay in the DOM (visually hidden) behind the drawn pivot mark, chevron and capsule / swept ring. "📷 Add photo"
   keeps its tested accessible name through `aria-label`; it shows a drawn photo icon and "Add photo". The dialogs'
   close buttons keep the × glyph: the tests find the QR code as the dialog's only `svg`.
3. **"Lemma n.m" and "§n" are drawn by CSS** (`attr()` content), not text: the tests pin the topic header text
   (`›Name0/1`), the sidebar summary text (starting with the name) and the deck rows' text (starting with the tag).
4. **Phone viewer.** The slide sits at the top and the footer under it as specified; the ask line stays pinned at the
   bottom of the screen (classic's phone layout: thumb reach, and the slide is fitted to the room around it) rather
   than directly under the footer as in the static mockup.
5. **Home figure timing.** The figure appears once the per-deck `/api/deck` answers are in (local, tens of ms), drawn
   from the exact `seen` lists and constructed then, instead of being drawn from states first and redrawn.
6. **Missing slide image.** Classic's near-transparent image is kept (NAV-093 pins opacity < 0.01), sized as a 16:9
   slide area: an empty area, no icon, no words.
7. **The divider's step** is a scissor swing (both legs swap about the pivot, the leading leg in front; mirrored for
   back), which ends in the rest pose as specified.
8. **Notes "Not found."** is `--ink-2` (§5.4) rather than a vermilion `p.err` (§5.23 lists it too; the two sections
   disagree and the test only reads the text).
9. **A drawing still shown as an image** (a finished answer before a tap or ▶ Play inlines it) sits on white in dark mode,
   dimmed like a slide: an image can't take the theme's ink, and the model's drawings assume a white ground.
10. **The sidebar shows and hides at once** on desktop (no 160 ms width transition): it is shown with classic's
    `hidden` attribute, which the tests rely on.

## Fixes declared (`design.json`)

All seven page-side keys, each verified by its known-defect test passing ("expected to fail, but passed" before it was
declared):

| Key | How |
|---|---|
| `history` | `showHistory()`: the ⋯ menu's History opens `#history-dlg`, "History · code" (or "History" on home), the course's chats from `/api/chats` (starred, then others), rows with star, rename in place, "code · deck · N question(s) · updated · Open ›" and Delete (confirm, POST `/api/chat/delete`; the current chat is cleared). |
| `error-red` | `.err` in `--gap-text` (light rgb(168, 53, 33), dark rgb(255, 138, 112)) with a vermilion gap glyph, everywhere (thread, side sheets, live turns, pages). |
| `search-escape` | the search box's Escape stops propagation, so the page's Escape order never also closes the menu, zoom or Text. |
| `failed-question-text` | a typed question that fails (ask, grill, drill and topic-practice replies) goes back in the box when it's empty, through the input event (so the draft carries it to every device). |
| `read-closes-side` | the side sheet closes only for a tap inside `#thread`; Read, New chat and the actions keep it. |
| `side-followup` | a follow-up typed while the side answer streams is queued: its question shows at once and it is asked when the answer ends (its waiting line under its own question). |
| `new-chat-during-answer` | an `ORPHANS` set: New chat (or opening an earlier chat) on this page orphans every turn in flight; a chat switch from another device orphans the other devices' turns. Orphans are saved by the hub into their own chat but never drawn again; their late channel events are ignored (an orphan keeps a no-op handler so its `turn_done` can't refresh the old chat). Repeated 4× with no failure. |

`review-note` and `drill-blank` are hub defects and are not declared.

## Known issues

- **NAV-096** is the known one-in-ten request race on classic too ("Unknown course." vs "Unknown deck.").
- **Load-sensitive timeouts.** With three builders' suites on one machine, a few multi-device tests (two browser
  contexts and a hub, e.g. ERR-003) can hit the 45 s test timeout with every step passing; they pass when re-run alone.
- **The lab's scripted status lines** ("Reading the slide", "Working out the equilibrium") don't name a deck, a search,
  a book or the web, so in the lab the wait construction shows the located slide and numbered steps only. Every
  construction (the divider walk, the search sweep and hits, the rays, the web line, the fold into one line) was
  checked in a scratch harness with real hub status strings ("Reading the SD-1 slides", "Searching the course for
  “elasticity”", …). The hub names decks by folder ("SD-1"), so a status is matched to a deck by its letters and
  digits.
- **Drawings shown as images** (a finished answer before a tap or ▶ Play inlines its SVG) render their text in the
  browser's default face, as in classic; inlined drawings (and every drawing while it streams) are in Jost.
- **The recap** only plays for the same exam (name and date) on a later visit to home; the first visit, a new exam or
  reduced motion show the figure as it is.

## Final suite result

`TUTR_DESIGN=lemma npx playwright test --workers 3` (from `tests/e2e`), with all seven fixes declared:

**590 passed, 0 failed** (25.7 min; desktop and phone projects).

On the way there:
- Baseline on the untouched copy (`"fixes": []`): 585 passed; the failures were NAV-100 and NAV-103 (expected: the
  design's colours) plus three I caused early and then reverted (dialog close icons as SVG: the QR tests find the
  dialog's only `svg`; one voice test timed out under load).
- Slices: navigation 146/146 (the 4 "failures" were `history` and `search-escape` passing); tutor 175/181 (the
  `side-followup`, `read-closes-side`, `error-red` and `failed-question-text` tests passing, CHAT-013 fixed by narrowing
  the orphan rule, one load timeout); practice and voice 258/258.
