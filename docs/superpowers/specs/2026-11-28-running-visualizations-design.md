# Running visualizations — design

## Intent
The tutor can already draw one still picture in an answer (```svg / ```mermaid / ```plot), and its parts appear and
light up as the sentences naming them arrive or are spoken (`[#id]` cues). What it can't do is show **change**: a
DFS dry run where nodes colour in and their discovery/finish times fill in, an array being sorted, a value updating
over iterations. This adds a **running visualization**: one visual in the answer that plays as a sequence of steps and
ends on a finished picture, replayable at any time, and narrated by the voice tutor in step with the picture.

The tutor chooses per question: a still picture when one picture explains it, a running visualization when the
process or the change is the point.

**Why this shape:** cost. A still SVG already costs the voice tutor 4,000–7,000 thinking tokens (voice_prompt.md).
Redrawing the picture per frame would multiply that and make spoken answers slow. So the picture is drawn **once** as
a baseline and every step after it is a **small change** to it (colour this node, write "3/8" under it).

## Goals
- A new fenced block, ```anim, that the tutor (typed and voice) can write and the hub plays.
- Baseline drawn once; each step is a short list of changes plus a one-line **caption**.
- **Several baselines** (scenes) in one animation: e.g. scene 1 the graph with DFS running, scene 2 the nodes listed
  by finish time. To the student it is one visualization.
- A player in place in the answer: play/pause, step back/forward, a scrubber, "Step k / N", the caption.
- Replay costs nothing: the saved answer text is re-read by the browser; the model is never called again.
- **Captions drive both modes** (the decision made in conversation, option C): in text mode the caption shows under
  the drawing and steps advance on a timer; in voice mode the caption is spoken as its step plays.
- The voice tutor (and the typed tutor) can **refer to a step** later in the answer or in a follow-up, and the
  player jumps there.
- The tutor picks still vs. animated from the question and the subject.

## Non-goals
- The hub computing algorithms itself (DFS, sorting… as built-in simulators). Ruled out: nothing in the hub or its
  prompts may be course- or subject-specific.
- Smooth motion/tweening of shapes between positions. Movement is expressed as text changes (swapped values in
  cells) or show/hide. A later addition if needed.
- Exporting to video/GIF; students editing animations.

## Anti-goals (a failure even if it works)
- Redrawing the picture per frame (the cost the design exists to avoid).
- Animating what a still picture explains (decoration, or "why" questions).
- Voice and picture out of step: a caption spoken while a different step is shown.
- An animation that can't reach its finished picture (a bad step line must never hide the end state).
- Spoken answers noticeably slower than today because of animations.

## Constraints (from the existing hub)
- SVG is sanitised and inlined by `inlineSvg` (static/app.js): no scripts, ids prefixed `tsvgN-`. The baseline goes
  through the same path. Mermaid parts are found the way `cueParts` finds them.
- Themes: colours come from the theme palette (`VIS_PALETTES` light/dark, visuals.js); the tutor never writes raw
  colours for states.
- Older iPhone Safari: no regex lookbehind (noted in app.js).
- Reduced motion is respected (as DRW-005's pen animation does).
- `←`/`→` already step slides (NAV-079): the player takes keys only while it has focus.
- Drawing failures go to the hub log via `clientLog` (DRW-008).

## Approaches considered
1. **Baseline + per-step changes in one ```anim block (chosen).** One drawing, then ~10–20 tokens per step. Reuses
   the SVG/Mermaid rendering, part ids, cue lighting and voice piece pipeline. Risk: the tutor writes only changes,
   so a forgotten change carries forward. Mitigated by (a) lighting clearing itself every step, so "current" never
   needs undoing; (b) unknown ids skipped and logged; (c) optional full-state lines that reset accumulated drift.
2. **Every step restates the full state.** Robust to a bad step, but tokens per step grow with the drawing (3–5×
   for a 10-node graph). Kept only as the optional `state:` line inside approach 1.
3. **The hub runs the algorithm** (`algo: dfs` + input). Exact and cheapest, but subject-specific. Rejected
   outright: the hub must stay course-agnostic.

Errors in the tutor's *working* (a wrong finish time) are not a format problem; no format fixes them. The prompt
handles that: work out the whole trace first, then write the block.

## The block (decided)

````
```anim
title: DFS from A
key: visited=on the stack, done=finished
scene: The graph | Every node starts unvisited.
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 300"> … parts with ids a, b, c, ab, bc … </svg>
start: -ta; -tb
step: a=visited; a.text="1/–" | Start at A: discovered at time 1.
step: ab=visited; b=visited; b.text="2/–" | Go to B: discovered at 2.
step: b=done; b.text="2/3" | B has no unvisited neighbours: finished at 3.
state: a=done b=done c=done; a.text="1/6" b.text="2/3" c.text="4/5" | All done: A finishes last, at 6.
scene: Finish order | Now list the nodes by finish time.
flowchart LR
  A --> C --> B
step: A=visited | A finished last, so it comes first.
```
````

- `title:` optional, shown above the player. `key:` optional legend mapping state names to meanings for this
  animation (shown as a small legend).
- `scene: <name> | <caption>` starts a scene; the lines after it up to the first `start:`/`step:`/`state:` line are
  the baseline: SVG if it begins with `<svg`, otherwise Mermaid source. The scene's caption plays as its own step
  (the baseline shown untouched).
- `start: <changes>` optional, applied silently to the baseline before the scene's first step (e.g. parts that
  appear later start hidden).
- `step: <changes> | <caption>` one step. `state: <changes> | <caption>` the same, but first resets every part of the
  scene to its baseline (the full-state "keyframe").
- Changes, `;`-separated:
  - `id=<state>`: one of a small fixed set of named states, coloured from the theme palette: `visited`, `done`,
    `good`, `bad`, `muted`, plus `none` (back to baseline look). Permanent until changed.
  - `id.text="…"`: replace the part's text (an SVG `<text>`, the first `<text>` in a `<g>` part, or a Mermaid node
    label). Permanent.
  - `+id` / `-id`: show / hide a part. Permanent.
- **Lighting is per step and clears itself**: the parts a step changes are lit for that step (as `[#id]` lighting
  works today, others fading back), plus any `[#id]` cues in its caption. The tutor never turns lighting off.
- Steps are numbered 1…N across the whole animation (scene captions count as steps). Step k = baseline of its scene
  + every change of that scene's steps up to k (from the last `state:` line, if any). Pure function of the text:
  same text, same frames.
- A block with no steps is just a still drawing.

## How it runs (decided)
1. The tutor writes the answer once, the ```anim block inside it. Streamed and saved like any answer.
2. (Superseded after the user tried it: the animation is now built in front of the student as it streams; see
   DRW-015 in the functional spec.) Originally: while streaming, an open ```anim block shows nothing yet (as an open Mermaid block today); it goes up whole once
   its closing fence arrives. (My call, revised while planning: drawing the baseline element by element as it
   streams would mean teaching `svgStream` to stop at the first step line for little gain, since the steps can't
   play until the block is complete anyway. A later improvement if wanted.)
3. When the block closes, the browser (visuals.js) parses it into scenes and steps and puts a player under it.
4. **Text mode:** it auto-plays once from step 1 at a reading pace and rests on the final frame (the finished
   picture). With reduced motion it does not auto-play; it shows the final frame with the player ready.
5. **Older answers** (reloaded chat, earlier session) show the final frame with the player ready.
6. **Voice mode and ▶ Play:** the speaker (static/app.js `speaker`) treats an ```anim block as a run of pieces: the
   `[say: …]` line above it (if any) is spoken with step 0 shown, then each step's caption is its own piece; just
   before a piece plays, the player goes to that step. Captions are synthesised ahead while the previous one plays,
   as pieces are today. A step with an empty caption holds for a short beat (no empty piece is sent; VOICE-051).
   When the reading ends or is stopped, the animation shows its final frame.
7. The student touching the player while it is being read aloud stops the reading (as ■ Stop does) and leaves the
   player where they put it.

## Referring to a step (decided)
- A sentence ending with `[#@k]` (silent, never shown, copied or read; REN-007) refers to step k. (Revised while
  planning from `[@k]`: as a form of the existing `[#id]` cue it is hidden, stripped from speech and copy, and
  attached to its paragraph by the code that already does that for `[#id]`.)
- In a finished answer, tapping that paragraph jumps the player to step k (as DRW-007 lights parts).
- While read aloud, the player jumps to step k as that sentence is spoken.
- In an answer with no animation of its own, `[#@k]` targets the most recent animation in the chat, so a voice
  follow-up ("why did C finish at 5?") can say "look at step 4 [@4]" rather than drawing again.

## Which "voice" (decided after the builder check)
Voice mode as students use it today (Text | Voice switch, VOICE-010) sends an **ordinary ask**, answered with
tutor.py's typed prompt (`SYSTEM`); the browser's `speaker` reads it aloud. The hub isn't told the answer will be
spoken. voice_prompt.md only serves the retired Talk path (mode "voice"), which no control sends any more.
- **Voice mode tells the hub.** The ask request gains `voiced: true` when Voice mode is on and the voice is ready
  (`voiceOn() && VOICE.tts === "ready"`, the same test that decides the answer is read). `chat_turn` passes it on,
  and the turn's question gets one extra line for the model: this answer will be read aloud, so an animation keeps
  to the voice limits below. The system prompt is unchanged (stays cached). `voiced` is not stored on the message.
- **▶ Play on a typed answer** reads every caption in full, however long: the student asked for it, and it stays in
  step. It is not shortened.
- **voice_prompt.md** gets the same rules in its voice form (an animation may be its one drawing, voice limits) so
  the retired path stays consistent, but it has no end-to-end tests (nothing in the interface sends it).

## Latency (decided after the builder check)
Working out a trace costs thinking before the first word. Accepted: an animated answer may start somewhat later than
a still one; the voice limits (≤ ~8 steps on a small structure) bound it. No latency target gates this work. As a
final check the builder runs a few live asks against the real model (as the earlier `.agentTempWork/draw_check*.py`
scripts did for drawings) to confirm the tutor writes valid ```anim blocks, picks still vs. animated sensibly, and
note the time to first word; a prompt tweak follows if it's clearly off.

## Still vs. animated (prompt rules: tutor.py SYSTEM; voice form also in voice_prompt.md)
- Animate when the answer is a process unfolding on one structure: algorithm dry runs, traversals, a stack/queue
  evolving, values updating over iterations, a step-by-step derivation on one diagram, a market or system adjusting
  in stages. Otherwise a still drawing (structure, comparison, a single state, a "why" question). Never both for
  the same thing.
- Work out the whole trace first (in thinking), then write the block. Use states for real state only; lighting is
  automatic.
- Typed tutor: at most 3 scenes, about 20 steps per scene; a `state:` line at the start of each later scene and
  every ~10 steps in a long one. Captions under ~12 words.
- Voice limits (a `voiced` ask, and voice_prompt.md): at most one animation, ~8 steps, one scene unless a second
  is essential, captions under ~10 words; the text after the block does not repeat the captions. voice_prompt.md
  adds: it counts as the one drawing (VOICE-087), tall-and-narrow canvas (viewBox 0 0 320 420).

## Failures (decided)
- A change naming a part the scene doesn't have, or a line that can't be parsed: skipped, logged with `clientLog`
  (DRW-008), the rest plays.
- A baseline that can't be drawn: "This drawing couldn't be shown." for that scene; other scenes still play.
- An answer that ends with the block still open: whatever baseline was drawn stays, no player (as DRW-005).

## Print and Copy (my calls)
- Copy copies the block source as written (minus `[#@k]` cues, as `[#id]` today).
- Print shows each scene's final frame with its numbered captions listed under it.

## Specs and tests
- Functional spec: new DRW items in docs/functional-spec/02-tutor-and-chats.md (block, player, failures, `[#@k]`),
  REN-007 extended to `[#@k]`; new VOICE items in docs/functional-spec/04-voice.md (captions spoken in step,
  follow-up step references, voice limits) and VOICE-087 amended.
- End-to-end tests under tests/e2e/specs/02-tutor and 04-voice in the existing style (fixed model answers
  containing an ```anim block), covering: frames match the text, player controls, auto-play/reduced motion, reload
  shows final frame, voice speaks captions in step, `[#@k]` jumps, bad lines skipped and logged, a Voice-mode ask
  sends `voiced: true` and a Text-mode one doesn't.
- A Python test that a `voiced` ask adds the voice line to the turn's question and a plain ask doesn't.

## Left to the builder
- Player look and layout (within the Yellow Room design and themes); exact text-mode pace (my starting point:
  ~1.2 s + a little per caption character, capped at ~4 s, following the voice Speed picker if that is natural).
- How state names map to palette colours and how they render on SVG vs. Mermaid parts.
- Parsing details (quoting inside `.text="…"`, whitespace), as long as the format above holds.
- Whether `[#@k]` cross-answer targeting can share code with the existing `[#id]` follow-up handling (check whether
  a follow-up's `[#id]` cues currently reach the earlier answer's drawing at all).
