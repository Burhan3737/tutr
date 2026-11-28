# Lemma: the design plan

**Lemma** (slug `lemma`, folder `designs/lemma/`) · *Understanding, constructed.*

This file, the mockup HTML and the rendered shots are everything a builder needs. The mockups' CSS
(`.agentTempWork/redesign/mind/mockups/kit/lemma.css`) and figure code (`kit/lemma.js`, `kit/screens.js`, `kit/screens2.js`)
are working references: lift them.

---

## 0. Files

### In this folder
| File | What |
|---|---|
| `DESIGN.md` | this plan |
| `design.json` | identity, grounds, icon, declared fixes (§13) |
| `fonts/Jost-Variable.woff2`, `fonts/Jost-Italic-Variable.woff2`, `fonts/Jost-OFL.txt` | Jost* (indestructible type*, SIL OFL 1.1), variable wght 100–900, subset to Latin (28 KB + 34 KB) |

The builder adds the app files listed in §12.1. Nothing else goes in this folder.

### Mockups: `.agentTempWork/redesign/mind/mockups/`
Static HTML, rendered with the vendored fonts, real KaTeX, the app's own `plotFigure` and the lab's showcase slides.

| Mockup | Shows | Shots (`.agentTempWork/redesign/mind/shots/`, each `-desktop`, `-desktop-dark`, `-phone`, `-phone-dark`) |
|---|---|---|
| `home.html` | Home: the proposition page, Quiz 2 tomorrow (lab data). `?case=one\|two\|seven\|fifteen\|forty\|conjecture\|undated\|none\|complete` switches the scenario (not all rendered). | `home-*` |
| `figures.html` | The exam figure in every case on one sheet: 1, 2, 3, 7 and 15 decks, a 40-slide deck, conjecture, undated, no test, proof complete | `figures-*` |
| `viewer.html` | The viewer on ELA-1 slide 2 (in the exam's scope), tutor closed. Params: `?sidebar=1`, `?text=1`, `?end=1`, `?missing=1`, `?deck=&n=` | `viewer-*`, `viewer-sidebar-*` (the end card and Text panel params exist but were not rendered: build those from §5) |
| `tutor.html` | The viewer on S&D-1 slide 2 with the tutor open on the lab's complete answer: maths, the drawing inked, table, plot, hidden answer, ∎, the provenance figure, Copy, ▶ Play, what-next links. `?scroll=drawing\|end`, `?w300=1`, `?width=600` | `tutor-*` (scrolled to the drawing), `tutor-end-*` (scrolled to ∎ and the provenance figure); `tutor-phone*` is the phone viewer with the tutor |
| `course.html` | The course page: the theorem heading it, plates by §, Lemma lines with four-state segments, Practice, Appendix | `course-*` |
| `practice.html` | Practice marked wrong: the stage shrunk to a thumbnail; Exercise; Hint 1 as a scaffold; the gap line; the honest "opens tomorrow" line; Try another | `practice-*` |

The shots in `shots/iter/` are working renders, not targets.

---

## 1. Essence and the world

Tutr becomes a geometry of what this student has proven. Every deck is a figure under construction and every slide one
step of it. The next exam is the **theorem**: one irregular figure computed from this student's data, its sides the decks
it covers, each side's length that deck's share of the exam. It is different for every exam, and it changes as the
student works:

- what you have **seen** is ruled in **construction blue**;
- what you have **proven** (a problem solved with no hint) is **inked**;
- a mistake that is due today is a **vermilion gap** at its slide;
- where you left off, **two arcs cross**.

The tutor is the second geometer:
- **While it prepares**, its tool use is drawn as construction on the student's own course: a divider steps along the
  deck it reads; arcs sweep the course and mark the hits of a search; a ray runs to the book it consults; a line leaves
  for the point at infinity when it searches the web.
- **When the answer settles**, that construction folds into a small **provenance figure**: the answer's citations,
  located as points on their decks, tied to the answer by construction lines and marked **∵**.
- **Its drawings** are constructed in the answer: every part is ruled or swept in its own colour, then inked by weight
  when its sentence names it.

The look is a bright, flat plane with fine geometric line work, set in Jost, a geometric sans in Futura's lineage. There
is no paper, no grid, no blueprint, no shadow, no glow. Nothing on the plane is decoration: every line is a datum or an
instrument.

---

## 2. The laws of the world

1. **Construct the student, not Euclid.**
   - Every figure is computed from this student's data. It is never a regular polygon or a logo; the session pentagon
     (§4.9) is the only fixed shape.
   - Figures are labelled in the student's own words: deck tags, due concepts. Points are never lettered A, B, C.
2. **Seen is construction, proven is ink.**
   - Construction blue means "seen" or "an instrument at work". Ink means "proven" or "final".
   - Vermilion means a gap or an error, and nothing else.
3. **Only what reloads.** Every mark on a figure can be rebuilt from the API at any reload:
   - a gap or scaffold exists only for an item due today;
   - a wrong answer tonight changes the practice result's text, never a figure.
4. **The theorem changes the plan, not a reward.**
   - When every side is inked and no gap is due, the proof's last step becomes "Proof complete" with a link to the Exam
     drill, and a ∎ is drawn.
   - Nothing fills, glows or celebrates.
5. **One figure everywhere.** The exam figure on home is the one that heads the course page, tops the sidebar, and sits
   in miniature beside the slide counter. A deck outside the exam is its own lemma, a single segment.
6. **Instruments exist only while they act.** A pivot point, a turning radius, the divider's legs. They are drawn
   during construction and then removed. Nothing idles, pulses or loops.
7. **Nothing moves beside the slide.** Once the student is reading or listening, the stage is still. The only motion
   there is the divider's 160 ms step when the student steps a slide.

---

## 3. Spatial model and navigation

**A flat plane.** Pages are columns of text with a figure set into them:
- figure on the right on desktop, at most 40% of the column;
- figure after the tested lines on phones, at most 72% of the width.

There are no cards, boxes, bordered containers or tiles. Separation is by space and by 1–1.25 px ruled lines.

| Route | Staging |
|---|---|
| `#` home | **The proposition page** (§5.1): theorem statement, Start session, the figure, the Proof (a computed plan), Further theorems. |
| `#c=` course | **The Elements** (§5.3): the theorem heads the page, then one plate per topic (§1, §2, …) and the Practice and Appendix. |
| `#c=&d=&s=` viewer | **The construction** (§5.5): the bare slide on the plane; under it the figure's miniature, the divider and the counter. The tutor is the second sheet on the right (§5.10). |
| `#review=` | **Close the gaps** (§5.17). |
| `#c=&notes=` | A text column (§5.4). |
| `#chat=` | A read-only paper (§5.12). |
| `#upload=` | A phone page (§5.16). |
| `#step=note` | The session's last step (§5.19). |

### Transitions: "construct, never fade"
- **Page entry** (route change to home, a course, review, notes):
  - text appears in place by a crossfade, opacity 0→1 over 120 ms, linear;
  - figures construct themselves over 360 ms (§7.2): sides ruled from their start vertices, ticks then labels fading in
    over 120 ms;
  - pages never slide or scale.
- **Home recap** (the raise, §8.1): at most once per arrival, only what changed since the last snapshot.
- **Slide step:** the image swaps instantly with no transition. The divider glyph steps once (§7.4, 160 ms). The
  miniature's slide point moves without animation.
- **Opening the tutor:** the panel's width animates from 0 to its saved width over 180 ms, cubic-bezier(.3,0,.1,1),
  while the separator's line is ruled top to bottom over the same 180 ms. Closing the tutor is instant.
- **Sidebar:** pushes `main` with a 160 ms width transition on desktop; on phones it slides in over the page over 160 ms
  with `#nav-scrim` (flat ink at 30% opacity is not allowed, so the scrim is the ground colour at 0.86 opacity).
- **Dialogs and menu:** appear in place (opacity 120 ms). No scale, no backdrop dimming (§6.7).
- **Practice opening:** the stage swaps to the thumbnail instantly; the panel content crossfades over 120 ms.
- **Reduced motion:** every one of these is instant (§7.8).

---

## 4. The figures: exact geometry (code from this)

Reference implementation: `kit/lemma.js` (`LM.geometry`, `LM.lens`, `LM.orient`, `LM.figure`, `LM.freeLemma`,
`LM.zigzag`, `LM.seg4`, `LM.vline`, `LM.pentagon`, `LM.divider`, `LM.arcCross`) and `kit/screens.js`
(`LM.whereGlyph`, `LM.provenance`). Port them to `designs/lemma/figure.js` as plain functions that return SVG strings.

### 4.1 Input: which decks the exam covers
- `course = /api/course` (or the entry in `/api/home`), `next = course.next`.
- **Covered decks:** the course's *lecture* decks (all `course.topics[].decks`, never `course.practice`) whose `week` lies
  in `[next.weeks[0], next.weeks[1]]`, sorted by `(week, order, tag)`. This is the same rule the hub uses for "covers".
- Each covered deck needs `slides`, `state` and `seen`:
  - `state` (new | started | read | solved) comes with the deck in `/api/home` and `/api/course`.
  - `seen` (the exact slide numbers) comes from `/api/deck?course=&tag=`, one request per covered deck, fetched in
    parallel and cached for the page's life (classic's `fetchDeck` cache). Until those arrive, draw each side from its
    `state` alone: `read` is fully ruled, `started` is ruled for its first slide, `solved` is inked. Redraw when `seen`
    arrives, with no animation.
- **Due items:** `/api/reviews?course=`, one request; only today's items, at most five.
- **Resume point:** `course.resume` (`{deck, slide}`).
- **No next test** (`next == null`): the figure is the resume deck's own lemma (one segment, §4.4). With no resume
  either, there is no figure.

### 4.2 Sides
- Start with one *side* per covered deck. Each side holds a list of **segments**: `{deck, s0, s1, a, b}`, slides `s0+1 … s1`
  of the deck, occupying the side's fraction `[a, b]`.
- **More than 8 decks:** partition the decks, in order, into **8** consecutive groups so that the largest group's slide
  total is as small as possible. Use the linear-partition DP in `LM.partition`. Each group is one side; its decks are
  consecutive segments along it, each in proportion to its slides.
- **Bend rule:** while a side's slide total is more than half the exam's total and there are fewer than 8 sides, split
  that side at its middle slide into two sides.
  - A deck cut by the split becomes two segments flagged `bend`.
  - The deck's tag is drawn only on the first.
  - Repeat at most 3 times.

### 4.3 The cyclic figure (3 or more sides)
- Every side gets a **central angle in proportion to its slides:** `θᵢ = 2π · slidesᵢ / total`.
- The vertices lie on the exam's circle (radius 1, centre at the origin): `V₀ = (1, 0)`, `Vᵢ₊₁ = Vᵢ rotated by θᵢ`.
- Lecture order runs clockwise on screen (screen y points down).
- The circle itself is **never drawn** (guard rail: no circumscribed circle).
- **Orientation:**
  - Rotate the figure by the angle t (1° steps, 0–359°) that maximises
    `score = 10 · min(minDeviation, 0.35 rad) − angularDistance(firstVertexDirection, −125°)`, where:
    - `minDeviation` is the smallest angle between any side and the horizontal;
    - `firstVertexDirection` is measured from the vertex centroid.
  - The effect: no side lies within ~12° of horizontal (no side carrying slide ticks ever reads as a horizontal row of
    marks), and the first deck starts at the upper left.
- **Scale:**
  - Sample every side at 25 points and take the bounding box.
  - Scale uniformly to fit the box minus `pad` on every side (labels live in the pad), centred.
  - Sizes and pads: home 480 × 470, pad 58; course 420 × 380, pad 58; sidebar 272 × 230, pad 44; miniature 52 × 52,
    pad 4, no labels or ticks.

### 4.4 One side and two sides
- **One deck:** a straight segment of length 1 at −32° (rising to the right), with its ticks and states. This is the
  lemma alone.
- **Two decks: the lens.**
  - The two decks are two circular arcs on one chord, bulging to opposite sides.
  - Each arc's *length* is in proportion to its slides; the longer arc is a half circle.
  - Chord `c = 2·L_max / π`. For each arc, solve `φ / (2 sin(φ/2)) = L / c` for its central angle φ by bisection on
    (0, π]. Its radius is `r = c / (2 sin(φ/2))`; its centre sits on the perpendicular bisector, `h = r cos(φ/2)` away
    from the chord, on the side opposite its bulge.
  - Arc 0 runs P→Q bulging up; arc 1 runs Q→P bulging down.
  - Tilt the whole lens −28° so the chord never lies flat.
  - Slide ticks are spaced by arc length.
  - Outward (for ticks and labels) points away from the chord's midpoint.

### 4.5 Marks on a side (screen coordinates)
For each segment, slide k (from `s0+1` to `s1`) occupies the side fraction from `a + (k−1−s0)·w` to `a + (k−s0)·w`,
where `w = (b−a)/(s1−s0)`. "Outward" is the side's normal pointing away from the vertex centroid (from the chord
midpoint for the lens).

| Mark | Drawn | Rule (data in §9) |
|---|---|---|
| **Stated** (a slide not seen) | dotted line, `stroke: --ink-3`, width 2.1, `stroke-dasharray: .1 6.4`, round caps (round dots) | slide k not in `seen` and the deck not solved |
| **Constructed** (seen) | solid, `stroke: --con`, width 2.25, round caps | k in `seen` |
| **Proven** (the deck solved) | solid, `stroke: --ink`, width 3.5 (`--w-proof`), the whole segment | `state === "solved"` |
| Equal runs | merge consecutive slides of the same style into one path | |
| **Ticks** (slide boundaries) | at each interior boundary: an outward tick 6 px long, `--con` 1.25 px (`--ink` 1 px on a proven side); when the deck has more than 10 slides, every fifth boundary is a major tick 9 px long | always (not in the miniature) |
| **Joint** (two decks sharing a side) | at the boundary between them: an ink tick 1 px from 6 px inside to 8 px outside | grouped sides |
| **Vertices** | ink dot r = 2.4 (1.4 in the miniature) | every side's start (and the segment's end) |
| **Vertex arcs** | at each vertex, a 0.9 px `--con` arc of the undrawn circle, ±min(0.14 rad, 15 px / r). These are construction marks where the compass located the vertex: fragments, never a circle. | polygons only, not the miniature |
| **Gap** | the slide's line is cut over its middle (half-width min(0.42 of the slide, 6 px)); a perpendicular vermilion bar 9 px long, 2.25 px wide, at each edge. Label: the due concept, `--gap-text` 13 px 500, placed 22 px outward from the gap's centre, truncated to 20 characters plus "…" at a word boundary. | a due item whose `deck` is this deck, at the first slide of its `slides` range, with `mistake !== "Needed hints"` |
| **Scaffold** | instead of the gap: a plank parallel to the slide's interval, 7 px outward, spanning 12–88% of the interval, plus two props down to the side, `--con` 1 px. Label "hints · \<concept\>", `--con-text` italic 12.5 px. | a due item with `mistake === "Needed hints"` |
| **Left off** | two short arcs crossing (`LM.arcCross`, r = 10, `--con` 1.3 px) at the end of the resume slide, the boundary `a + (slide − s0)·w` (the reading frontier). Label "left off" (italic 12.5 px, `--con-text`), 20 px inward. | `resume.deck` is this deck |
| **Tag** | the deck tag in Jost 500 14 px ink, 14 px outward from the segment's midpoint (moved along the side away from a gap within 24% of it). Text anchor: start if the normal's x > 0.3, end if < −0.3, else middle. Optional sub-label after it in `--ink-2` 12.5 px tabular: `seen.length/slides`, or "proven" when solved. With more than 8 decks the tag is 12 px and has no sub-label. | always (not the miniature) |
| **Current deck** | in the sidebar and course figures, the tag in `--con-text` 600. In the miniature, the side in `--con` (or ink if proven) at 2.6 px, other sides `--ink-3` 1.15 px, and a pivot point (open circle r = 2.6) at slide n's centre. | the open deck |

### 4.6 Free lemmas (a deck outside the exam)
- A single segment at −60°, length 72–80 px, with the same per-slide states, ticks, gaps and vertices, and its tag at
  its upper end.
- Used:
  - in the miniature, for an out-of-scope deck: a 30 px segment, the pivot at slide n;
  - in the wait construction and the provenance figure, for any deck not in the theorem.

### 4.7 The zig-zag (home course rows, the tested state marks)
- One joined segment per **lecture deck with more than one slide**, in lecture order, alternating up and down at 60°.
  Each segment is a `span.zz` 9 × 16 px holding an inline SVG line.
- States:
  - `new`: the two endpoint points only (r 1.35);
  - `started`: dashed `--con` (2 / 2.2) at 1.75 px;
  - `read`: solid `--con`;
  - `solved`: ink 2.25 px.
- A deck with a due item shows a vermilion break: the segment cut in its middle, with two short vermilion bars.
- **Contract (NAV-043):** each `span.zz` carries `title="<tag>: <state>"` (state = new, started, read or solved),
  inside `span.dots` with `title` and `aria-label` both `"<solved> of <total> decks solved"`. No other element inside
  `.dots` has a `title`. Practice decks and one-slide decks get no segment.

### 4.8 The four-state segment (course rows, sidebar, drill dialog)
- A horizontal 30 × 10 SVG (22 × 8 in the sidebar).
- States:
  - `new`: two endpoint dots;
  - `started`: dashed `--con` 1.5 px;
  - `read`: solid `--con` 1.6 px;
  - `solved`: ink 2.6 px.
- A due item on the deck cuts a 6 px vermilion break in the middle.
- It carries no per-slide points: it is one mark per deck, so the horizontal row rule doesn't apply.
- On the course page it replaces classic's dot and keeps the dot's job: `role="img"` with `aria-label` = the state
  label, and `title` = the state label (classic's `span.dot` had `title: stateLabel`).

### 4.9 The session pentagon
- A regular pentagon, 32 px, `aria-hidden`; sides in step order, clockwise from the top vertex.
- Sides:
  - done: ink 2.4 px;
  - current: `--con` 1.6 px, with `LM.arcCross` (r = 5) at its start vertex;
  - to come: dotted `--dot` 1 px.
- Vertices: ink r 1.3.
- "Session done" inks all five sides and draws a 6.4 × 7.4 ink tombstone (∎) at the centre.
- The pentagon is fixed by design (five steps), so it is the one regular figure.

### 4.10 The divider glyph
- A 22 × 24 SVG beside `#counter`: two 1.5 px ink legs from a pivot (open circle r 2.2 at (11, 3.4)) to feet at (4, 22)
  and (18, 22), with ink points at the feet.
- **Step:** on each slide change it takes one step of 160 ms, easing (.3,0,.1,1) (§7.4).
  - The trailing leg rotates about the pivot past the other; the glyph ends in its rest pose.
  - Forward steps rotate clockwise, backward steps anticlockwise.
  - Instant under reduced motion.

### 4.11 The vertical slide line (sidebar, the open deck)
- A 26 px wide SVG beside the slide list, one row per slide (31 px).
- The ruled line: `--ink-3` 1 px, or ink 2.6 px when the deck is proven.
- Per slide row:
  - seen: an open construction circle r 3.6 (`--con` 1.3, ground fill);
  - current: `LM.arcCross` r 6;
  - not seen: an ink-2 dot r 1.6;
  - a due item: the line breaks around the row, with vermilion bars 6 px above and below.

### 4.12 The provenance figure (the answer's foot, after it settles)
- **Input:** the saved answer text only:
  - citations `[TAG sN]` and ranges `[TAG sN–sM]` (take N), for tags of this course;
  - external `http(s)` links, as web lines labelled by domain.
- **Absent** when there are neither.
- **Layout:** a 320 × 100 SVG.
  - Each cited deck is a free lemma: a 60° segment of 78 px, its state drawn fully (proven, or read), its tag at its
    lower-left end. Lemmas are spaced 70 px apart, left to right.
  - Each cited slide is a located point: an open circle r 4.6 in sheet colour with a 1.4 px ink ring, a 1.4 px ink
    centre dot, and the label "s\<N\>".
  - A dashed construction line (`--con` 0.75, dash 3 3) ties each point to the answer's point (ink dot r 3.2 at
    (W − 40, 30)), labelled "∴" and "this answer".
  - Each web link is a `--con` 1 px line from the answer's point to the right edge, with an open arrowhead (the point at
    infinity).
- **Left column:** the sign **∵** (24 px, `--con-text`, KaTeX_AMS) with the word "because" under it (italic 12.5 px).
- **Caption:** one button per citation, "TAG sN", with `aria-label="Source: TAG slide N"` and **no `title`**, so it never
  duplicates the inline citation's tested `title="Open TAG slide N"`. It opens the slide.
- **Position:** after the answer's last block and its ∎, before Copy / ▶ Play.
- **Motion:** drawn once, constructed over 400 ms, when the live answer settles. Static on every later redraw or reload.
- **Print:** omitted (§5.24).

### 4.13 The wait construction (while the answer is prepared)
A **sibling** `div.lm-wait`, inserted directly after the `.waiting` line (never inside it: tests read `.waiting`'s text
exactly). It holds:

1. **The course figure**, 380 × 150 max, at the panel's width:
   - the theorem (§4.3, labels on, ticks off), with the asked slide located by `LM.arcCross`;
   - plus free lemmas (§4.6) in a column to its right, for the asked deck if it is outside the theorem, and for any
     deck that gets a search hit.
2. **The construction steps:** an `ol` of numbered steps, one per status line. The numerals are `--con-text` 500
   tabular; the step text is the status without its "…"; the newest step is ink, earlier ones `--ink-2`.

**Each status line draws one construction** (parse the hub's status text; anything unmatched only adds a step):

| Status (STR-002) | Construction on the figure |
|---|---|
| `Reading the <TAG> slides` | the divider glyph (enlarged ×1.4) walks along that deck's side or lemma, one hop per slide: a small `--con` arc from one boundary to the next, 120 ms per hop, at most 2 s, then rests on the last |
| `Searching the course for “<q>”` | one sweep: a dashed `--con` arc of radius 0.85 × the figure, swept 360 ms around the figure's centre. Then each hit is marked with `LM.arcCross` (r 6) at its slide (from **`/api/search?q=<q>`**, one GET, hits filtered to this course). Hits in decks outside the theorem add their free lemmas. Label: "\<k\> hits" |
| `Looking in <book>` | a ray from the centre to an open point 40 px outside the figure (upper right), labelled with the book name (italic 12.5 px, truncated to 28 characters) |
| `Searching the web: <query>` / `Reading <domain>` | a `--con` line from the centre to the panel's right edge, ending in an open arrowhead, labelled "web: \<query or domain\>" |
| `Reading your class notes` | a ray to a point labelled "your notes" |
| `Looking at your photo` | a ray to a point labelled "your photo" |
| `Thinking it through`, `Writing it up`, others | a step only |

**On first text** (classic sets the waiting text to "Writing…"): the `.lm-wait` block folds over 240 ms into a single
line `.lm-sum` above the streaming answer, e.g. "Constructed from S&D-1 · searched “equilibrium”, 3 hits · Mankiw, ch.
4 · the web".

**At settle:** `.lm-sum` is removed; the provenance figure (§4.12) is drawn at the answer's foot.

**Nothing beside the slide moves during the wait;** the miniature by the counter is static.

**Another device's turn** (`liveTurn`): the same construction from its status lines.

**Side questions:** their waiting line shows no wait construction.

---

## 5. Every screen and state

Desktop means more than 760 px; phone means 760 px or less. Unless stated, every tested word, id, class, role and name
stays exactly as in classic. Lemma adds genre words *beside* them, never inside a tested node.

### 5.1 Home: the proposition page (mockup `home.html`)
**DOM order** (which is the phone order too):
1. `div.stmt`, containing:
   - `h1.genre-label` "Theorem." ("Conjecture." when `next.assumed`; "Lemma (<resume deck>)." when there is no next test);
   - the **tested** `p.next-line` (`#main p` nth(0), its text exactly classic's);
   - when assumed, a `span.assumed` "Scope assumed: the decks of weeks a–b." **after** the p (never a `<p>`).
2. `div.prop-action`: `button.btn.big` "Start session · \<code\>".
3. `figure.prop-figure`: the theorem (§4).
4. `section.proof`: `h2.proof-label` "Proof." then `ol.steps`, computed:
   1. **"Close the gaps."** with the **tested** review line `p.under` (`#main p` nth(1): "N quick reviews · ~M min
      first · Just the reviews", or "Nothing due." / "Nothing due. Pick up at X →"). Then `ul.gaps`: one line per
      due item (gap or scaffold glyph, concept in 500, "· slides · mistake" in `--ink-2`, and "· outside this theorem"
      when its deck isn't covered). With nothing due the step reads "No gaps to close." and its numeral is ink.
   2. **"Construct the unread sides** from where you left off:" then links to each covered deck in state new or
      started ("ELA-1 from slide 3" goes to its first unseen slide). Omitted when there are none.
   3. **"Ink each side** with one clean problem:" then the covered decks that aren't solved. Omitted when there are
      none.
   4. When there are no gaps and every side is inked: **"Proof complete."** "Next: Exam drill on \<name\> ›" (a link
      named differently from the course page's tested button), then a ∎ line.
5. `div.courses` "Further theorems": every course as the **tested** `a.course-row`:
   - "\<code\> \<title\>" (b) then `span.sub` "\<name\> \<when\>" (or "N topics");
   - "· k gaps to close" from `reviews.count`;
   - "the theorem above" on the suggested course;
   - its zig-zag (§4.7) at the end.

**Layout.**
- Desktop: a grid, max-width 1200, padding 60 / 40; `grid-template-columns: minmax(0,1fr) 40%`, column gap 56; areas
  `stmt fig / act fig / proof fig / courses courses`.
- Statement 40 px Jost 400 (b 600), the label italic 600 26 px.
- Phone: one column, padding 26 / 20; the figure 72% wide and centred, after the button; statement 27 px.

**Empty library:** `stmt` has no tested lines (classic draws none). Lemma shows `h1.genre-label` "No courses yet." and,
in `--ink-2`, "Add a course folder with a course.json to the library." Below: a single construction point (an open
circle r 4 with two crossing arcs) and no figure.

**No test:** the tested line reads "No upcoming tests found in your deadlines."; the figure is the resume deck's lemma.

**Recap:** §8.1.

### 5.2 Home, other states
- **Nothing due:** step 1 shows the tested "Nothing due. Pick up at X →".
- **Course with no decks suggested:** step 1 "Nothing due." only. No figure, no steps 2–3.
- **Six courses:** Further theorems lists them all; the zig-zags stay at most 16 px tall.

### 5.3 Course page (mockup `course.html`)
- **Head:** a grid, the left column holding:
  - the **tested** `h1` code;
  - subtitle;
  - next-test line "\<name\> · \<when\> · covers …" plus " (scope assumed)";
  - `button.btn.block` "Start session";
  - the tested review line;
  - the tested link "Continue reading: TAG · slide n ›";
  - the tested `button` "Exam drill ›".

  The right column (40%) holds the theorem with a caption: "*Theorem.* Quiz 2, tomorrow: the lecture decks of weeks 2–3"
  ("*Conjecture.*" when assumed).
- **`.topics`:** one `section.topic` per topic, its direct child the tested toggle `button` (`aria-expanded`). Its
  content:
  - "§n" in `--con-text` (no number for "Not sorted yet");
  - the name in 600 21 px;
  - `solved/total` in tabular figures.

  Ruled 1.25 px ink above each plate. Expanded: the topic named in the route, else the resume deck's topic.
- **`div.decks`:** a tested `a.deck-row` per deck: "Lemma n.m" (italic, `--ink-2`), the four-state segment (§4.8), "TAG ·
  title", chip "Wn", and "N slides" (or "Solve one to finish" when read). Then `p.read-more` "Textbook: …".
- **`section.practice-list`:** tested `h2` "Practice" plus the gloss `span` "Exercises" and the subtitle; rows with
  "N pages".
- **Appendix:** the tested `.notes-line`s (class notes Wn links, Mock tests & cheat sheets, Labs, other kinds, Voice
  tutor: What your tutor remembers).
- **Course with no decks:** title, subtitle, Start session and "Nothing due." only. No figure, no topics (tested).
- **Unknown course:** `p.err` "Unknown course." (§5.23).
- **Phone:** one column; the figure after the actions at 72%.

### 5.4 Notes page
- An `article.prose` column, max-width 720, Jost 17 / 1.62.
- Tables: ruled 1.25 px ink under the header, 1 px `--rule` between rows.
- Maths through KaTeX. `.txt` files as `pre` with wrapping, Jost.
- Not found: "Not found." in `--ink-2`.

### 5.5 Viewer (mockups `viewer.html`, `tutor.html`)
- **Stage:** the plane `--stage` (#E6EBED light / #13242C dark).
- **The slide:** `img.slide-img` fitted (classic's `fitSlide`; never above 1.5×), shown bare, with no frame, rule, shadow or
  radius. **Nothing within 24 px of any slide corner.**
- **Side arrows** `#prev`, `#next` ("Previous slide (←)" / "Next slide (→)"): ruled chevrons (16 × 30, 1.5 px), 48 × 72
  hit areas at the stage's left and right edges, vertically centred.
- **Foot (`.stage-foot`)**, centred, gap 22:
  - `span.where-glyph`: the miniature (52 px, §4.3–4.6) plus the divider (§4.10). Its `title` is "ELA-1 on the theorem
    (Quiz 2): slide 2 of 4" (or "…, a lemma outside Quiz 2: …"), on the wrapper span.
  - `#counter` "n / N": Jost 500 15.5 px, tabular. It is below the image, as tested.
  - `#text-btn` "Text": `aria-pressed`; pressed shows a 2 px `--con` underline.
- **Ask line** (the closed tutor): a 660 px max row, ruled 1.25 px ink beneath, holding:
  - the pivot mark (`--con` open circle with centre);
  - `textarea#ask-input` with the tested placeholder (one line, no wrap);
  - the photo button;
  - the dictate button (`.dictate`);
  - `button#ask-send` "Ask" (`.ghost` when empty: `--ink-3`, weight 500);
  - the "Open the tutor" button (icon: a ruled bar with a chevron).
- **Zoom (`Z`, double-click):** classic's `.zoomed` at 2×, scrollable. The foot stays.
- **Text panel `#transcript`:**
  - Desktop: a sheet under the foot, max 46 vh, `--sheet`, ruled 1.25 px ink on top, content max-width 720.
  - Heading `h3` "Slide n · title" in `--con-text` 600 15 px.
  - Raw deck: the tested note "Text layer only; equations and diagrams may be missing." in `--ink-2`, then a `pre`.
  - Phone: a bottom sheet at 70 vh with the same ruled top.
- **End card** (in `#stage-main`):
  - Left: the theorem at 300 px, the deck's side fully constructed and its tag in `--con-text`. An out-of-scope deck
    shows its own lemma.
  - Right: the italic gloss "Lemma 2.1, constructed.", then the tested `h2` "End of TAG", the sentence ("Solve one
    problem from it to finish the deck." / "You've solved a problem from this deck."), the tested `button` "Try one"
    (`.btn`), and the links "‹ Previous deck: TAG" / "Next deck: TAG ›".
  - Counter "N / N"; the Text button hidden.
- **Missing image:** an empty area the slide's size, with no icon, no border and no label text.
- **Deck without slides:** the end card at "0 / 0".
- **1920 px:** the slide grows to its 1.5× limit; the foot and ask line stay centred.
- **Phone:**
  - The slide on top, full width.
  - The footer row (tested): `.mob-arrows` holding "Previous slide" (44 × 44 chevron), `#counter-m`, and "Next
    slide"; then the miniature and divider; then `#text-btn`.
  - The ask line below with 44 px targets.
  - Side arrows hidden. Tap halves and swipes step the slide, as in classic.

### 5.6 Sidebar `aside#sidenav` "Topics" (mockup `viewer.html?sidebar=1`)
- Width 304, `--ground`, 1 px `--rule` on its right. It pushes `main` (desktop).
- Top: the theorem (272 × 230) with the current deck emphasised, captioned "*Theorem.* Quiz 2 · tomorrow".
- Then:
  - the course switcher `nav` "Courses" (codes; the current one 600 with a 2 px `--con` underline);
  - the course link (code / title);
  - each topic as `details.sn-topic` ("§n", name, "s/t");
  - decks as `a.sn-deck` (four-state segment, tag 600, title in `--ink-2` with ellipsis, chip).
- The open deck's `ol.sn-slides`: the vertical line (§4.11) and `a.sn-slide` rows ("n" tabular plus the title; `.here`
  in ink 500).
- Then the Practice group.
- **Phone:** overlays at 86 vw with `#nav-scrim`; starts closed; closes on scrim, link or Escape (tested).

### 5.7 Search `#search` (Ctrl/Cmd+K)
- A sheet 640 wide, 72 px from the top, `--sheet`, framed by a 1.5 px ink border, with no backdrop dimming.
- Input: placeholder "Search all slides" (tested), Jost 18 px, ruled 1.25 px ink beneath.
- `#search-results`: rows of "code · topic · TAG sN" (`--ink-2` 13.5 px tabular) over the snippet (15.5 px), separated
  by 1 px `--rule`. `.sel` gets a 3 px `--con` bar on its left and `--sel` behind it.
- Empty: "Nothing matches "q"." in `--ink-2`.
- **Fix `search-escape`** (§12.6).

### 5.8 The ⋯ menu `#menu`
- A sheet min 290 wide, 1.5 px ink frame, rows 42 px; items in the tested order:
  - **History**;
  - **Model** with its `select`, ruled underline;
  - **Stick to slides** checkbox, `accent-color: --con`, with the course code;
  - **Show words while dictating**;
  - **Open on your phone**, when present;
  - **Usage** with its summary in `--ink-2` tabular.

### 5.9 Dialogs: Usage, QR, History, Drill
All are `dialog.dlg`: `--sheet`, 1.5 px ink border, square corners, no shadow, `::backdrop` transparent. Header:
`h2` 600 21 px and the × button "Close".

- **Usage:** classic's content in Jost tabular, the totals as ruled rows; "Earlier runs" collapsible with a › caret in
  `--con-text`.
- **QR:** the code in ink on `--field`, 1 px `--rule` around it; the tested texts.
- **History (new; fixes `history`):** see §12.6. Visual:
  - Title "History · \<code\>" ("History" on home).
  - Groups "Starred" and "Others" (italic `--ink-2`).
  - Rows `.hist-row`: the star button (`--con`, ☆/★, `aria-label` "Star this chat" / "Unstar this chat",
    `aria-pressed`); the title as a button that renames in place (classic's `renamable`); the meta button
    "\<code\> · \<deck\> · N question(s) · \<date\> · Open ›" (`--ink-2` tabular, ink on hover); and a `link.quiet`
    "Delete" on the right.
  - Empty: "No tutor chats in \<code\> yet." / "No tutor chats yet."
- **Drill setup:** classic's structure and every tested word ("Exam drill", the explanation, "Decks in range", "From the
  start up to…", the assessment link, "All", "None", `.drill-topic` groups, "Format from", "Focus", "Start the drill",
  "Pick at least one deck."). Lemma adds:
  - each deck checkbox row gets its four-state segment (`label.drill-opt`: checkbox, segment, "TAG · Wn · title");
  - a **range preview**, floated right at 220 × 200: the cyclic figure (§4.3) of the *ticked* decks, labelled, recomputed
    on every change (no animation), captioned "The drill's figure: n decks, m slides".

### 5.10 Tutor panel (mockup `tutor.html`)
- **`.resizer`** (separator "Resize the tutor panel…", tested behaviour): a single 1 px `--rule-2` line with a **pivot
  grip** at mid-height (an open circle r 5.6 in sheet colour with a `--ink-2` 1.2 px ring and an r 1.4 centre).
- **`aside#tutor`** "Tutor": `--sheet`, default width 432 (classic's remembered width rules).
- **`.panel-head`:**
  - `h2` "Tutor";
  - `#tutor-where` in `--con-text` tabular;
  - the read tools (− / % / + / Fit width), shown only in the reading view;
  - "Read", "New chat", "Print" as `link.quiet`;
  - ⋯ ("More", holding "Copy chat as Markdown");
  - × "Close the tutor".
- **`.panel-actions`:**
  - The scope switch as a **two-position ruler** (`div.ruler`, `role=radiogroup`, `aria-label` "Work on"):
    - a 1 px `--ink-2` baseline with a 5 px tick under each option;
    - the options are `button[role=radio]` with `aria-checked`;
    - the chosen one in ink 600 with a 5 px `--con` triangle pointer under its tick;
    - the label "Work on" before it in 13 px `--ink-2`.
  - Then the nine tested action links (14.5 px, no underline until hover).
- **Thread `#thread`:**
  - `.chat-bar` sticky: the star, the renamable title, and the drill or practice status (tested text).
  - **`.msg-q`:** the fold toggle (a ruled chevron SVG, `title` "Hide the answer" / "Show the answer",
    `aria-expanded`), then the question (Jost 500 16 px ink) and `.where` " · s2" in `--con-text`. A dictated question
    keeps its tested 🎙 prefix. Photos as 56 px thumbnails, square, 1 px `--rule`.
  - Each turn is separated by 22 px; no bubbles.
- **Answer `.ans` / `.msg-a`:**
  - Jost 17 / 1.62, letter-spacing .004em; KaTeX at 1.06 em.
  - h2 21 px 600, h3 18 px 600.
  - Tables: header ruled 1.25 px ink, rows 1 px `--rule`, tabular figures.
  - `button.term`: a 1.5 px dotted `--con` underline.
  - `button.cite`: `--con-text` 500 0.86 em, a 1.25 px `--con` underline.
  - `.spoiler`: a dashed 1.5 px `--ink-2` underline with transparent text (a blank to fill in); `.shown` reveals it.
  - `details`: ruled top and bottom, a › caret.
  - Genre glosses (additions, as a run-in italic 600 `--ink-2` label at the answer's start): Before you start
    "*Preliminaries.*"; Worked example "*Example.*"; the grill summary "*Remark.*"; Big picture "*Figure.*"; Cheat
    sheet "*Summary of results.*".
- **Settled answer:**
  - The last block, then a right-aligned **∎** (`span.qed`: 0.52 × 0.62 em ink).
  - Then the provenance figure (§4.12).
  - Then the `.tools`: "Copy" (`copy-one`), "▶ Play" (`play`, `title` "Read this answer aloud").
  - Then the `.msg-foot` what-next links on the newest answer only (classic's rules): "Try one on this ›" / "Try one on
    this deck ›" / "Your turn: finish from here ›" / "End the grill: summary ›" / drill buttons / "Done › next topic",
    plus "Go deeper" as `link.quiet`.
- **Ask area:**
  - The **Answers ruler** (Text | Voice, `aria-label` "Answers", the tested titles).
  - The compose row: `textarea#ask-input` ruled 1.25 px ink beneath, one line until typed then growing to 160 px; the
    photo button; `.dictate`; `#ask-send`.
  - The voice row (§5.14).
  - The slash menu `ul#slash-menu`: a sheet with a 1.5 px ink frame above the box; each row "/cmd" (600) plus the hint
    in `--ink-2`; `.on` row with `--sel` and a 3 px `--con` bar.
- **Photos tray `#ask-photos`:** 56 px thumbnails with × ("Remove this photo"); "Adding…" in italic `--con-text`.
- **Phone:** the panel below the slide, full width (classic's phone layout). The ask area pinned to the bottom of the
  thread; 44 px targets.

### 5.11 Tutor states
- **Empty chat:** the tested `p.empty` line in `--ink-2`, then `div.earlier` with "Earlier chats in this course:" and the
  buttons as links (a ★ prefix when starred).
- **Waiting:** `.waiting` (italic 500 15 px `--con-text`, exact tested text), then `.lm-wait` (§4.13).
- **Streaming:** `.ans.live`. The paragraph being written shows as classic (no reveal effect); drawings construct
  (§7.3). The thread follows the newest text (classic's rule).
- **Error:** `p.err` in `--gap-text` with a gap glyph before it (fix `error-red`). A failed question's text goes back
  in the box (fix `failed-question-text`).
- **Another device's turn:** the same as your own, with the waiting text "Answering a question from another device…".
- **Grill placeholder:** classic's text in the box.
- **Drill:**
  - The chat bar's tested `span.drill-status` text ("Drill · ELA-1 → TAX-1 · 2 done · …"), tabular `--ink-2`, preceded
    by a 20 px figure of the drill's range with asked decks ruled and solo full-mark decks inked.
  - `.msg-foot.drill-foot` buttons: "Hint", "Show the answer", "Skip", "End the drill ›".
- **Practice by topic:** the bar's tested status text plus "Done › next topic" / "Done › finish the deck".

### 5.12 Earlier chat page (`#chat=`)
An article column: the tested `h1` title (600), then "Copy chat" and "Save as PDF", then questions and answers styled as
in the panel; ∎ after each answer; no provenance (pre-deck chats have no slides).

### 5.13 Side sheets `section.side-sheet`
- Over the lower 60% of the panel: `--sheet`, ruled 1.5 px ink on top.
- Head:
  - "‹" (the tested `aria-label` "Back to the previous side question") when nested;
  - the label "On the side · not added to your chat" (italic `--con-text` 13.5 px);
  - `.side-anchor` (500);
  - × ("Close the side question").
- Thread: classic's states (waiting "Thinking…", status, streamed text; errors `p.err` vermilion).
- Compose: placeholder "Ask a follow-up" / "What do you want to know about this?", with "Ask".
- Nested sheets stack, each with "‹".
- "Ask about this" (the selection button): `--sheet`, a 1.5 px ink frame, 36 px tall.

### 5.14 Voice and dictation
- **`#voice-row`** (shown only while reading): `#voice-state` ("Getting the voice ready…", "Speaking…", or the blocked
  message) in italic `--con-text`; "■ Stop" as `link.quiet`; the Voice and Speed `select`s, ruled underline.
- **The spoken sentence `.snt.spoken`:** `text-decoration: underline 1px var(--con); text-underline-offset: 4px;
  text-decoration-skip-ink: none`. No background (guard rail).
- **A block said whole** (`.spoken:not(.snt)`: a table, formula, figure): a 1 px `--con` border-bottom under the block.
- **Drawings:** construction on the voice's clock (§7.3).
- **▶ Play / ■ Stop:** classic's labels.
- **Dictation (`.dictate`):**

  | State | Look |
  |---|---|
  | idle | the capsule microphone icon |
  | listening (`.on`) | the button is ringed by a `--con` 1.2 px circle (r 10.5), swept once over 360 ms, then static; the icon becomes a filled 6 × 7 ink square (■). Never red and never pulsing (classic's red pulse is removed). |
  | writing | "…", disabled (`--ink-3`) |
  | error, nothing heard, or permission denied | the tested toast text; the box restored |

  Placeholders and titles are exactly classic's.

### 5.15 Practice (mockup `practice.html`)
- **Stage:** the thumbnail (220 px, bare), "TAG sN" in `--ink-2`, and "‹ Back to slide" (tested).
- **Panel:**
  - `.panel-head` with `h2` "Practise" (or "Mixed problem"), the gloss "*Exercise*" (italic `--ink-2`), and × "Back to
    the slide".
  - `.practice`, in order:
    - "From TAG sN–sM" in `--con-text` tabular;
    - "You asked for: …" for /try;
    - the problem (17 / 1.6);
    - `textarea.answer` "Your working" (`--field`, 1.25 px `--ink-2` border, square, min 150 px);
    - the photo row ("Add photo" with the photo icon, "Send from phone", the count);
    - hints;
    - the check row ("Hint" as `link.quiet` on the left, "Check" as `.btn` on the right);
    - the result.
- **Hints are scaffolding:** `div.hint-box` with a construction-blue scaffold glyph (a plank with two short bars) on
  its left, "Hint 1" / "Hint 2" / "Worked solution" in `--con-text` 600 14.5 px, then the text.
- **Writing a problem:** the tested waiting text in italic `--con-text`, with no figure.
- **Marking:** "Marking your work…" / "Writing your feedback…", same style.
- **Result `.result`** (ruled 1.75 px ink on top):
  - `p.verdict` (500 17.5 px), prefixed "✓ " when correct;
  - when there is a mistake: `p.gapline` with the gap glyph, "Gap:" in `--ink-2`, and the tested `span.chip.mistake`
    (`--gap-text` 600) holding exactly the mistake type;
  - feedback (`.msg-a`);
  - the tested saved line;
  - **the honesty line** (`p.honest`, `--ink-2`, gap glyph): "This gap opens on \<deck\>, at slides a–b, tomorrow, when
    it falls due. Nothing on the figure changes tonight." For a review item not solved cleanly: "It comes back tomorrow;
    its gap stays open until then.";
  - "See the full solution" (`details`);
  - the next button (`.btn`): "Try another", "Next review", "Finish", "Next: one mixed problem" or "Next: one line to
    remember".
- **Correct with no hint:** the verdict with ✓, then the line "*Lemma constructed and inked:* \<deck\> is proven." with
  a 60 px figure (the theorem with that side inked, or the deck's lemma inked). This is true and persistent: the deck is
  solved on disk.
- **Correct after a hint:** the tested "Solved with a hint · saved to review · back tomorrow", then "Its scaffold opens
  on \<deck\> tomorrow, when it falls due."
- **Unreadable:** the verdict (or the tested fallback), the tested hint text, and "Check again" (`.btn`).
- **Send from phone:** the QR dialog (§5.9).
- **Phone:** the panel full width under the slide thumbnail row.

### 5.16 Phone photo page (`#upload=`)
- No header crumbs beyond "Send a photo"; no session bar.
- The problem's slide reference in `--con-text`; the problem text.
- The tested big button (`.btn.big`, full width) "Take a photo of your working", becoming "Add another photo".
- Status lines in `--ink-2`: "Sending…" in italic `--con-text`, then the tested "Sent ✓ (N photos)…".
- Expired: `p.err`.

### 5.17 Review page (`#review=`): "Close the gaps"
- **Desktop:** a grid of 1fr and 330 px.
- **Left:**
  - the gloss "*Close the gaps.*" (italic 600 20 px);
  - the tested `p.count` "i of N" (`--con-text` tabular);
  - the practice area (as §5.15, waiting text "Writing a fresh variation…").
- **Right:** the item's gap on its figure:
  - the theorem at 330 px with only this item's gap emphasised (other gaps drawn normally), or the deck's free lemma at
    200 px if outside the scope;
  - the caption "\<concept\> · \<slides\> · \<mistake\>".
- **After a clean answer:** the gap seals: the two vermilion bars fade over 220 ms while an ink stroke is ruled across
  the break over 240 ms. Session-only; on reload the item is no longer due, so no gap remains, which is consistent.
- **Not clean:** the tested "It'll come back tomorrow." The gap stays.
- **Done card:**
  - the tested `h1` "Reviews done" / "Nothing due" and its sentence;
  - the figure without the sealed gaps;
  - the tested "Continue: new slides" (`.btn`) or "Back to TAG · slide n" (`.btn`).
- **Phone:** one column; the figure above the problem at 72%.

### 5.18 Session bar `#session-bar`
- 46 px tall, `--ground`, ruled below.
- The pentagon (§4.9) at the left, `aria-hidden`.
- Then the five tested buttons as **words** (no rail, track or line joining them):
  - `aria-label` "Session step i: label"; classes `.done` / `.current`; `aria-current="step"` on the current one;
  - done: ink, with a small ✓ in `--con-text`;
  - current: ink 600 with a 2 px `--con` underline;
  - to come: `--ink-2`.
- Crumbs become "Session · \<code\>" plus "End session" (tested).
- Phone: scrolls horizontally if needed; 44 px tall targets.

### 5.19 Note step (`#step=note`) and Session done
- The tested `h1` "One line to remember", the subtitle, and the input "The clue I missed was…" (ruled 1.25 px ink
  beneath, no box). Then "Finish" (`.btn`) and "Skip" (`link.quiet`).
- **Session done:**
  - the tested `h1` "Session done" and its sentence;
  - the pentagon drawn at 96 px closing: the last side is ruled and inked over 360 ms, then the ∎ appears;
  - the tested "Home" link as a `.btn`.

### 5.20 Toasts `.toast`
- Bottom centre, 30 px up; ink background with ground-colour text, 15 px, padding 11 / 18, square corners.
- In 120 ms (opacity); classic's timing otherwise.

### 5.21 Reading view (`.viewer.reading`, `.read-wide`)
- The thread becomes a column on `--ground`, max-width 760 (classic's zoom variable applies), with the read tools in the
  head.
- `.read-wide` drops the max-width with 40 px side padding.
- The ∎ and provenance as in the panel.

### 5.22 Live turn from another device
§5.11. The wait construction draws from its status lines; another device's answer is never read aloud (classic).

### 5.23 Errors
- **`p.err`** everywhere: `--gap-text` (vermilion), Jost 500, with the gap glyph before it ("Unknown course.",
  "Unknown deck.", "The hub isn't responding. Start it again with start.bat, then retry.", "Not found." on notes).
  - Light #A83521 = rgb(168, 53, 33); dark #FF8A70 = rgb(255, 138, 112).
  - Both pass `r > g + 60` and `r > b + 60`.
- **Page-level errors** sit in the column 60 px from the top. The header and sidebar still work (tested).

### 5.24 Print (`#print-root`)
- Ink on white, Jost; KaTeX as is.
- Drawings in their own colours, inked (no construction state, no instruments).
- ∎ kept; no provenance figure, wait construction or ruler.
- Sheets (```` ```sheet ````) unchanged from classic (Caveat).

### 5.25 Empty, loading
- **Home loading:** nothing until `/api/home` returns. The figure fills in as each `/api/deck` arrives (§4.1), without
  animation.
- **Course loading:** the same.
- **Mermaid:** "Drawing the diagram…" (tested) in italic `--con-text`.
- **Drawings that fail:** the tested `.vis-note` texts in `--ink-2`.

---

## 6. The visual system

### 6.1 Colour tokens
All values were checked against the guard rails (Lemma's window: h 200–255, vermilion h 25–40 for gaps only, no
gradients, glow or translucent washes). Contrast is against the ground, then against the sheet.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--ground` (body) | `#EEF1F2` = rgb(238, 241, 242) | `#0F1B21` = rgb(15, 27, 33) | page plane; `design.json` |
| `--sheet` | `#FAFBFB` | `#14232A` | tutor panel, dialogs, menus, sheets |
| `--stage` | `#E6EBED` | `#13242C` | the plane under the slide |
| `--field` | `#FFFFFF` | `#102028` | the working textarea |
| `--ink` | `#0F1A24` (15.5:1 / 17.0:1) | `#E6EDF0` (14.8:1 / 13.6:1) | text, proven lines |
| `--ink-2` | `#4A5866` (6.4:1 / 7.0:1) | `#98AAB4` (7.3:1 / 6.7:1) | secondary text |
| `--ink-3` | `#5F6C78` (5.0:1) | `#8798A2` (5.9:1) | stated dots, placeholders, ghost Ask |
| `--con` | `#3A88B5` (3.5:1 graphic) | `#67B5DC` (7.7:1) | construction lines, instruments, focus |
| `--con-text` | `#2A6E96` (4.9:1 / 5.4:1) | `#7DC3E6` (9.0:1 / 8.3:1) | construction text, numerals, where-labels |
| `--con-soft` | `#A9CCE0` | `#2F5A70` | decorative only |
| `--gap` | `#C7402A` (4.4:1 graphic) | `#FF7B60` (6.9:1) | gap bars and breaks |
| `--gap-text` | `#A83521` (5.8:1 / 6.3:1) | `#FF8A70` (7.6:1 / 7.0:1) | gap labels, `p.err`, the mistake chip |
| `--rule` | `#D2D9DD` | `#22363F` | 1 px separators (decorative) |
| `--rule-2` | `#B9C3C9` | `#31474F` | the separator line |
| `--dot` | `#8C98A3` | `#5D7381` | to-come pentagon sides |
| `--sel` | `#DCE8F0` | `#1C3B4A` | selected rows (with a 3 px `--con` bar; the bar carries the meaning) |

- **Drawings, plots, slides and KaTeX keep their own colours** (exempt).
- **Plot inks** (§12.4): series 1 `--ink` solid, 2 `--con-text` dashed 7 4, 3 `--ink` dashed 2 3, 4 `--con-text` solid,
  5 `--ink-2` solid, 6 `--ink-2` dashed.
- **Mermaid:** the theme `base` with `primaryColor = --sheet`, `primaryBorderColor = lineColor = primaryTextColor =
  --ink`, `fontFamily: "Jost"` (values resolved per theme at load).

### 6.2 Typography
- **Jost** (OFL; files in `fonts/`) for everything.
  - `@font-face` for roman and italic, `font-weight: 100 900`, `font-display: swap`.
  - Stack: `"Jost", "KaTeX_AMS", "KaTeX_Main", system-ui, sans-serif`. The KaTeX fonts (shipped by classic) supply the
    signs Jost lacks: ∴ ∵ → ✓ ▶ ■.
- **KaTeX math italic** only for mathematical labels (points, variables), never for words. Maths in answers through
  KaTeX at 1.06 em.
- **Reading comfort** (`tutor-*` shots):
  - Jost reads cleanly at 17 / 1.62 with KaTeX beside it.
  - Its x-height is small (0.46), so no running text goes below 16 px, and no text a student must read goes below 13 px.
  - No companion reading face is needed. If the builder's long-thread check at 300 px finds Jost tiring, raise the panel
    body to 17.5 px before reaching for another family (never Archivo, never a serif).

| Role | Size / line height / weight |
|---|---|
| Theorem statement (home) | 40 / 1.2 / 400, bold part 600; phone 27 |
| Genre label (Theorem., Proof., Conjecture.) | italic 26 / 1.2 / 600 (home), 20–22 elsewhere |
| Course code `h1` | 44 / 1.1 / 600 (phone 36) |
| Topic name | 21 / 1.25 / 600 |
| Answer text | 17 / 1.62 / 400; panel at 300 px: 16.5 |
| Answer h2 / h3 | 21 / 18, 600 |
| UI text, links, rows | 15.5–16.5 / 1.5 / 400–500 |
| Captions, meta | 13.5–14.5, `--ink-2` |
| Figure labels | tags 14 / 500; gap labels 13 / 500; marks 12.5 italic |
| Counter, numerals | tabular (`font-variant-numeric: tabular-nums`) |

Scale: minor third (13.9 · 16.7 · 20 · 24 · 28.8 · 34.6 · 41.5), rounded as listed.

### 6.3 Grid and spacing
- **Base unit:** 4 px.
- **Columns:** home 1200 max (text column and a 40% figure, gap 56); course 980; notes 720; reading view 760; dialogs
  600.
- **Vertical rhythm:** sections 40–56 apart; plates ruled 1.25 px ink; rows 1 px `--rule`.
- **Corners:** none rounded anywhere (`border-radius: 0`), except KaTeX and the slide images, which are untouched.

### 6.4 Construction glyphs (inline SVG, `currentColor` or tokens)

| Glyph | Drawing | Where |
|---|---|---|
| Point | ink dot r 1.4–2.4 (never a filled disc over 12 px) | vertices, feet |
| Construction circle | open circle r 3.6, `--con` 1.3 px, ground fill | seen slides (sidebar), cited points (with an ink ring) |
| Arc-cross | two arcs r 5–10 crossing (`LM.arcCross`) | left off, the current slide, the pentagon's current step, search hits |
| Tick | a perpendicular 4.5–9 px line | slide boundaries |
| Gap | two vermilion bars on a broken line (`LM.gapGlyph` 18 × 10 for text) | due mistakes |
| Scaffold | a plank and props in construction blue (`LM.scafGlyph`) | due "Needed hints", hints |
| Divider | two legs from a pivot | beside `#counter`; the wait's reading walk |
| Pivot grip | an open circle with a centre dot | the separator, the ask-line mark |
| ∎ | an ink rectangle 0.52 × 0.62 em | the end of answers, Proof complete, Session done |
| ∵ ∴ | KaTeX_AMS glyphs, `--con-text`, always with their word ("because", "this answer") | the provenance figure |

**Icons:** 1.5 px uniform outlines, round caps and joins, 20 px. These are the guard rail's construction icons (code in
`LM.icon`):
- the menu (three ruled lines, the last shorter);
- search (a circle with a ruled tangent);
- More (three points);
- the photo (a rectangle with a lens);
- the microphone (a capsule);
- Open the tutor (a ruled bar with a chevron);
- close (two ruled lines);
- chevrons;
- the brand mark (an ink triangle with a construction-blue chord and an apex point).

### 6.5 Slide framing and the glare plan
- **Frame:** none. The slide sits bare on `--stage`; nothing within 24 px of its corners; no rule, shadow, tick or
  number.
- **Light:** the white slide (L* ≈ 100) on `--stage` #E6EBED (L* ≈ 93): a visible edge with no frame.
- **Dark:** `#stage-main img.slide-img { filter: brightness(.86); }` (brief §5.11 allows 0.8 or above; classic uses
  0.88), on `--stage` #13242C, one step above the ground.
  - The slide's white becomes ≈ #DBDBDB (relative luminance 0.71) against the stage (0.017): a ratio ≈ 11:1, against
    classic's ≈ 13:1 on #141414.
  - The thumbnail on the practice stage gets the same filter.
  - No vignette, glow or mat.
- **Print:** slides are not printed (classic).

### 6.6 Favicon
`data:image/svg+xml` containing `<rect width="32" height="32" rx="7" fill="#3a88b5"/>`, a white 2.2 px triangle path
(M8 24 16 8 24 24Z, round joins) and a 1.2 px white chord from (11, 18) to (21, 18). The tab title stays **Tutr**.

### 6.7 No translucent washes
- `dialog::backdrop` is transparent; the dialog's 1.5 px ink frame separates it.
- `#nav-scrim` (phone sidebar) is the flat ground colour at 0.86 opacity. It is the one translucent layer, needed so the
  page behind reads as inactive. If the Inspectors read it as a wash, use the solid ground: the sidebar is 86 vw, so the
  covered strip is tiny.

---

## 7. The motion system: construction

### 7.1 Vocabulary
| Verb | Duration | Easing | What |
|---|---|---|---|
| **rule** | 240–320 ms (240 + 80 × length/1000 px, capped) | `cubic-bezier(.3,0,.1,1)` | a stroke extends from its start point (`stroke-dashoffset` from its length to 0), with a pivot point (open circle r 3.4, `--con`) sitting at its start while it runs |
| **sweep** | 360 ms | same | a circle or arc draws around its centre: a pivot at the centre and a 0.75 px `--con` radius line from the centre past the arc's leading point (+9 px) rotate with it |
| **ink** | 220 ms | ease-out | a change of weight: `stroke-width` from construction (0.75 px) to its ink weight. Fills fade from 0 to their authored opacity in the same 220 ms; dashes and arrowheads appear. |
| **erase** | 400 ms | ease-in | instruments (pivots, radius lines) fade out; they exist only while acting |
| **set** | 160 ms | linear | text labels fade in |
| **step** | 160 ms | `cubic-bezier(.3,0,.1,1)` | the divider's trailing leg rotates past the other about the pivot |
| **crossfade** | 120 ms | linear | page text entry |

- Nothing repeats, loops or idles.
- Every animation uses the Web Animations API, so it can be finished instantly (`anim.finish()`).
- Animations pause when the tab is hidden (`document.hidden`: finish them).

### 7.2 Figures on entry
- Sides rule in lecture order, each from its start vertex, staggered 40 ms. The whole figure finishes in 360 ms or less
  (shorten each side's duration if needed).
- Then ticks, gaps and marks set (160 ms) and labels set.
- Vertex arcs appear with their vertex and stay.
- Only on route entry, and not on redraws within a page (sidebar redraws are static).

### 7.3 Drawings in answers: construction to ink, by weight
**Weights:** a part's *ink weight* is its authored `stroke-width` (1.75 px where none is given). Construction is 0.75 px.
A part named by the latest sentence (`.cue-on`) is held at `max(3px, ink weight + 1.5px)`. **Colours never change.** Each
part is in its own authored stroke and fill from its first stroke.

**Per element on arrival** (`svgStream`'s `got(n)`; Mermaid and plots once their block is complete):

| Element | Construction |
|---|---|
| `line`, `polyline`, `path` | rule from its start (path direction) |
| `rect`, `polygon` | rule its outline from its first vertex |
| `circle`, `ellipse` | sweep, starting at 12 o'clock (rotate −90° about the centre) |
| filled shapes | the outline is ruled or swept in the fill colour (stroke set to the fill if it has none); the fill is the ink |
| dashed strokes | ruled **solid** in construction; the dashes are the ink |
| arrowheads | `marker` hidden during construction (CSS `marker: none` on `.lm-con`); they appear when inked |
| `text` | set (160 ms fade), with no construction state |
| `g` | its children in document order, staggered 60 ms |

**The clocks:**
- **Text mode** (streaming; the drawing arrives before its sentences, so tests pin that parts show at once):
  - parts are constructed on arrival and stay at construction weight;
  - when a sentence's cue arrives (`applyCues` adds `.cue-on`), the named parts **ink** and are held heavier;
  - when the next cue arrives, the previous named parts drop to their ink weight (220 ms);
  - a figure the next two sentences don't name (classic's "decided without cues") inks entirely at that moment;
  - at settle, everything not yet inked inks.
- **Voice mode** (paced; cues are known first):
  - named parts are `.cue-hide` (absent: opacity 0, classic's hook) until their sentence is spoken;
  - when the cue reveals one, it is **constructed by its instrument** (rule or sweep), then inks straight away and is
    held heavier while `.cue-on`;
  - unnamed parts are constructed and inked when the reading reaches the drawing.
- **▶ Play and a tap on a paragraph** (`showCues`, `playView`): only the weight emphasis changes (no construction:
  the drawing is final).

**The catch-up rule:**
- No part is ever more than ~300 ms behind its cue.
- If a cue arrives while earlier constructions are running, and either the oldest started more than 300 ms ago or more
  than two are running, `finish()` them.
- At settle (`view.showAll`, or `answerEl` replacing the live answer through `keepDrawings`), finish every animation,
  ink every part, erase the instruments.

**End:**
- No `.cue-on` and no `.cue-hide` remain (tested), and every part shows at its ink weight.
- **Auxiliary construction** (instruments) is erased; **no part is ever erased** (DRW-006).
- The answer's ∎ is drawn (§5.10).

**Robustness:**
- Elements without geometry (`defs`, `marker`, `clipPath`, `title`) are skipped.
- `getTotalLength()` failures fall back to a 160 ms "set".
- Elements over 4000 px long rule in 320 ms.
- Mermaid foreignObject labels are set.

### 7.4 The viewer
- Slide changes are instant.
- The divider steps once (§4.10); the miniature's pivot point jumps.
- `#text-btn`'s underline: 120 ms.

### 7.5 The wait construction
§4.13 timings:
- a divider hop: 120 ms;
- a search sweep: 360 ms, then hit marks set at 40 ms stagger;
- a ray or web line: ruled over 240 ms.

At most one construction runs at a time; a new status finishes the previous one instantly. The fold: 240 ms height and
opacity.

### 7.6 The provenance figure
On settle: the segments rule (240 ms), then the cited points set, then the construction lines rule to ∴ (240 ms). 400 ms
in all. Static afterwards.

### 7.7 Proof states
- A gap sealing on the review page: the bars fade (220 ms) while an ink stroke rules across the break (240 ms).
- Proof complete: the last side inks (220 ms), then ∎ sets (160 ms). No fill.
- Session done: the pentagon's last side rules and inks (360 ms), then ∎.

### 7.8 Reduced motion
`@media (prefers-reduced-motion: reduce)`:
- every CSS transition and animation lasts 0.01 s;
- the Web Animations engine skips straight to the final state (construction is skipped: parts appear at ink weight; the
  emphasis is still a weight change, instant);
- no instruments, no recap, no divider step, no wait animations. The wait construction still draws its marks,
  statically, as each status arrives;
- the reduced-motion still of every moment is simply its final frame.

---

## 8. Signature moments

1. **The recap: the theorem since you last came.**
   - **Snapshot:** on leaving home, store the snapshot in `localStorage["lemma.snap.<courseId>"] = { exam: name, decks:
     { tag: { seen: [...], solved } }, gaps: [ids], t }` (UI state only).
   - **On arrival** (same exam), diff the snapshot:
     - newly seen slides rule in construction blue, side by side in lecture order (120 ms per slide);
     - newly proven sides ink (220 ms);
     - gaps no longer due seal (240 ms).
   - Total at most 1.5 s (compress if needed). Any key, click or scroll finishes it instantly.
   - The first visit, or a different exam, has no recap: the figure is simply there.
2. **The tutor constructs while it speaks.**
   - **0.0 s:** "Here is the picture" is spoken; the axes rule, P and Q set.
   - **"The demand curve slopes down"** (underlined): the demand line rules from (62, 30) with its pivot, in its own red,
     then inks to 4.5 px. "while supply slopes up": supply rules in blue and inks.
   - **"They cross at the equilibrium":** E is swept, its radius line turning about (181, 107), then inks (the orange
     fill appears).
   - **"where the price line meets both":** the dashed price line rules solid, then inks into its dashes.
   - **The reading ends:** everything at ink weight, the instruments erased, ∎.
3. **The wait, drawn on your course.**
   - "Reading the S&D-1 slides": the divider walks S&D-1's lemma.
   - "Searching the course for “equilibrium”": one arc sweeps the theorem and marks three hits.
   - "Looking in Mankiw, ch. 4": a ray to a labelled point.
   - Text arrives: it folds into one line.
   - Settle: the provenance figure ties S&D-1 s2 to ∴.
4. **The proof closes.**
   - The last side inks.
   - The plan's last step becomes "Proof complete. Next: Exam drill on Quiz 2 ›".
   - ∎.

---

## 9. Data mapping: every mark and its source

| Mark | Source (API field) | Computed in the browser |
|---|---|---|
| Which decks form the theorem | `/api/home` `courses[].next.weeks [lo, hi]`; `courses[].topics[].decks[].week` (lecture decks only) | filter `lo ≤ week ≤ hi`; sort by week, order, tag |
| Side length (central angle) | `decks[].slides` | `θ = 2π·slides/total` |
| Theorem / Conjecture label | `next.assumed` | |
| "~" in the statement | `next.approx` (already in the tested text) | |
| Undated | `next.days == null` | the figure is unchanged; the date text is classic's |
| Constructed (blue) interval | `/api/deck` `state.seen` (array of slide numbers) | per slide k |
| Proven (ink) side | deck `state === "solved"` (`/api/home`, `/api/course`, `/api/deck`) | |
| Stated (dotted) interval | not in `seen`, not solved | |
| Gap at slide k | `/api/reviews` item `deck`, `slides` (first number), `mistake ≠ "Needed hints"` | parse `s(\d+)` |
| Scaffold at slide k | `/api/reviews` item with `mistake === "Needed hints"` | |
| Gap or scaffold label | `/api/reviews` `concept` | truncate on figures |
| Left off | `course.resume.deck`, `.slide` | the boundary after that slide |
| Miniature current point | `APP.deck.tag`, `APP.n` | |
| Zig-zag segment state | `/api/home` deck `state` (lecture decks, slides > 1) | |
| Zig-zag gap | `/api/reviews?course=` for the suggested course; other courses show only `reviews.count` as text ("k gaps to close") | |
| Proof step 1 list | `/api/reviews` items | |
| Proof steps 2–3 | covered decks' `state`, `seen` | |
| Proof complete | all covered decks solved and no due item in them | |
| Pentagon | `APP.session.step` (localStorage `session`, classic) | |
| Sidebar vertical line | `/api/deck` `state.seen`, `APP.n`, due items for the deck, `state.solved` | |
| Course-row four-state segment | deck `state`, due items | |
| Wait construction | status lines (SSE `status`, live `turn_status`); `/api/search?q=` for the hits | parse the status text |
| Provenance figure | the saved answer's text: citations `[TAG sN]`, external links | |
| Drill range preview | the ticked deck tags; the `/api/drill/setup` decks' slide counts. **If `/api/drill/setup` lacks `slides`**, take them from `APP.courses[course]` (the course summary has `slides` for every deck). | |
| Drill bar figure | `chat.drill.decks` (range), `chat.drill.log[].deck`, `.outcome`, `.marks` | asked = ruled; solo full marks = inked |
| Recap | the `localStorage` snapshot versus the current data | |

**Nothing else is drawn.** In particular, no review step, due date, "back in n days", or hinted state after a reload is
ever drawn. A wrong answer tonight changes only the result's text.

---

## 10. Accessibility

- **Contrast:** every text pair in §6.1 passes AA; graphics that carry meaning (construction, gaps, focus) are at least
  3:1.
- **Focus:** `:focus-visible { outline: 2px solid var(--con); outline-offset: 3px; }` everywhere, rulers and history
  rows included.
- **Figures** are `aria-hidden`. Their meaning is in text:
  - the tested lines;
  - the Proof's steps;
  - the miniature's wrapper `title`;
  - the caption under the course and sidebar figures;
  - "Source: …" buttons;
  - the gap list.
  The zig-zag segments carry the tested titles.
- **Targets:** at least 44 px on phones (arrows, footer buttons, ask buttons, history rows, step buttons).
- **Rulers:** `role=radiogroup`, buttons `role=radio` with `aria-checked`; arrow keys move between options (classic's
  buttons respond to click; add ←/→ handling).
- **Colour is never alone:** stated is dotted, constructed solid blue, proven a heavy solid line, a gap a broken line with
  bars.
- **Reduced motion** as §7.8.

---

## 11. Performance plan and budget

| Item | Budget |
|---|---|
| Fonts | Jost roman + italic 62 KB (the 600 KB limit is far off) |
| New JS | `figure.js` ≈ 20 KB and `construct.js` ≈ 18 KB unminified, plus edits to `app.js`. Well under 400 KB. |
| Home | `/api/home`, `/api/reviews` (suggested course), and `/api/deck` per covered deck in parallel. Cached by classic's `fetchDeck`; the figure is drawn from states first, then refined. |
| Figures | SVG strings built once per render; the geometry is O(n) (n ≤ 15 decks; the partition DP is O(8·n²)). The orientation search is 360 × n checks per figure (cheap); cache the result per deck list. |
| Streaming | construction uses Web Animations on SVG attributes (`stroke-dashoffset`, `stroke-width`). No layout thrash: never animate layout properties; at most 3 concurrent part animations (catch-up rule). |
| The wait | one `/api/search` per search status. |
| Hidden tab | finish all animations; classic's live listening rules otherwise. |
| Phone | identical figures, smaller; no extra requests. |

---

## 12. The implementation plan

### 12.1 Files
Copy `static/index.html`, `app.js`, `style.css`, `visuals.js`, `drafts.js` and `pcm-worklet.js` into `designs/lemma/`.
Add `figure.js` (geometry and renderers, from `kit/lemma.js` + `kit/screens.js`) and `construct.js` (the construction
engine, the wait construction, the provenance figure), loaded in `index.html` before `app.js`:

```html
<link rel="preload" href="fonts/Jost-Variable.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="vendor/katex.min.css"><link rel="stylesheet" href="style.css">
…<script src="visuals.js"></script><script src="drafts.js"></script><script src="figure.js"></script><script src="construct.js"></script><script src="app.js"></script>
```

`vendor/` is served from `static/`. Replace the favicon (§6.6). Keep every id and class in `index.html`.

### 12.2 CSS architecture
`style.css` is rewritten from `kit/lemma.css`, in this order:
1. `@font-face`;
2. tokens (`:root`, dark media query);
3. base;
4. signs and icons;
5. header;
6. buttons and links;
7. home;
8. figures (`.lmfig …`);
9. course;
10. viewer and stage;
11. tutor panel;
12. answers;
13. construction states (`.lm-con`, `.lm-ink`, `.cue-on`, `.cue-hide`);
14. side sheets;
15. practice;
16. review;
17. session;
18. sidebar;
19. dialogs, menu, search, toast;
20. phone (`@media (max-width: 760px)`);
21. print;
22. reduced motion.

Keep classic's phone and print rules that are layout contract (copy them and restyle). Remove:
- every `border-radius`;
- every `box-shadow` shadow or glow;
- every gradient;
- the amber cue glow (`style.css:441–455` in classic).

Construction states:
```css
.ans .cue-svg .lm-con { stroke-width: .75px; fill-opacity: 0; marker: none; stroke-dasharray: none; }
.ans .cue-svg [data-w] { transition: stroke-width .22s ease-out, fill-opacity .22s ease-out; stroke-width: calc(var(--w) * 1px); }
.ans .cue-svg .cue-on, .ans .cue-svg .cue-on :is(line,path,polyline,polygon,rect,circle,ellipse) { stroke-width: max(3px, calc(var(--w) * 1px + 1.5px)); }
.ans .cue-hide { opacity: 0 !important; }          /* classic's hook, kept */
.lm-pivot, .lm-radius { pointer-events: none; }    /* instruments */
```
(`--w` is set inline per element by `construct.js` from its authored width.) Do **not** fade un-named parts while
another is lit (classic's `.cueing …:not(.cue-on) { opacity: .35 }` is SEGNO's move; remove it). The emphasis is weight
only.

### 12.3 `app.js`: what changes, function by function

| Function | Change |
|---|---|
| `showHome` | build the proposition page (§5.1): `h1.genre-label`, the tested `p.next-line`, the button, `figure.prop-figure` (`Figure.exam(course, decks, opts)`), the Proof `ol.steps`, `div.courses`. Fetch `/api/reviews?course=<suggested>` and `/api/deck` for the covered decks (`fetchDeck`); draw the figure from states first, then redraw when the `seen` lists arrive. Run the recap (§8.1). Keep `#main p` nth(0) and nth(1) as the tested lines. |
| `dotsFor` | return the zig-zag (§4.7); the same `span.dots` contract |
| `reviewLine` | unchanged text; wrap it in the step 1 `li` |
| `showCourse` | §5.3: the head grid with the figure; plates (`section.topic` > `button` first child); `deckRow` with the four-state segment and "Lemma n.m"; Practice with the "Exercises" gloss; Appendix |
| `deckRow` | the dot becomes the four-state segment (`role="img"`, `aria-label` and `title` the state label) |
| `renderSidenav`, `sidenavDeck`, `markSidenavSlide` | the figure at the top (`Figure.exam(…, {cur})`); the § topic summaries; segments; the open deck's `ol.sn-slides` with the vertical line (§4.11), redrawn on step (cheap: one small SVG) |
| `buildViewer` | the stage foot: `span.where-glyph` (miniature and divider) before `#counter`; restyled arrows (chevron SVG); the ask-line mark |
| `showSlide`, `step` | update the miniature's point and the where-glyph `title`; trigger the divider step (`Figure.dividerStep(±1)`) |
| `renderTutor` | the separator's pivot grip (in `.resizer`); the rulers (`scopeSwitch`, `viewSwitch` markup: keep `role`, `aria-checked`, labels and titles); the panel head order; the actions unchanged |
| `scopeSwitch`, `viewSwitch` | ruler markup and ←/→ keys |
| `drawThread`, `qMeta`, `foldable` | the fold chevron SVG; question styling |
| `answerEl`, `answerTools` | append `span.qed` after the last block; then `Construct.provenance(m.text, course)` (§4.12) before Copy / ▶ Play |
| `tutorAsk` | insert `Construct.wait(d, n)` after `wait` (§4.13); the `status` handler calls `waitFig.step(t)`; `grow` (first text) calls `waitFig.fold()`; at settle remove the summary and draw provenance with motion. **Fix `failed-question-text`** in `catch` (§12.6). **Fix `new-chat-during-answer`** with the orphan check (§12.6). |
| `answerView` | replace `penOn` usage: `got(n)` → `Construct.part(n, root)`; `pens()` → `Construct.pump(root)`; in `cues()` and `showAll()`, call `Construct.cueChanged(root)` after `applyCues` so newly lit parts ink and newly revealed parts construct (Voice) |
| `svgStream`, `inlineSvg`, `cleanSvgEl` | unchanged parsing; `cleanSvgEl` records `data-w` (authored `stroke-width`, else 1.75) and sets `style="--w:…"` |
| `penOn` | replaced by `Construct.part` (keep the function name as a thin wrapper if convenient) |
| `applyCues` | unchanged class logic (`cue-part`, `cue-hide`, `cue-on`, `cueing`; the tests depend on it); at its end call `Construct.cueChanged(root)` |
| `showCues`, `endCues`, `litOnly`, `playView` | unchanged logic; the emphasis is CSS weight; no construction on Play or tap |
| `keepDrawings` | before moving drawings, `Construct.finishAll(from)` (everything inked, instruments erased) |
| `liveDrawings` | after `drawMermaid()` resolves, `Construct.mermaid(root)` constructs new Mermaid SVGs |
| `liveTurn` | remote turns get the same wait construction from `turn_status`; orphan handling (§12.6) |
| `liveRefresh`, `liveChatSwitch`, `newChat` | orphan handling (§12.6) |
| `openSide`, `sideAsk` | **fix `side-followup`** (§12.6); styling only otherwise |
| document click handler (line 169) | **fix `read-closes-side`** (§12.6) |
| search keydown (line ~3996) | **fix `search-escape`** (§12.6) |
| `openMenu` / menu actions | add the `history` action → `showHistory()` (new, §12.6) |
| `runPractice`, `resultEl` | "Exercise" gloss in the head (in `startPracticeInPanel`); hints as scaffold boxes; the gap line around the tested chip; the honesty line; correct with no hint → the inked figure line (§5.15) |
| `showReview` | the "Close the gaps." gloss; the right column with the item's gap figure; on a clean result, `Figure.seal(itemId)` |
| `renderSessionBar` | the pentagon SVG before the five tested buttons; words, no segments; `.done` / `.current` and `aria-current` kept |
| `showNoteStep` | Session done: the pentagon at 96 px closing, then ∎ |
| `openDrillSetup` | segments in each `label.drill-opt`; the range preview figure (§5.9) recomputed on change |
| `drillStatus` | unchanged text; a 20 px range figure before it in the chat bar |
| `showUsage`, `showPhoneQr`, `openSearch`, `toast`, `showNotes`, `showUpload`, `showOldChat` | styling per §5; `p.err` everywhere for errors |
| dictation (`dictShow`, `dictSet`) | the ring and stop square (§5.14); remove the red pulse animation |
| `voiceRow`, `glowText` | unchanged logic; `.spoken` styling is the underline (CSS) |

### 12.4 `visuals.js`
- `VIS_COLORS` becomes the plot inks of §6.1.
- In `drawPlot`, set the curves' stroke through `style="stroke:var(--ink)"` etc. (CSS variables don't work in SVG
  presentation attributes), add the dash patterns, and make the legend keys small lines with the same dash.
- `loadMermaid`: initialise with `theme: "base"`, `fontFamily: "Jost"` and the theme variables of §6.1, resolved from
  `getComputedStyle(document.body)` at load.
- `enhanceVisuals`, `svgImage`, `sheetFigure` unchanged.

### 12.5 New modules
- **`figure.js`** (`window.Figure`):
  - `exam(course, decks, opts)` returns an SVG string (§4); its options are `w, h, pad, due, resume, cur, mini, labels,
    ticks, sub, vertexArcs, states, overlay`.
  - `lemma(deck, opts)`, `zigzag(course, due)`, `seg4(deck, gap)`, `vline(deck, n, due)`, `pentagon(step, done)`,
    `divider()`, `dividerStep(dir)`, `arcCross`, `gapGlyph`, `scafGlyph`, `qed`, `covered(course)`, `icons`.
  - Port from `kit/lemma.js` (same algorithms: `geometry`, `partition`, `lens`, `orient`).
- **`construct.js`** (`window.Construct`):
  - `part(el, root)`: classify (§7.3), set `--w`, add `.lm-con`, run rule/sweep/set with an instrument, queue under
    the catch-up rule.
  - `cueChanged(root)`:
    - for every `.cue-part` that is newly not `.cue-hide`: if `root.cue.build` and the part has never constructed
      (Voice), construct it, then ink;
    - for every newly `.cue-on` part: ink (remove `.lm-con`, finish its animation);
    - when no cue names a decided figure: ink all.
  - `finishAll(root)`: finish animations, ink everything, erase instruments.
  - `mermaid(root)`: construct node shapes, edge paths (rule from source) and labels (set). Arrowheads stay hidden
    until inked.
  - `wait(deck, n)` returns `{ el, step(status), fold(), remove() }` (§4.13).
  - `provenance(text, course)` returns the figure element or null (§4.12).
  - Reduced motion: every function jumps to its final state.

### 12.6 Declared fixes (`design.json`) and how
Each key's test then really passes; a fix that cannot be made to pass must be removed from `fixes`.

1. **`history`**: implement `showHistory()`. The ⋯ menu's History item currently calls an undefined function.
   - Open `#history-dlg` (exists in `index.html`).
   - Set `#history-title` to "History · \<code\>" (from `routeCourseId()`, the course code), or "History" with no
     course.
   - Fetch `/api/chats` (sorted starred first, then newest, by the hub); filter by course when in a course.
   - Render a `.hist-row` per chat:
     - `starButton(chat, redraw)`;
     - `renamable(chat, …)`;
     - a button "\<code\> · \<deck\> · N question(s) · \<updated\> · Open ›" (N from `count`; "question" singular when 1)
       that calls `openChat(id)` and closes the dialog;
     - `button` "Delete": `if (confirm("Delete this chat?"))` POST `/api/chat/delete {id, client: DRAFT.client}`, then
       remove the row. If it was the current chat, set `deck.chat = null; drawThread()`.
   - Empty: `p` "No tutor chats in \<code\> yet." / "No tutor chats yet."
   - No page errors.
2. **`error-red`**: `.err { color: var(--gap-text) }` (light rgb(168, 53, 33), dark rgb(255, 138, 112)). Also side-sheet
   and live errors (all `p.err`).
3. **`search-escape`**: in the `#search-input` keydown handler, `if (e.key === "Escape") { e.stopPropagation();
   closeSearch(); }`. The document's Escape handler then never also closes the menu, zoom or Text.
4. **`failed-question-text`**: in `tutorAsk`'s `catch`, for typed modes (`ask`, `grill_reply`, `drill_reply`,
   `practice_reply`):
   `const ta = $("#ask-input"); if (ta && !ta.value.trim() && question) { ta.value = question; ta.dispatchEvent(new Event("input")); }`
   The input event saves the draft to every device.
5. **`read-closes-side`**: the document click handler closes the side sheet only for a tap inside `#thread` (the chat
   above the sheet). Replace `e.target.closest("#tutor .panel")` with `e.target.closest("#thread")`. A tap on the
   head (Read) or the actions keeps it. The R key already keeps it.
6. **`side-followup`**: in `sideAsk`, when `s.busy`:
   - push the text to `s.queue` (an array created in `openSide`) and append its `p.msg-q` to the thread at once;
   - in `finally`, `if (s.queue?.length) sideAsk(s.queue.shift())`;
   - the queued question must not be appended twice (skip the append when it is called from the queue).
7. **`new-chat-during-answer`**: an `ORPHANS` set of turn ids.
   - In `newChat()` (and in `liveChatSwitch` when it switches the course's chat), for every turn in `TURNS` (own `me`
     objects and `REMOTE` entries) of this course:
     - add its turn id to `ORPHANS`;
     - `TURNS.delete(t)`;
     - `REMOTE.delete(id)`.
     
     Own turns need their id on `me` (`me.turn = turn`). Then `drawThread()`, which no longer re-places them.
   - In `tutorAsk`, after the stream resolves: `if (ORPHANS.has(turn)) { ORPHANS.delete(turn); MY_TURNS.delete(turn);
     return; }`. Don't touch `d.chat`; the hub has already saved the answer into the old chat (the pinned CHAT-009
     test). Add the old chat to `d.chats` if missing.
   - In `liveTurn`: `if (ORPHANS.has(t.turn)) { if (kind === "turn_done" || kind === "turn_error") ORPHANS.delete(t.turn); return; }`
     before everything else, so its `turn_done` never calls `liveRefresh` with the old chat.

`review-note` and `drill-blank` are hub defects and are not declared.

### 12.7 Order of work
1. Copy `static/`; tokens, fonts and the favicon; `design.json`. Run the suite (it must stay green: styling only).
2. `figure.js`, then the home proposition page, the zig-zag, and the course page (check NAV-040, NAV-043, NAV-104,
   NAV-062–065).
3. The viewer foot (miniature, divider), the sidebar, the end card, the Text panel, the phone layout (layout specs).
4. The tutor panel restyle: rulers, separator grip, ∎, provenance.
5. `construct.js`: drawing construction in `answerView` (run the rendering and voice specs after each step: DRW-005/006/007,
   VOICE-021), then Mermaid and plots.
6. The wait construction.
7. Practice, review, session, drill, history, search, menu, dialogs, toasts, dictation.
8. The fixes, one key at a time (add to `fixes` only when its test passes).
9. Reduced motion, dark mode, print, phone pass; performance check with a 40-slide deck and 15 decks.

### 12.8 Risks and mitigations
| Risk | Mitigation |
|---|---|
| Construction breaks DRW-005/006/007 or VOICE-021 class expectations | never change `applyCues`' class logic; construction only reads classes and animates attributes; `finishAll` at settle; run those specs after every change |
| Animating arbitrary model SVG (paths with `pathLength`, `use`, transforms) | fall back to "set" (fade) whenever `getTotalLength` fails or the element is `use`, `image` or `foreignObject`; never throw |
| Text outruns construction | the catch-up rule; settle finishes everything instantly |
| Home slower with per-deck fetches | draw from states at once, refine when `/api/deck` answers; reuse the `fetchDeck` cache; at most 8 requests (15 decks share 8 sides, but still fetch every covered deck: they're small) |
| Labels collide on crowded figures | truncated gap labels; 12 px tags without sub-labels for more than 8 decks; labels may overflow the SVG (`overflow: visible`); keep a 58 px pad |
| A theorem that won't close tonight reads as failure | the dotted stated sides read as "to construct", never red; vermilion only for due gaps |
| The `.lm-wait` sibling confuses tests counting `.waiting` | it never has class `waiting`; it is removed at settle and on error |
| Fixes 6 and 7 | implement last; drop the key if its test fails |

### 12.9 Contract checklist
- **Hooks kept** (brief §5.4), all on their elements with the same meaning:
  - **page and viewer:** `#main`, `#thread`, `#counter` (below the image), `#counter-m`, `#transcript`, `#text-btn`,
    `#stage-main` (+ `.zoomed`), `.viewer` (+ `.reading`, `.read-wide`), `#next`, `#tutor`, `#tutor-where`;
  - **ask box:** `#ask-input`, `#ask-send` (+ `.ghost`), `#ask-photos`;
  - **chat and answers:** `.ans` (+ `.live`), `.msg-q`, `.msg-foot`, `.chat-bar`, `.earlier`, `.waiting`, `.err`
    (`p.err`);
  - **chrome:** `#session-bar` (segments `.done` / `.current`), `#search-results` (+ `.sel`), `#menu-btn`, `#nav-scrim`,
    `#slides-only-row`, `#voice-row`, `#voice-state`, `#print-root`, `.toast`;
  - **rendering and cues:** `.katex`, `.katex-display`, `.spoken`, `.cue-on`, `.cue-hide`, `.cue-part`, `.cueing`,
    `.cue-svg`, `.side-anchor`, `section.side-sheet`, `.spoiler` (+ `.shown`), `.mermaid-box`, `svg.plot`, `.sheet-box`,
    `.vis-note`;
  - **lists:** `.topics` (`section`s with a first-child toggle `button`), `.topic`, `.courses` (links only),
    `.practice-list` (+ `.open`), `.result`, `.sn-slide` (+ `.here`), `.hist-row`, `.drill-topic`;
  - **panel:** `.panel-head`, `.panel-actions`, `.notes-line`;
  - **other:** the dictate button `.on`, svg cue ids `[id$="<id>"]`, `img[alt="Slide n: …"]`, `link[rel="icon"]`.
- **Words:** every tested string as classic.
  - Additions are separate elements: "Theorem.", "Conjecture.", "Proof.", "Close the gaps.", "Exercise", "Exercises",
    "Lemma n.m", "Further theorems", "because", "this answer", "left off", "Gap:", the honesty lines, "Preliminaries."
    and the other glosses, "Appendix", "Proof complete.".
  - Never put them inside a tested node (`#main p` nth 0 and 1, `h1`s, button names, `.waiting`, `.drill-status`,
    `.chip.mistake`).
- **Layout relations** (brief §5.7):
  - **Desktop:** the side arrows are visible; `#counter` is below the image; the brand "Tutr home" is visible; the tutor
    is a `complementary` on the right with its `separator` (←/→ ±40 px, min 300, max 75%, double-click resets, width
    remembered); the sidebar pushes `main` without a backdrop; the slide is fitted at 1.5× or less; `Z` / double-click
    zooms 2×.
  - **Phone:** the brand is hidden; the footer has "Previous slide" / "Next slide", `#counter-m` and `#text-btn`; the
    side arrows are hidden; tap halves and swipes step slides; the Text panel is a bottom sheet at 70% (within 60–80%);
    the sidebar overlays with the scrim, closes on backdrop / link / Escape, and always starts closed.
- **Routes, keys and the Escape order:** unchanged (classic's code), with `search-escape` fixed.
- **Theme:** follows the system; no toggle; body backgrounds as in `design.json`.
- **Reduced motion:** every duration ≤ 0.01 s; JS motion jumps to the end.
- **Privacy:** fonts vendored here; no external requests.

---

## 13. `design.json`

```json
{ "title": "Lemma", "tagline": "Understanding, constructed.",
  "background": { "light": "rgb(238, 241, 242)", "dark": "rgb(15, 27, 33)" },
  "icon": { "fill": "#3a88b5" },
  "fixes": ["history", "error-red", "search-escape", "failed-question-text", "read-closes-side", "side-followup", "new-chat-during-answer"] }
```
