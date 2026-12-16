// Running visualizations: an ```anim block in a tutor answer. One baseline drawing per scene, then small changes per
// step, each with a caption; the hub plays it in place (anim player below), the voice reads the captions in step,
// and the text can point at a step with [#@k]. The block, line by line:
//   title: DFS from A                          (optional)
//   key: visited=on the stack, done=finished   (optional legend)
//   scene: The graph | Every node starts unvisited.
//   <svg …> … </svg>                           (the scene's baseline: SVG, or else Mermaid source)
//   start: -note                               (optional: changes made before the scene is shown)
//   step: a=visited; a.text="1/–" | Start at A: discovered at 1.
//   state: a=done; b=done | All done.          (restates colours and text: back to the baseline's; shown parts stay)
// Changes: id=<state> (a permanent colour), id.text="…", +id (show), -id (hide). The parts a step changes are lit
// for that step only. Steps count from 1 across the animation; each scene's caption is a step of its own.
"use strict";

const ANIM_STATES = ["visited", "done", "good", "bad", "muted", "none"];
const ANIM_ID = /^[A-Za-z][\w-]{0,40}$/;

// The block's text → { title, key, scenes, errors }. A line that can't be read goes to errors (with its number) and
// is left out; everything else still plays.
function parseAnim(src) {
  const out = { title: "", key: [], scenes: [], errors: [] };
  const lines = String(src || "").replace(/\r/g, "").split("\n");
  let scene = null, base = null;      // base: the baseline lines still being collected (null once a step came)
  const fail = (n, error) => out.errors.push({ line: n + 1, error });
  const close = () => { if (scene && base) { scene.base = base.join("\n").trim(); base = null; } };
  lines.forEach((raw, n) => {
    const line = raw.trim(), m = line.match(/^(title|key|scene|start|step|state):\s*(.*)$/);
    if (!m) {
      if (base) base.push(raw);
      else if (line) fail(n, scene ? "not a step line" : "nothing before the first scene: line");
      return;
    }
    const [, kind, rest] = m;
    if (kind === "title") { out.title = rest; return; }
    if (kind === "key") {
      for (const part of rest.split(",")) {
        const k = part.match(/^\s*([a-z]+)\s*=\s*(.+?)\s*$/);
        if (k && ANIM_STATES.includes(k[1])) out.key.push({ state: k[1], meaning: k[2] });
        else if (part.trim()) fail(n, `not a key entry: ${part.trim()}`);
      }
      return;
    }
    if (kind === "scene") {
      close();
      const [name, caption] = splitCaption(rest);
      scene = { name: name.trim(), caption: (caption || "").trim(), kind: "svg", base: "", start: [], steps: [] };
      base = [];
      out.scenes.push(scene);
      return;
    }
    if (!scene) { fail(n, `a ${kind}: line before any scene: line`); return; }
    close();
    // (a change that can't be read is left out on its own: the step and its caption stay, so the steps after it keep
    // their numbers, and a state: line keeps the rest of its restatement)
    const [ops, caption] = splitCaption(rest);
    const { changes, errors } = parseChanges(ops);
    errors.forEach((e) => fail(n, e));
    if (kind === "start") scene.start.push(...changes);
    else scene.steps.push({ reset: kind === "state", changes, caption: (caption || "").trim() });
  });
  close();
  for (const s of out.scenes) s.kind = /^<svg[\s>]/i.test(s.base) ? "svg" : "mermaid";
  out.scenes = out.scenes.filter((s, i) => {
    if (s.base) return true;
    out.errors.push({ line: 0, error: `scene ${i + 1} (${s.name}) has no drawing` });
    return false;
  });
  if (!out.scenes.length && !out.errors.length) out.errors.push({ line: 0, error: "no scene: line" });
  return out;
}

// "changes | caption" → [changes, caption]: the first | outside quotes (with a quote never closed, the last |).
function splitCaption(s) {
  let q = false;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "\\" && q) { i++; continue; }
    if (s[i] === '"') q = !q;
    else if (s[i] === "|" && !q) return [s.slice(0, i), s.slice(i + 1)];
  }
  const bar = q ? s.lastIndexOf("|") : -1;
  return bar < 0 ? [s, ""] : [s.slice(0, bar), s.slice(bar + 1)];
}

// "a=done; b.text=\"2/3\"; +c; -d" → { changes, errors }: each change that can't be read (a state not in
// ANIM_STATES, not a change at all) is an error and left out; a quote never closed leaves them all out.
function parseChanges(s) {
  const parts = [];
  let cur = "", q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q && c === "\\" && i + 1 < s.length) { cur += c + s[++i]; continue; }
    if (c === '"') q = !q;
    if (c === ";" && !q) { parts.push(cur); cur = ""; } else cur += c;
  }
  if (q) return { changes: [], errors: ["a quote is never closed"] };
  parts.push(cur);
  const changes = [], errors = [];
  for (const p of parts.map((x) => x.trim()).filter(Boolean)) {
    let m;
    if ((m = p.match(/^([+-])\s*([A-Za-z][\w-]{0,40})$/))) changes.push({ op: m[1] === "+" ? "show" : "hide", id: m[2] });
    else if ((m = p.match(/^([A-Za-z][\w-]{0,40})\.text\s*=\s*"((?:[^"\\]|\\.)*)"$/))) changes.push({ op: "text", id: m[1], value: m[2].replace(/\\(.)/g, "$1") });
    else if ((m = p.match(/^([A-Za-z][\w-]{0,40})\s*=\s*([a-z]+)$/)) && ANIM_STATES.includes(m[2])) changes.push({ op: "state", id: m[1], value: m[2] });
    else if (m) errors.push(`not a state: ${m[2]} (one of ${ANIM_STATES.join(", ")})`);
    else errors.push(`not a change: ${p}`);
  }
  return { changes, errors };
}

// Steps 1…N across the animation, in order: [{ scene, step (-1: the scene's own caption), caption }].
function animSteps(p) {
  const out = [];
  p.scenes.forEach((s, i) => {
    out.push({ scene: i, step: -1, caption: s.caption });
    s.steps.forEach((st, j) => out.push({ scene: i, step: j, caption: st.caption }));
  });
  return out;
}

// What step k shows: { scene, parts: Map id → { state?, text?, hidden? }, lit: Set of ids }. k = 0 is the first
// scene's baseline (as step 1, its caption). Step k is its scene's baseline with the start: changes, then every
// change of the scene's steps up to k (a state: line first puts every colour and text back to the baseline's).
function frameAt(p, k) {
  const steps = animSteps(p);
  if (!steps.length) return { scene: 0, parts: new Map(), lit: new Set() };
  const at = steps[Math.max(0, Math.min(steps.length, k) - 1)];
  const sc = p.scenes[at.scene], parts = new Map(), lit = new Set();
  const apply = (changes, light) => {
    for (const c of changes) {
      const st = parts.get(c.id) || {};
      if (c.op === "state") { if (c.value === "none") delete st.state; else st.state = c.value; }
      else if (c.op === "text") st.text = c.value;
      else st.hidden = c.op === "hide";
      parts.set(c.id, st);
      if (light) lit.add(c.id);
    }
  };
  apply(sc.start, false);
  // (a state: line resets colours and text to the baseline's, start: included, and keeps what is shown or hidden:
  // a build-up animation reveals its parts step by step, and a restatement must never make them vanish again)
  const startLook = sc.start.filter((c) => c.op !== "show" && c.op !== "hide");
  if (k >= 1) {
    for (let j = 0; j <= at.step; j++) {
      if (sc.steps[j].reset) {
        for (const st of parts.values()) { delete st.state; delete st.text; }
        apply(startLook, false);
      }
      apply(sc.steps[j].changes, j === at.step);
    }
    if (at.step >= 0) for (const m of String(sc.steps[at.step].caption).matchAll(/\[#([A-Za-z][\w-]{0,40})\]/g)) lit.add(m[1]);
  }
  for (const [id, st] of parts) if (!Object.keys(st).length) parts.delete(id);
  return { scene: at.scene, parts, lit };
}

// ---------------------------------------------------------------- the player
// A rendered answer holds only a placeholder (.anim-box[data-src]): finished answers are cached as HTML, so the
// player is built on the page (animOf, or the observer below as soon as a box lands), as Mermaid boxes are drawn.

const ANIM_COLOR = { visited: 1, done: 4, good: 2, bad: 0 };       // index into the theme's VIS_COLORS
const animPace = (caption) => Math.min(4000, 1200 + 40 * String(caption || "").length);
const animStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const animCaption = (c) => String(c || "").replace(/[ \t]?\[#(?:[A-Za-z][\w-]{0,40}|@\d{1,3})\]/g, "");    // (cues never show)

function animBox(src) {
  const d = document.createElement("div");
  d.className = "diagram anim-box";
  d.dataset.src = src;
  return d;
}

// (always the light palette: the stage stays pale at night, style.css)
function animColors(box) {
  for (const [st, i] of Object.entries(ANIM_COLOR)) box.style.setProperty(`--anim-${st}`, VIS_PALETTES.light[i]);
}

function animEl(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...kids);
  return e;
}

// A scene's baseline drawing, in its .anim-scene: live SVG (through inlineSvg's allowlist, as answers' drawings),
// or a Mermaid box that visuals.js's observer draws once it is on the page.
function animSceneView(s) {
  const el = animEl("div", { class: "anim-scene" });
  if (s.kind === "svg") {
    let svgSrc = svgFix(s.base);
    if (/url\(\s*['"]?#arrow['"]?\s*\)/.test(svgSrc) && !/\bid\s*=\s*["']arrow["']/.test(svgSrc)) svgSrc = svgSrc.replace(/^<svg\b[^>]*>/i, (m) => m + SVG_ARROW);
    const svg = inlineSvg(svgSrc);
    // (not .cue-svg: an answer's [#id] cues light its own drawings, never an animation's parts)
    if (svg) { svg.setAttribute("class", "anim-svg"); el.append(svg); }
    else { el.append(visNote("This drawing couldn't be shown.")); clientLog("anim", { error: "the baseline SVG couldn't be read", src: s.base }); }
  } else {
    const m = animEl("div", { class: "mermaid-box" });
    m.dataset.src = s.base;
    m.textContent = "Drawing the diagram…";
    el.append(m);
  }
  return el;
}
// id → its elements in a scene's view (svg ids carry their drawing's tsvgN- prefix; Mermaid nodes are flowchart-<id>-n)
function animPartsOf(view) {
  const map = new Map(), add = (id, el) => { if (!map.has(id)) map.set(id, []); map.get(id).push(el); };
  view.querySelectorAll("svg.anim-svg [id]").forEach((el) => { if (!el.closest("defs, marker")) add(el.id.replace(/^tsvg\d+-/, ""), el); });
  view.querySelectorAll(".mermaid-box g.node[id], .mermaid-box g.cluster[id]").forEach((el) => {
    const m = el.id.match(/^flowchart-(.+)-\d+$/);
    add(m ? m[1] : el.id, el);
  });
  return map;
}
const animTextOf = (el) => (el.localName === "text" ? el : el.querySelector(".nodeLabel, text"));
// A frame (frameAt) on a scene's view: every part back to its baseline look, then the frame's states, texts,
// hidden parts and lit parts. A part the drawing doesn't have is skipped (the player reports it).
function animApply(view, f) {
  const parts = animPartsOf(view);
  for (const els of parts.values()) for (const el of els) {
    el.classList.remove("anim-hide", "anim-on", ...ANIM_STATES.map((s) => `anim-s-${s}`));
    const t = animTextOf(el);
    if (t && t.__animText != null) t.textContent = t.__animText;
  }
  for (const [id, st] of f.parts) for (const el of parts.get(id) || []) {
    if (st.state) el.classList.add(`anim-s-${st.state}`);
    if (st.hidden) el.classList.add("anim-hide");
    const t = st.text != null && animTextOf(el);
    if (t) { if (t.__animText == null) t.__animText = t.textContent; t.textContent = st.text; }
  }
  for (const id of f.lit) for (const el of parts.get(id) || []) el.classList.add("anim-on");
}
// Resolves once every Mermaid scene in views has its diagram (or its source, after a failure): only then can a frame
// reach its parts. (Drawn by visuals.js's observer, or by the drawMermaid() asked for here once they're on the page.)
function animDrawn(views, box) {
  const waiting = () => views.some((v) => [...v.querySelectorAll(".mermaid-box")].some((m) => !m.querySelector("svg, pre")));
  if (!waiting()) return Promise.resolve();
  return new Promise((res) => {
    const again = () => {
      if (!box.isConnected) return setTimeout(again, 100);
      drawMermaid().then(() => (waiting() ? setTimeout(again, 60) : res()));
    };
    setTimeout(again, 0);
  });
}

// For print: each scene at its last step, with its captions as a numbered list under it. Returns { el, ready }:
// ready resolves when the frames are on (Mermaid scenes are drawn once el is on the page).
function animPrint(src) {
  const p = parseAnim(src), el = animEl("div", { class: "anim-printed" });
  if (!p.scenes.length) {
    const pre = animEl("pre");
    pre.textContent = src;
    el.append(pre);
    return { el, ready: Promise.resolve() };
  }
  animColors(el);
  if (p.title) el.append(animEl("p", { class: "anim-title" }, p.title));
  const steps = animSteps(p), views = [];
  p.scenes.forEach((s, i) => {
    const view = animSceneView(s);
    view.classList.add("on");
    views.push(view);
    const caps = steps.filter((st) => st.scene === i).map((st) => animEl("li", {}, animCaption(st.caption)));
    el.append(animEl("div", { class: "diagram anim-print" }, animEl("p", { class: "anim-title" }, s.name), view, animEl("ol", {}, ...caps)));
  });
  const last = (i) => steps.map((st, k) => (st.scene === i ? k + 1 : 0)).reduce((a, b) => Math.max(a, b), 0);
  const apply = () => views.forEach((v, i) => animApply(v, { ...frameAt(p, last(i)), lit: new Set() }));
  apply();
  return { el, ready: animDrawn(views, el).then(apply) };
}

// The player of an .anim-box, built on first use; null for a block with nothing to play (a still drawing, or
// nothing drawable: then it shows its source).
function animOf(box) {
  if (!box) return null;
  if (box.dataset.ready) return box.anim || null;
  box.dataset.ready = "1";
  const src = box.dataset.src || "", p = parseAnim(src);
  for (const e of p.errors) clientLog("anim", { error: e.error, line: e.line, src });
  if (!p.scenes.length) {
    const pre = animEl("pre");
    pre.textContent = src;
    box.replaceChildren(visNote("Couldn't draw this animation; here is its source."), pre);
    return null;
  }
  animColors(box);
  const steps = animSteps(p), N = steps.length, still = p.scenes.every((s) => !s.steps.length);
  const stage = animEl("div", { class: "anim-stage" });
  const views = p.scenes.map((s) => {
    const el = animSceneView(s);
    if (still && s.caption) el.append(animEl("p", { class: "anim-cap" }, animCaption(s.caption)));
    stage.append(el);
    return el;
  });
  const kids = [];
  if (p.title) kids.push(animEl("p", { class: "anim-title" }, p.title));
  if (p.key.length) kids.push(animEl("p", { class: "anim-key" }, ...p.key.map((k) => animEl("span", { class: `anim-k anim-s-${k.state}` }, animEl("i"), k.meaning))));
  kids.push(stage);
  box.replaceChildren(...kids);
  if (still) { stage.classList.add("anim-all"); views.forEach((v) => v.classList.add("on")); return null; }

  const cap = animEl("p", { class: "anim-cap", "aria-live": "polite" });
  const count = animEl("span", { class: "anim-count" });
  const btn = (label, text) => animEl("button", { type: "button", class: "key small", "aria-label": label, title: label }, text);
  const back = btn("Step back", "‹"), play = btn("Play", "▶"), fwd = btn("Step forward", "›");
  const range = animEl("input", { type: "range", min: "1", max: String(N), step: "1", "aria-label": "Step" });
  box.append(cap, animEl("div", { class: "anim-ctl" }, back, play, fwd, range, count));

  // Every change naming a part scene i's drawing doesn't have goes to the hub log, once (when the drawing is there).
  const check = (i) => {
    if (!views[i].querySelector("svg")) return;        // (no drawing: already reported)
    const have = animPartsOf(views[i]), s = p.scenes[i], missing = new Set();
    for (const c of [...s.start, ...s.steps.flatMap((st) => st.changes)]) if (!have.has(c.id)) missing.add(c.id);
    if (missing.size) clientLog("anim", { error: `no part called ${[...missing].join(", ")} in scene ${i + 1}`, src });
  };
  let at = N, timer = 0;
  const show = () => {
    const f = frameAt(p, at);
    views.forEach((v, i) => v.classList.toggle("on", i === f.scene));
    animApply(views[f.scene], f);
    cap.textContent = animCaption(steps[at - 1].caption);
    count.textContent = `Step ${at} / ${N}`;
    range.value = String(at);
    back.disabled = at <= 1;
    fwd.disabled = at >= N;
  };
  const setPlaying = (on) => {
    play.textContent = on ? "❚❚" : "▶";
    play.setAttribute("aria-label", on ? "Pause" : "Play");
    play.title = on ? "Pause" : "Play";
  };
  const api = {
    box, steps: N,
    get at() { return at; },
    get playing() { return !!timer; },
    go(k) { at = Math.max(1, Math.min(N, Math.round(k) || 1)); show(); },
    pause() { clearTimeout(timer); timer = 0; setPlaying(false); },
    // From where it is (from the start when asked, or when it rests on its last step) to the end, a step at a time.
    play({ from0 = false } = {}) {
      api.pause();
      if (from0 || at >= N) api.go(1);
      setPlaying(true);
      const tick = () => {
        timer = setTimeout(() => {
          if (!box.isConnected) { api.pause(); return; }
          api.go(at + 1);
          if (at >= N) api.pause(); else tick();
        }, animPace(steps[at - 1].caption));
      };
      tick();
    },
    end() { api.pause(); api.go(N); },
    ready: Promise.resolve(),
  };
  const touch = () => { if (window.onAnimTouch) window.onAnimTouch(box); };
  back.onclick = () => { touch(); api.pause(); api.go(at - 1); };
  fwd.onclick = () => { touch(); api.pause(); api.go(at + 1); };
  play.onclick = () => { touch(); if (timer) api.pause(); else api.play(); };
  range.oninput = () => { touch(); api.pause(); api.go(+range.value); };
  box.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.stopPropagation();                 // the slides' ←/→ stay out of it
    if (e.target === range) return;      // (the slider steps itself)
    e.preventDefault();
    touch();
    api.pause();
    api.go(at + (e.key === "ArrowLeft" ? -1 : 1));
  });
  box.anim = api;
  show();
  p.scenes.forEach((s, i) => { if (s.kind === "svg") check(i); });
  // Mermaid scenes are drawn later (visuals.js's observer): the frame goes on again once they are.
  if (views.some((v) => v.querySelector(".mermaid-box"))) {
    api.ready = animDrawn(views, box).then(() => {
      show();
      p.scenes.forEach((s, i) => { if (s.kind === "mermaid") check(i); });
    });
  }
  return api;
}

// ---------------------------------------------------------------- built as it is written
// While its block is still streaming in (a Text-mode answer), the animation is built in front of the student: each
// scene's SVG baseline goes up a part at a time as its elements close (svgStream, app.js: pen-drawn through got), a
// Mermaid baseline once it is complete, and each step shows as soon as its line is whole, held to the reading pace.
// feed(body so far: the block after its opening fence line); finish() stops it and returns the step it got to, for
// the real player (animOf) that takes its place once the block is complete.
function animLive(got) {
  const box = animEl("div", { class: "diagram anim-box anim-live" });
  box.dataset.ready = "1";            // (built here, not a placeholder: the observer leaves it alone)
  animColors(box);
  const head = animEl("div"), stage = animEl("div", { class: "anim-stage" }), wait = visNote("Drawing the animation…");
  const cap = animEl("p", { class: "anim-cap", "aria-live": "polite" }), count = animEl("span", { class: "anim-count" });
  box.append(head, stage, wait, cap, animEl("div", { class: "anim-ctl" }, count));
  const streams = [], views = [];
  let p = null, steps = [], shown = 0, ready = 0, timer = 0, headKey = "", parts = 0, done = false;
  const show = (k) => {
    shown = k;
    const f = frameAt(p, k);
    views.forEach((v, i) => v && v.classList.toggle("on", i === f.scene));
    if (views[f.scene]) animApply(views[f.scene], f);
    cap.textContent = animCaption(steps[k - 1].caption);
    count.textContent = `Step ${k} / …`;
  };
  // One step at a time, each held for its caption's reading time (under reduced motion: straight to the newest).
  const advance = () => {
    if (done || timer || shown >= ready) return;
    if (animStill()) { show(ready); return; }
    show(shown + 1);
    timer = setTimeout(() => { timer = 0; advance(); }, animPace(steps[shown - 1].caption));
  };
  const feed = (body) => {
    if (done) return;
    const whole = body.slice(0, body.lastIndexOf("\n") + 1);
    p = parseAnim(whole);
    const key = JSON.stringify([p.title, p.key]);
    if (key !== headKey) {
      headKey = key;
      head.replaceChildren(...(p.title ? [animEl("p", { class: "anim-title" }, p.title)] : []),
        ...(p.key.length ? [animEl("p", { class: "anim-key" }, ...p.key.map((k) => animEl("span", { class: `anim-k anim-s-${k.state}` }, animEl("i"), k.meaning)))] : []));
    }
    // Each scene's baseline as written so far (its last line may be half there), and whether it is complete.
    const raw = [];
    let cur = null;
    for (const line of body.split("\n")) {
      const m = line.trim().match(/^(title|key|scene|start|step|state):/);
      if (m && m[1] === "scene") { cur = { text: [], whole: false }; raw.push(cur); }
      else if (m && cur) cur.whole = true;
      else if (cur && !cur.whole) cur.text.push(line);
    }
    const put = (n) => { parts++; got(n); };
    raw.forEach((r, i) => {
      // (p.scenes lines up with raw: only the last scene can still be without a drawing, and parseAnim drops it)
      const src = r.text.join("\n").trim(), sc = p.scenes[i];
      if (views[i]) { if (streams[i] && !streams[i].off) streams[i].feed(src, put); return; }     // more of its parts
      if (!src) return;
      if (/^<svg[\s>]/i.test(src)) {
        const s = streams[i] || (streams[i] = svgStream());
        if (s.feed(src, put)) {
          s.root.setAttribute("class", "anim-svg");      // (an animation's own parts, not the answer's cue parts)
          views[i] = animEl("div", { class: "anim-scene" }, s.root);
        } else if (s.off && r.whole && sc) views[i] = animSceneView(sc);     // (can't go up a part at a time: whole)
      } else if (r.whole && sc) views[i] = animSceneView(sc);                // Mermaid: once its source is complete
      if (!views[i]) return;
      stage.append(views[i]);
      wait.remove();
      if (!shown && i === 0) views[i].classList.add("on");        // (the first scene shows as it is drawn)
    });
    // The steps whose lines are whole, in scenes whose baseline is complete and up.
    steps = animSteps(p);
    ready = 0;
    while (ready < steps.length && raw[steps[ready].scene] && raw[steps[ready].scene].whole && views[steps[ready].scene]) ready++;
    advance();
  };
  return { box, feed, get count() { return parts; }, finish() { done = true; clearTimeout(timer); timer = 0; return shown; } };
}

// Build any player as soon as its box lands on the page (answers, reloaded chats, the print view).
new MutationObserver(() => {
  document.querySelectorAll(".anim-box:not([data-ready])").forEach((b) => { if (b.isConnected) animOf(b); });
}).observe(document.documentElement, { childList: true, subtree: true });
