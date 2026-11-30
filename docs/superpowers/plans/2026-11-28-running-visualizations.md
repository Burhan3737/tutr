# Running visualizations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A ```anim block the tutor writes (baseline drawing + small per-step changes + captions) that the hub plays
in place, replays for free, narrates step by step in voice, and lets text refer to steps with `[#@k]`.

**Architecture:** A new `static/anim.js` owns parsing, frames and the player; `visuals.js` turns an ```anim block into
a placeholder (`.diagram.anim-box[data-src]`) that is hydrated into a player on demand or by a MutationObserver (as
Mermaid boxes are — finished answers are cached as HTML, so the player can't live in the render). `app.js` wires it
into streaming answers, the voice `speaker`, cues and print; the Ask request gains `voiced`; prompts teach the tutor.

**Tech Stack:** Vanilla JS (classic scripts, globals), Python 3.12 hub, Playwright e2e (`tests/e2e`).

**Spec:** `docs/superpowers/specs/2026-11-28-running-visualizations-design.md`

## Global Constraints

- No commits: the user's rules say commit only when asked. Skip every commit step; leave changes in the tree.
- No regex lookbehind anywhere (older iPhone Safari can't parse one).
- SVG baselines go through `inlineSvg(svgFix(src))` (app.js) — never `innerHTML` of tutor SVG.
- State colours come from the theme palette (`VIS_COLORS`, visuals.js), re-read on `themechange`; never raw colours
  from the tutor.
- Reduced motion (`stillMotion()`, app.js): no auto-play; transitions off.
- Player keys only while focus is inside the player; global `←`/`→` slide keys must not fire from there.
- Failures go to `clientLog("anim", {error, line, src})`; the rest of the animation still plays.
- Text-mode pace per step: `Math.min(4000, 1200 + 40 * caption.length)` ms.
- Voice limits (voiced asks): ≤ 1 animation, ~8 steps, one scene unless essential, captions < ~10 words.
- Typed limits: ≤ 3 scenes, ~20 steps per scene, a `state:` line opening each later scene and every ~10 steps.

## Review Focus

1. An answer redrawn mid-play (scope switch, Read view, thread redraw) — the player keeps working or shows the final
   frame; never a dead, half-hydrated box. Test in Task 3.
2. Two anims in one answer, and `[#@k]` in a follow-up with several earlier anims — targets the right one (own last,
   else the nearest earlier in the thread). Test in Task 4.
3. A Mermaid baseline (drawn async) — state applied after it is drawn, including the first frame. Test in Task 2.
4. Voice stopped mid-animation (■ Stop, new question) — the animation lands on its final frame, no timer left
   running. Test in Task 5.
5. Malformed block (no `scene:`, bad change, unknown id, unclosed quote) — skipped lines logged, rest plays; a block
   with no usable scene shows its source with the note. Test in Task 1.

---

### Task 1: Parser and frames (`static/anim.js`)

**Files:**
- Create: `static/anim.js`
- Modify: `static/index.html` (add `<script src="anim.js"></script>` after `visuals.js`)
- Test: `tests/e2e/specs/02-tutor/anim.spec.ts` (new; uses `page.evaluate` on the globals)

**Interfaces:**
- Produces:
  - `parseAnim(src: string) -> { title, key: [{state, meaning}], scenes: [{name, caption, kind: "svg"|"mermaid", base: string, start: Change[], steps: [{reset: bool, changes: Change[], caption}]}], errors: [{line, error}] }`
  - `Change = {op: "state", id, value} | {op: "text", id, value} | {op: "show", id} | {op: "hide", id}`
  - `animSteps(parsed) -> [{scene: i, step: j /* -1 = the scene's caption step */, caption}]` — global steps 1…N
    (index 0 of the returned array is step 1).
  - `frameAt(parsed, k) -> {scene: i, parts: Map<id, {state?, text?, hidden?}>, lit: Set<id>}`: k = 0 means scene 0's
    baseline with `start:` applied; a `state:` step resets to baseline (+`start:`) before its changes; lit = ids its
    step changed plus `[#id]` cues in its caption.
  - `ANIM_STATES = ["visited", "done", "good", "bad", "muted", "none"]`

- [ ] **Step 1: Write failing tests** in `anim.spec.ts`, `test.describe('Running visualizations: the block')`:
  - `DRW-009 parseAnim reads scenes, baselines, start, step and state lines` — the spec's DFS example parses to 2
    scenes (svg, mermaid), scene 0 has 1 start change set and 4 steps with the 4th `reset: true`; `animSteps` length
    is 2 scene-caption steps + 5 steps = 7.
  - `DRW-009 frameAt accumulates changes and a state line resets` — at the step after `b=done; b.text="2/3"`,
    parts b = {state:"done", text:"2/3"}; `lit` = {b}; at the `state:` step, a part changed earlier but not named in
    the state line is back to baseline.
  - `DRW-013 a bad line is reported, the rest parses` — `step: a=purple | x`, `step: zz | x`, `step: a.text="open | x`
    → three `errors`, the other steps intact.
  - `DRW-013 no scene at all` → `scenes.length === 0`, one error.
- [ ] **Step 2: Run** `cd tests/e2e && npx playwright test specs/02-tutor/anim.spec.ts --project=desktop` → FAIL
  (`parseAnim is not defined`). (Check `playwright.config.ts` for the project names.)
- [ ] **Step 3: Implement** the four globals. Line grammar: `title:`, `key: a=meaning, b=meaning`, `scene: name |
  caption`, `start: changes`, `step: changes | caption`, `state: changes | caption`; baseline = lines after `scene:`
  until the first `start:/step:/state:`; `<svg` → svg else mermaid. Changes split on `;` outside quotes; `id=state`,
  `id.text="…"` (`\"` escapes), `+id`, `-id`; ids `^[A-Za-z][\w-]{0,40}$`; a `|` inside a quoted text is not the
  caption separator. Unknown state or malformed change → that line goes to `errors`, not the steps.
- [ ] **Step 4: Run** the same command → PASS.

### Task 2: The player (`animFigure`, hydration, styles)

**Files:**
- Modify: `static/anim.js`, `static/visuals.js` (`enhanceVisuals`: `lang === "anim"` → `animBox(src)`),
  `static/style.css`, `static/app.js` (global keydown at ~4576: return early if `e.target.closest(".anim-box")`)
- Test: `tests/e2e/specs/02-tutor/anim.spec.ts`

**Interfaces:**
- Consumes: Task 1 globals; `inlineSvg`, `svgFix`, `SVG_ARROW`, `clientLog`, `visNote`, `drawMermaid`, `stillMotion`.
- Produces:
  - `animBox(src) -> HTMLElement` — `<div class="diagram anim-box" data-src>` placeholder, nothing else.
  - `animOf(box) -> Player|null` — hydrates on first call (idempotent; `box.dataset.ready = "1"`); a
    MutationObserver hydrates any `.anim-box:not([data-ready])` that lands on the page.
  - `Player = { steps: N, at: k, go(k), play({from0?: bool}), pause(), end(), onStep?: (k) => void, ready: Promise }`
    — `go` clamps to 0…N, applies `frameAt`, shows only that scene's drawing, sets the caption and counter;
    `end()` = pause + go(N); `ready` resolves when every Mermaid baseline is drawn (state re-applied then).
  - DOM: title `.anim-title`; legend `.anim-key` (when `key:`); one `.anim-scene` per scene (inactive ones kept in
    layout-free hiding — `position:absolute; visibility:hidden` — so Mermaid measures text); caption
    `p.anim-cap[aria-live=polite]`; controls: buttons named `Step back`, `Play`/`Pause`, `Step forward`, a range input
    labelled `Step`, and `.anim-count` "Step k / N".
  - Part classes: `anim-s-<state>` (theme colours via CSS vars set from `VIS_COLORS`), `anim-hide`, `anim-on` (lit,
    styled like `.cue-on`). Text change: an svg `<text>` part's textContent, or a `<g>` part's first `<text>`; a
    Mermaid node's `.nodeLabel` (node found as `g.node[id^="flowchart-<id>-"]`). Svg ids are prefixed `tsvgN-`; match on
    the suffix as `cueParts` does.
  - Unknown id in a change → skipped, `clientLog("anim", …)` once per id per box. A scene whose baseline can't be
    drawn → `visNote("This drawing couldn't be shown.")` in its place; no usable scene → note + source, as DRW-001.
  - A box with no steps → no controls (a still drawing).
  - A finished/hydrated box starts at its final frame (step N).

- [ ] **Step 1: Write failing tests** (scripted answers via `rule('^chat:ask$', {text})`, as rendering.spec.ts):
  - `DRW-010 an anim block shows a player resting on its final frame` — counter "Step 7 / 7", last caption shown,
    node b has class `anim-s-done` and text "2/3".
  - `DRW-010 step back / forward / scrubber change the frame and caption` — Step back → "Step 6 / 7" and its caption;
    range to 1 → scene 0 shown, scene 1 hidden.
  - `DRW-010 Play runs to the end and stops` — click Play from step 0 (`range` to 0 first); reaches "Step 7 / 7";
    button text back to "Play".
  - `DRW-010 a mermaid scene gets its state once drawn` — scene 1's node A has `anim-s-visited` at the final frame.
  - `DRW-010 arrow keys in the player step it, not the slides` — focus Step forward, press ArrowLeft; counter changes,
    the slide number in the viewer does not.
  - `DRW-013 an unknown id is skipped and logged; the rest plays` — answer whose step names `zz`; final frame fine;
    `hub` log (`.cache/hub.log` in the work dir, as DRW-008's test reads it) contains `anim`.
  - `DRW-010 a reloaded chat shows the final frame` — reload the page, open the tutor; counter "Step 7 / 7".
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Reuse `inlineSvg(svgFix(base))` (+ `SVG_ARROW` when `url(#arrow)` is used and not
  defined, as `svgImage` does); Mermaid baseline as a nested `.mermaid-box[data-src]`, then
  `drawMermaid().then(reapply)`. Timer per the pace in Global Constraints; reduced motion → `play()` steps without CSS
  transitions. Styles in `style.css` next to the `.cue-on` rules, using the same lit look.
- [ ] **Step 4: Run** → PASS; also run `specs/02-tutor/rendering.spec.ts` (no regressions).

### Task 3: Live answers (streaming, auto-play, redraws)

**Files:**
- Modify: `static/app.js` — `DRAWING` (~2038) and `visualFallback`'s fence regex (~3560): add `anim`;
  `answerView` (~2039): after a closed drawing block is placed, for each `.anim-box` in the new fig: paced →
  `animOf(box).go(0)`; else if `live` and not `stillMotion()` → `animOf(box).play({from0: true})`.
- Test: `tests/e2e/specs/02-tutor/anim.spec.ts`

**Interfaces:**
- Consumes: Task 2 `animOf`, `Player`.
- Produces: nothing new.

- [ ] **Step 1: Write failing tests:**
  - `DRW-011 while the block streams nothing half-drawn shows; it goes up whole and auto-plays once` — chunks with
    `chunk_delay_ms`; while open, no `pre code` with `scene:` text is visible; after, counter passes through a value
    < 7 and ends at "Step 7 / 7".
  - `DRW-011 with reduced motion it does not auto-play` — `page.emulateMedia({reducedMotion: 'reduce'})`; counter is
    "Step 7 / 7" at once.
  - `DRW-011 a redraw while playing leaves a working player` — start playing, click Read (redraws), then Step back
    works and counter is valid (`/Step \d+ \/ 7/`).
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS, plus `specs/02-tutor/streaming.spec.ts`.

### Task 4: Step cues `[#@k]`

**Files:**
- Modify: `static/app.js` — make the cue id grammar `[A-Za-z][\w-]{0,40}|@\d{1,3}` in one constant (`CUE_ID`) and
  build `CUE` (~97), `uncue` (~98), and the literal cue regexes at ~2292, ~2412, ~2424, ~2487 from it; `applyCues`
  (~2986): when `st.on` holds an `@k` different from `root.__step`, `animFor(root)?.go(k)` and remember it;
  `showCues` (~3025): handle `@k` ids before filtering by parts (a tap on a paragraph with only `[#@k]` jumps and
  returns 1).
- Test: `tests/e2e/specs/02-tutor/anim.spec.ts`

**Interfaces:**
- Produces: `animFor(root) -> Player|null` — the last `.anim-box` in `root`, else the nearest `.anim-box` before
  `root` in its thread (document order).

- [ ] **Step 1: Write failing tests:**
  - `REN-007 [#@k] is never shown or copied` — answer text has `See step 2 [#@2].`; answer text has no `[#@`; Copy
    (clipboard permission granted, as the existing Copy test does) has no `[#@`.
  - `DRW-012 tapping a paragraph with [#@k] jumps the player to step k` — counter "Step 2 / 7".
  - `DRW-012 a follow-up's [#@k] moves the earlier answer's animation` — two answers: first with an anim, second
    plain text with `[#@3]`; tap → first answer's counter "Step 3 / 7".
  - `DRW-012 two anims: [#@k] targets the answer's last one` — counters: first unchanged, second at k.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS, plus `specs/04-voice/reading.spec.ts`
  (existing `[#id]` cue behaviour intact).

### Task 5: Voice — captions spoken in step

**Files:**
- Modify: `static/app.js` — `speaker` (~3400): add `sayAnim(src, start, end)` used where a closed fence is an
  ```anim (the `fence === 0` branch) and where a `[say: …]` line covers an ```anim (after its `sayOne`): for each of
  `animSteps(parseAnim(body))`, a piece `sayOne(caption, start, end, true, false, before)` whose new optional
  `before` callback runs just before `playUrl`: `animFor-in-view(...)?.go(step)` — the box is the n-th `.anim-box`
  of `view.root`, n = count of ```anim fences in `acc` before `start`. The say-line intro first does `go(0)`. A step
  with an empty caption: a queued 900 ms hold with the `go`, no speech. `stopSpeaking` (~3626): for every
  `.anim-box` in `VOICE.view?.root`, `animOf(box)?.end()`. A click on any player control while
  `VOICE.view?.root` contains that box → `stopSpeaking()` first (the player's control handler checks a global hook
  `window.onAnimTouch?.(box)` that app.js sets).
- Test: `tests/e2e/specs/04-voice/anim.spec.ts` (new; helpers from `./helpers`)

**Interfaces:**
- Consumes: `parseAnim`, `animSteps`, `animOf`, `animFor`.
- Produces: `sayOne(text, start, end, whole = false, draws = false, before = null)`.

- [ ] **Step 1: Write failing tests:**
  - `VOICE-090 in Voice mode each step's caption is spoken as its step shows` — `V.slowVoice(page, 800)`; ask; poll:
    when `hub.spoken()` last text is caption k, the counter is "Step k / 7"; spoken texts include every caption in
    order and none of the block's source (`scene:`, `<svg`, `=done`).
  - `VOICE-090 a [say: …] line above the block is said first, at step 0`.
  - `VOICE-091 ■ Stop mid-animation leaves the final frame` — counter "Step 7 / 7", button "Play".
  - `VOICE-091 touching the player while it's read stops the reading` — click Step back; voice row hidden.
  - `VOICE-092 ▶ Play on a finished answer replays the animation with the captions`.
- [ ] **Step 2: Run** `npx playwright test specs/04-voice/anim.spec.ts` → FAIL. **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS, plus all of `specs/04-voice`.

### Task 6: `voiced` asks and the prompts

**Files:**
- Modify: `static/app.js` (the Ask request body — find the `api("/api/tutor"` call for asks; add
  `voiced: voiceOn() && VOICE.tts === "ready"`), `server.py` (~468: `voiced = req.get("voiced") is True`, pass to
  `T.chat_turn(..., voiced=voiced)`), `tutor.py` (`chat_turn(..., voiced=False)`: in the `else` branch that builds
  `CHAT_PROMPTS[mode]` prompts, `if voiced: prompt += VOICED_NOTE`; `SYSTEM` drawing rules: add ```anim),
  `voice_prompt.md` (voice form).
- Test: `tests/e2e/specs/04-voice/anim.spec.ts`

**Interfaces:**
- Produces: `tutor.VOICED_NOTE` (exact text below); `chat_turn(..., voiced: bool = False)`.

`VOICED_NOTE` (exact):
```
\n\n(This answer will be read aloud as it is written. If you animate, keep to one ```anim: about 8 steps, one scene
unless a second is essential, captions under 10 words; don't repeat the captions in the text after it.)
```

`SYSTEM` addition (in the drawings bullet, after ```sheet; wording may be tightened, content fixed):
```
  ```anim — a running visualization: one drawing that changes step by step, for a process unfolding on one
    structure (an algorithm dry run, a traversal, a stack or queue evolving, values updating over iterations, a
    system adjusting in stages). Use a still drawing instead for a structure, a comparison, a single state or a
    "why"; never both for the same thing. Work out the whole trace first, then write the block:
      title: DFS from A
      key: visited=on the stack, done=finished          (optional legend)
      scene: The graph | Every node starts unvisited.
      <svg …> one baseline drawing, each part with an id </svg>   (or mermaid source)
      start: -t1                                        (optional: changes before step 1)
      step: a=visited; a.text="1/–" | Start at A: discovered at 1.
      state: a=done b=done; a.text="1/6" | All done.    (a full restatement: resets to the baseline first)
    Changes: id=visited|done|good|bad|muted|none (permanent colour for real state), id.text="…", +id, -id. The parts a
    step changes are lit for that step automatically: never use a colour to mean "current". Captions under 12
    words. At most 3 scenes, about 20 steps each; open each later scene, and every ~10 steps, with a state: line.
    The text may point at a step with [#@k] at the end of a sentence (steps count from 1 across the animation,
    each scene's caption being a step); a follow-up can do the same for the last animation instead of drawing again.
    The [say: …] line above it introduces it; the captions are read as the steps play.
```
(and add ```anim to the "The hub renders four fenced blocks" count → five.)

`voice_prompt.md` addition (after the canvas paragraph):
```
The one drawing may be a running visualization (```anim, same format as in typed answers) when the answer is a
process on one structure: about 8 steps, one scene, captions under 10 words (they are spoken as the steps play);
viewBox "0 0 320 420". A follow-up about it points at a step with [#@k] instead of drawing again.
```

- [ ] **Step 1: Write failing tests:**
  - `VOICE-093 a Voice-mode ask tells the hub it will be read aloud; a Text-mode ask doesn't` — read
    `model-calls.jsonl` (via the `hub` fixture's call log helper used in other specs): Voice ask's prompt contains
    `This answer will be read aloud`; Text ask's doesn't.
  - In `tests/test_voice.py` `test_voice_prompt`: assert `"```anim" in VOICE_PROMPT text` and in `tutor.SYSTEM`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS, plus `python tests/test_voice.py`.

### Task 7: Print, functional spec, full suite

**Files:**
- Modify: `static/app.js` `printChat` (~2627): after rendering, for each `.anim-box` in `root`, replace it with
  `animPrint(box)` (anim.js: each scene's final frame, then its numbered captions as an `<ol>`);
  `docs/functional-spec/02-tutor-and-chats.md` (REN-007 + DRW-009…DRW-013), `docs/functional-spec/04-voice.md`
  (VOICE-087 amended + VOICE-090…VOICE-093). Wording mirrors the spec's decisions; IDs match the test titles above.
- Test: `tests/e2e/specs/02-tutor/anim.spec.ts`

- [ ] **Step 1: Write failing test** `DRW-014 Print shows each scene's final frame with its captions` — `stubPrint`
  (helpers), print the chat; `#print-root` has 2 `.anim-print` scenes and an `<ol>` with each scene's captions.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** + spec text. **Step 4: Run** the whole suite:
  `npx playwright test` → all pass (compare against a baseline run taken before Task 1 to tell pre-existing failures
  apart), and `python tests/test_voice.py`.

### Task 8: Live check against the real model

- [ ] Start the hub on a copy of a library under `.agentTempWork/` (pattern: `.agentTempWork/draw_check*.py`), ask
  (a) "dry run DFS on this graph: A-B, A-C, C-D, B-D, starting at A, with discovery/finish times" in Text mode,
  (b) the same voiced, (c) "why does DFS use a stack?" — expect anim, anim within voice limits, and no anim.
- [ ] Check each anim parses with zero errors (`parseAnim` in Node or the page), note time to first text. Tighten the
  prompt if a check fails; re-run once.
