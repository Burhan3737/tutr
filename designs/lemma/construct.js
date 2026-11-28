// Lemma: construction. The tutor is the second geometer: every part of its drawing is ruled or swept in its own colour
// at construction weight, then inked by weight when its sentence names it (DESIGN.md §7.3). While it prepares an
// answer, its tool use is drawn as construction on the student's own course (§4.13); when the answer settles, the
// construction folds into the provenance figure: its citations located as points on their decks, tied to ∴ (§4.12).
// Everything uses the Web Animations API so it can be finished at once; under reduced motion nothing moves: each
// moment is its final frame. Construction only reads the cue classes (cue-part, cue-hide, cue-on): it never sets them.
"use strict";
(function () {
  const F = window.Figure;
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const still = () => reduced() || document.hidden;
  const EASE = "cubic-bezier(.3,0,.1,1)";
  const NS = "http://www.w3.org/2000/svg";
  const GEOM = new Set(["line", "polyline", "path", "rect", "polygon", "circle", "ellipse"]);
  const SKIP = "defs, marker, clipPath, mask, pattern, symbol, title, desc";
  const f1 = F.f1, esc = F.esc;
  const svgEl = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

  // ------------------------------------------------------------ drawings in answers
  const BUILT = new WeakSet();          // parts already constructed (or that never will be)
  const RUN = new Map();                // part -> { anims, instr, t0, root, paced }
  const lit = (el) => !!el.closest(".cue-on");
  const piecesOf = (node) => [node, ...node.querySelectorAll("*")].filter((el) => !el.closest(SKIP)
    && (GEOM.has(el.localName) || el.localName === "text" || el.localName === "use" || el.localName === "image"));
  const geomOf = (node) => [node, ...node.querySelectorAll("*")].filter((el) => GEOM.has(el.localName) && !el.closest(SKIP));
  const lengthOf = (el) => { try { const L = el.getTotalLength(); return L > 0 && Number.isFinite(L) ? L : 0; } catch { return 0; } };

  function done(el) {
    const r = RUN.get(el);
    if (!r) return;
    RUN.delete(el);
    r.root?.lmRun?.delete(el);
    for (const a of r.anims) { try { a.finish(); } catch { /* gone */ } }
    for (const i of r.instr) i.remove();
    if (r.paced || lit(el)) ink(el);
  }
  // Ink: construction weight to the part's own weight (CSS transitions it over 220 ms); fills, dashes and arrowheads appear.
  function ink(el) {
    const r = RUN.get(el);
    if (r) { RUN.delete(el); r.root?.lmRun?.delete(el); for (const a of r.anims) { try { a.finish(); } catch { /* gone */ } } for (const i of r.instr) i.remove(); }
    el.classList.remove("lm-con", "lm-filled");
  }
  const inkAll = (node) => { if (node) for (const el of [node, ...node.querySelectorAll(".lm-con")]) if (el.classList?.contains("lm-con")) ink(el); };

  // An instrument (a pivot, a radius line) exists only while it acts: shown at the stroke's start, erased after (400 ms).
  // It is drawn at the drawing's root (never inside a part, whose cue classes it must not share), in the part's own
  // coordinates.
  function instrument(el, make, delay, dur) {
    const svg = el.ownerSVGElement;
    let m = null;
    try { const a = svg && svg.getScreenCTM(), b = el.getScreenCTM(); if (a && b) m = a.inverse().multiply(b); } catch { m = null; }
    if (!m) return null;
    const wrap = svgEl("g", { class: "lm-instr", transform: `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})` });
    make(wrap);
    svg.append(wrap);
    const total = delay + dur + 400, a = delay / total, b = (delay + dur) / total;
    const anim = wrap.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: a }, { opacity: 1, offset: Math.min(b, a + 0.001) }, { opacity: 1, offset: b }, { opacity: 0, offset: 1 }],
      { duration: total, fill: "both" });
    anim.finished.then(() => wrap.remove(), () => wrap.remove());
    return wrap;
  }

  // Construct one piece: rule a stroke from its start (pivot at the start), sweep a circle from 12 o'clock (pivot at the
  // centre, a turning radius), set text. Filled shapes are outlined in their fill colour; the fill is the ink.
  function build(el, root, delay, paced) {
    const tag = el.localName, rec = { anims: [], instr: [], t0: performance.now() + delay, root, paced };
    if (tag === "text" || tag === "use" || tag === "image") {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay, easing: "linear", fill: "backwards" });
      return;
    }
    const cs = getComputedStyle(el), stroked = cs.stroke && cs.stroke !== "none", filled = cs.fill && cs.fill !== "none" && +cs.fillOpacity !== 0;
    if (filled && !stroked) { el.style.setProperty("--lm-fill", cs.fill); el.classList.add("lm-filled", "lm-fillonly"); }
    el.classList.add("lm-con");
    const L = +el.getAttribute("pathLength") || lengthOf(el);      // (a pathLength rescales the dashes)
    if (!L) {          // (no geometry to rule: it is set)
      rec.anims.push(el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay, easing: "linear", fill: "backwards" }));
    } else if (tag === "circle" || tag === "ellipse") {
      const dur = 360, cx = +el.getAttribute(tag === "circle" ? "cx" : "cx") || 0, cy = +el.getAttribute("cy") || 0;
      const r = tag === "circle" ? +el.getAttribute("r") || 0 : +el.getAttribute("ry") || 0;
      const turn = tag === "circle" && !el.hasAttribute("transform");
      if (turn) { el.style.transformBox = "fill-box"; el.style.transformOrigin = "center"; }
      const k = turn ? { transform: "rotate(-90deg)" } : {};
      rec.anims.push(el.animate([{ ...k, strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { ...k, strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }],
        { duration: dur, delay, easing: EASE, fill: "backwards" }));
      const ins = instrument(el, (g) => {
        const rad = svgEl("line", { class: "lm-radius", x1: cx, y1: cy, x2: cx, y2: cy - r - 9 });
        rad.style.transformBox = "fill-box"; rad.style.transformOrigin = "50% 100%";
        g.append(rad, svgEl("circle", { class: "lm-pivot", cx, cy, r: 2.6 }));
        rad.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], { duration: dur, delay, easing: EASE, fill: "both" });
      }, delay, dur);
      if (ins) rec.instr.push(ins);
    } else {
      const dur = L > 4000 ? 320 : Math.min(320, 240 + (80 * L) / 1000);
      rec.anims.push(el.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }],
        { duration: dur, delay, easing: EASE, fill: "backwards" }));
      let p = null;
      try { p = el.getPointAtLength(0); } catch { /* none */ }
      const ins = p && instrument(el, (g) => g.append(svgEl("circle", { class: "lm-pivot", cx: f1(p.x), cy: f1(p.y), r: 3.4 })), delay, dur);
      if (ins) rec.instr.push(ins);
    }
    RUN.set(el, rec);
    (root.lmRun || (root.lmRun = new Set())).add(el);
    Promise.all(rec.anims.map((a) => a.finished)).then(() => { if (RUN.get(el) === rec) done(el); }, () => {});
  }

  // Parts that went up while the answer is written (answerView's got): each is constructed once it is first in view (not
  // hidden by a cue). Returns the parts still waiting. paced: Voice (constructed, then inked at once).
  function pump(list, root, paced = false) {
    if (!root || !root.isConnected) return list;
    const left = [], now = performance.now();
    for (const node of list) {
      let waits = false;
      for (const el of piecesOf(node)) {
        if (BUILT.has(el)) continue;
        if (el.closest(".cue-hide")) { waits = true; continue; }
        BUILT.add(el);
        if (still()) continue;                       // (appears at its ink weight)
        const next = root.lmNext || 0, delay = Math.min(480, Math.max(0, next - now));
        root.lmNext = now + delay + 60;
        build(el, root, delay, paced);
      }
      if (waits) left.push(node);
    }
    return left;
  }
  // Mark parts as final without constructing them (an answer drawn whole, not live).
  const settle = (node) => { for (const el of piecesOf(node)) BUILT.add(el); };

  // After the cue classes change (applyCues): the parts the latest sentence names ink and are held heavier (CSS). The
  // catch-up rule: no part more than ~300 ms behind its cue.
  function cueChanged(root) {
    if (!root || !root.lmRun) return;
    const running = [...root.lmRun].filter((el) => RUN.has(el));
    const oldest = Math.min(...running.map((el) => RUN.get(el).t0));
    if (running.length > 2 || (running.length && performance.now() - oldest > 300)) running.forEach(done);
    for (const on of root.querySelectorAll(".cue-on")) for (const el of geomOf(on)) if (el.classList.contains("lm-con") && !RUN.has(el)) ink(el);
  }
  // Settle: every construction finished, every part inked, the instruments erased (no part is ever erased).
  function finishAll(root) {
    if (!root) return;
    for (const el of [...(root.lmRun || [])]) done(el);
    root.querySelectorAll(".lm-con").forEach((el) => el.classList.remove("lm-con", "lm-filled"));
    root.querySelectorAll(".lm-instr").forEach((el) => el.remove());
    root.querySelectorAll("svg.lm-building").forEach((el) => el.classList.remove("lm-building"));
  }
  // A Mermaid diagram once drawn: node shapes ruled, edges ruled from their source, labels set; arrowheads at the end.
  function mermaid(root) {
    if (!root) return;
    for (const svg of root.querySelectorAll(".mermaid-box svg")) {
      if (BUILT.has(svg)) continue;
      BUILT.add(svg);
      if (still()) continue;
      svg.classList.add("lm-building");
      const shapes = [...svg.querySelectorAll(".node :is(rect, circle, ellipse, polygon, path), .cluster rect, .edgePaths path, path.flowchart-link")];
      const labels = [...svg.querySelectorAll(".edgeLabel, .nodeLabel, .label, foreignObject, text")];
      const step = Math.min(60, 900 / Math.max(1, shapes.length));
      const anims = [];
      shapes.forEach((el, i) => {
        const L = lengthOf(el);
        if (!L) return;
        anims.push(el.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }],
          { duration: 280, delay: i * step, easing: EASE, fill: "backwards" }));
      });
      const after = shapes.length * step + 120;
      labels.forEach((el) => anims.push(el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: after, easing: "linear", fill: "backwards" })));
      Promise.all(anims.map((a) => a.finished)).finally(() => svg.classList.remove("lm-building"));
    }
  }
  // A plot once its block is complete: the curves ruled in order, the frame and labels set.
  function plot(fig) {
    const svg = fig && fig.querySelector("svg.plot");
    if (!svg || BUILT.has(svg)) return;
    BUILT.add(svg);
    if (still()) return;
    [...svg.querySelectorAll("g path")].forEach((el, i) => {
      const L = lengthOf(el);
      if (L) el.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }],
        { duration: 320, delay: 120 + i * 60, easing: EASE, fill: "backwards" });
    });
    svg.querySelectorAll("text, rect, .plot-grid").forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "linear", fill: "backwards" }));
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) for (const el of [...RUN.keys()]) done(el); });

  // ------------------------------------------------------------ the wait: construction on the student's own course
  const norm = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const RX = {
    read: /^Reading the (.+?) slides$/,
    search: /^Searching the course for [“"](.*)[”"]$/,
    book: /^Looking in (.+)$/,
    web: /^Searching the web: (.*)$/,
    notes: /^Reading your class notes$/,
    photo: /^Looking at your photo$/,
    fetch: /^Reading ([a-z0-9-]+(?:\.[a-z0-9-]+)+)$/i,
  };
  // opts: { course (the course summary), deck ({ tag, slides, state }), n, search(q) → Promise<hits> }
  function wait(opts) {
    const course = opts.course || {}, deck = opts.deck || {}, n = Math.max(1, opts.n || 1);
    const cov = F.covered(course), all = F.lectureDecks(course).concat(course.practice || []);
    const findDeck = (tag) => all.find((d) => d.tag === tag) || (deck.tag === tag ? deck : null);
    const W = 380, H = 160, TW = cov.length ? 262 : 0;
    const el = document.createElement("div");
    el.className = "lm-wait";
    el.setAttribute("aria-hidden", "true");
    const figBox = document.createElement("div");
    figBox.className = "fig";
    const list = document.createElement("ol");
    el.append(figBox, list);
    let geo = null;
    const thm = cov.length ? F.exam(cov, { w: TW, h: H, pad: 30, ticks: false, labels: true, vertexArcs: false, cur: { deck: deck.tag, n }, overlay: (g) => { geo = g; return ""; } }) : "";
    figBox.innerHTML = `<svg class="lmfig wait-fig" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${thm ? thm.replace("<svg ", `<svg x="0" y="0" `) : ""}<g class="free"></g><g class="ov"></g></svg>`;
    const root = figBox.firstElementChild, gFree = root.querySelector(".free"), gOv = root.querySelector(".ov");
    const free = new Map();          // tag -> { at(t), P, Q }
    const addFree = (d) => {
      if (!d || free.has(d.tag) || free.size >= 3) return free.get(d.tag) || null;
      const i = free.size, x0 = (TW ? TW + 22 : 150) + i * 40, L = F.freeLemma({ ...d, seen: F.seenOf(d) }, x0, H - 18, 76, { label: true });
      gFree.insertAdjacentHTML("beforeend", L.svg);
      free.set(d.tag, L);
      return L;
    };
    const inTheorem = (tag) => !!(geo && geo.has(tag));
    // the point of slide k (frac along it) of a deck, on the theorem or on its free lemma
    const pointOf = (tag, k, frac = 0.5) => {
      if (inTheorem(tag)) return geo.slidePoint(tag, k, frac);
      const d = findDeck(tag), L = d && addFree(d);
      if (!L) return null;
      const t = Math.min(1, Math.max(0, (k - 1 + frac) / Math.max(1, d.slides)));
      return L.at(t);
    };
    const centre = () => (geo ? geo.mid : { x: TW ? TW / 2 : 150, y: H / 2 });
    const add = (html) => { gOv.insertAdjacentHTML("beforeend", html); return [...gOv.children].slice(-1)[0]; };
    // the asked slide, located
    const asked = pointOf(deck.tag, Math.min(n, deck.slides || n));
    if (asked) add(F.arcCross(asked.p.x, asked.p.y, 7));
    const anims = [];
    const finishNow = () => { while (anims.length) { const a = anims.pop(); try { a.finish(); } catch { /* gone */ } } };
    const ruleIn = (node, delay = 0, dur = 240) => {
      if (still() || !node.animate) return;
      const L = lengthOf(node);
      if (!L) return anims.push(node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay, fill: "backwards" }));
      anims.push(node.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }], { duration: dur, delay, easing: EASE, fill: "backwards" }));
    };
    const setIn = (node, delay = 0) => { if (!still() && node.animate) anims.push(node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay, easing: "linear", fill: "backwards" })); };
    const said = { read: [], search: [], book: [], web: false, notes: false, photo: false };
    let rays = 0;
    const ray = (label, toEdge = false) => {
      const c = centre(), i = rays++;
      const bx = geo ? geo.bbox.x1 : TW || 200, by = geo ? geo.bbox.y0 : 20;
      const ex = toEdge ? W - 4 : Math.min(W - 70, bx + 40), ey = Math.max(10, by + 6 + i * 22);
      const line = add(`<path class="ray" d="M${f1(c.x)},${f1(c.y)} L${f1(ex)},${f1(ey)}"/>`);
      ruleIn(line, 0, 240);
      let head;
      if (toEdge) {
        const a = Math.atan2(ey - c.y, ex - c.x), s = 6;
        head = add(`<path class="arrowhead" d="M${f1(ex - s * Math.cos(a - 0.45))},${f1(ey - s * Math.sin(a - 0.45))} L${f1(ex)},${f1(ey)} L${f1(ex - s * Math.cos(a + 0.45))},${f1(ey - s * Math.sin(a + 0.45))}"/>`);
      } else head = add(`<circle class="pivot" cx="${f1(ex)}" cy="${f1(ey)}" r="3.4"/>`);
      setIn(head, 220);
      const lab = add(`<text class="ptlab" x="${f1(toEdge ? ex - 4 : ex + 8)}" y="${f1(ey - 7)}" text-anchor="${toEdge ? "end" : "start"}">${esc(F.short(label, 28))}</text>`);
      setIn(lab, 240);
    };
    const walk = (tag) => {
      const d = findDeck(tag);
      if (!d || !d.slides) return;
      const k1 = d.slides, per = Math.min(120, 2000 / k1);
      let last = null;
      for (let k = 1; k <= k1; k++) {
        const a = pointOf(tag, k, 0), b = pointOf(tag, k, 1);
        if (!a || !b) return;
        const mx = (a.p.x + b.p.x) / 2, my = (a.p.y + b.p.y) / 2, h = Math.min(9, Math.hypot(b.p.x - a.p.x, b.p.y - a.p.y) * 0.5);
        const hop = add(`<path class="mark hop" d="M${f1(a.p.x)},${f1(a.p.y)} Q${f1(mx + a.n.x * h)},${f1(my + a.n.y * h)} ${f1(b.p.x)},${f1(b.p.y)}"/>`);
        ruleIn(hop, (k - 1) * per, per);
        last = b;
      }
      if (last) {         // the divider rests on the last boundary (inside the figure, clear of the labels)
        const x = last.p.x - last.n.x * 16, y = last.p.y - last.n.y * 16, s = 1.4;
        const g = add(`<g class="wait-divider" transform="translate(${f1(x - 11 * s)},${f1(y - 13 * s)}) scale(${s})"><path d="M11 4 L4 22 M11 4 L18 22" fill="none" stroke="var(--ink)" stroke-width="1.1" stroke-linecap="round"/><circle cx="11" cy="3.4" r="2" fill="var(--sheet)" stroke="var(--ink)" stroke-width=".9"/></g>`);
        setIn(g, k1 * per);
      }
    };
    const sweep = (q) => {
      const c = centre(), R = geo ? 0.85 * Math.max(geo.bbox.x1 - geo.bbox.x0, geo.bbox.y1 - geo.bbox.y0) / 2 + 8 : 60;
      const a0 = -Math.PI / 2, a1 = a0 + 1.7 * Math.PI;
      const p0 = { x: c.x + R * Math.cos(a0), y: c.y + R * Math.sin(a0) }, p1 = { x: c.x + R * Math.cos(a1), y: c.y + R * Math.sin(a1) };
      const arc = add(`<path class="sweep" d="M${f1(p0.x)},${f1(p0.y)} A${f1(R)},${f1(R)} 0 1 1 ${f1(p1.x)},${f1(p1.y)}"/>`);
      ruleIn(arc, 0, 360);
      const lab = add(`<text class="hitlab" x="${f1(p0.x + 8)}" y="${f1(p0.y - 5)}" text-anchor="start"></text>`);
      const entry = { q, hits: null };
      said.search.push(entry);
      if (!opts.search || !q.trim()) return;
      opts.search(q).then((hits) => {
        const mine = (hits || []).filter((x) => x.course === course.id);
        entry.hits = mine.length;
        if (api.sum) api.sum.lastElementChild.textContent = api.summary();
        if (!el.isConnected) return;
        lab.textContent = `${mine.length} hit${mine.length === 1 ? "" : "s"}`;
        setIn(lab, 0);
        const seen = new Set();
        mine.slice(0, 24).forEach((x, i) => {
          const key = `${x.deck}/${x.slide}`;
          if (seen.has(key)) return;
          seen.add(key);
          const p = pointOf(x.deck, x.slide);
          if (!p) return;
          const m = add(F.arcCross(p.p.x, p.p.y, 6));
          setIn(m, 360 + i * 40);
        });
      }, () => {});
    };
    const api = {
      el,
      // A status line: one construction (the previous one finishes at once), and a step.
      step(status) {
        const t = String(status || "").replace(/…$/, "").trim();
        if (!t) return;
        finishNow();
        let m;
        if ((m = RX.read.exec(t))) {
          const want = norm(m[1]), d = all.find((x) => norm(x.tag) === want) || (norm(deck.tag) === want ? deck : null);
          if (d) { walk(d.tag); if (!said.read.includes(d.tag)) said.read.push(d.tag); }
        } else if ((m = RX.search.exec(t))) sweep(m[1]);
        else if ((m = RX.book.exec(t))) { ray(m[1]); said.book.push(m[1]); }
        else if ((m = RX.web.exec(t))) { ray(`web: ${m[1]}`, true); said.web = true; }
        else if (RX.notes.test(t)) { ray("your notes"); said.notes = true; }
        else if (RX.photo.test(t)) { ray("your photo"); said.photo = true; }
        else if ((m = RX.fetch.exec(t))) { ray(`web: ${m[1]}`, true); said.web = true; }
        [...list.children].forEach((li) => li.classList.remove("now"));
        const li = document.createElement("li");
        li.className = "now";
        li.innerHTML = `<span class="n">${list.children.length + 1}</span><span>${esc(t)}</span>`;
        list.append(li);
      },
      summary() {
        const parts = [];
        const decks = said.read.length ? said.read : deck.tag ? [`${deck.tag}${n && deck.slides ? ` s${Math.min(n, deck.slides)}` : ""}`] : [];
        if (decks.length) parts.push(`Constructed from ${decks.join(", ")}`);
        for (const s of said.search) parts.push(`searched “${s.q}”${s.hits != null ? `, ${s.hits} hit${s.hits === 1 ? "" : "s"}` : ""}`);
        for (const b of said.book) parts.push(b);
        if (said.notes) parts.push("your notes");
        if (said.photo) parts.push("your photo");
        if (said.web) parts.push("the web");
        return parts.join(" · ");
      },
      // First text: the block folds (240 ms) into one line above the answer.
      fold(before) {
        if (api.sum || !el.isConnected) return api.sum;
        finishNow();
        const sum = document.createElement("div");
        sum.className = "lm-sum";
        sum.setAttribute("aria-hidden", "true");
        sum.innerHTML = `<span class="sign">∵</span><span>${esc(api.summary())}</span>`;
        api.sum = sum;
        if (before && before.parentNode) before.before(sum);
        if (still() || !el.animate) { el.remove(); return sum; }
        const h = el.offsetHeight;
        el.animate([{ height: `${h}px`, opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 240, easing: EASE, fill: "forwards" }).finished.then(() => el.remove(), () => el.remove());
        return sum;
      },
      remove() { api.gone = true; finishNow(); el.remove(); api.sum?.remove(); },
      // (the thread was drawn again: back after the question, before its answer)
      place(into, beforeEl) { if (api.sum) into.insertBefore(api.sum, beforeEl || null); else if (el.isConnected || !api.sum) into.append(el); },
    };
    return api;
  }

  // ------------------------------------------------------------ provenance: ∵ the answer's sources, located
  // Only what the saved answer holds: its citations [TAG sN] (or ranges: the first slide) of this course's decks, and its
  // web links. null when there are neither.
  function provenance(text, course, opts = {}) {
    const decks = F.lectureDecks(course).concat((course && course.practice) || []);
    const tags = decks.map((d) => d.tag).sort((a, b) => b.length - a.length);
    const src = String(text || "").replace(/```[\s\S]*?(```|$)|`[^`\n]+`/g, " ");
    const cites = [], seen = new Set();
    if (tags.length) {
      const re = new RegExp(`\\[(${tags.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")}) s(\\d+)([^\\]]*)\\]`, "g");
      for (const m of src.matchAll(re)) {
        const key = `${m[1]}\u0000${m[2]}`;
        if (seen.has(key)) continue;
        seen.add(key);
        cites.push([m[1], +m[2]]);
      }
    }
    const web = [];
    for (const m of src.matchAll(/\bhttps?:\/\/(?:www\.)?([a-z0-9.-]+\.[a-z]{2,})/gi)) if (!web.includes(m[1].toLowerCase())) web.push(m[1].toLowerCase());
    if (!cites.length && !web.length) return null;
    const W = 320, H = 100, ax = W - 40, ay = 30;
    const order = [...new Set(cites.map((c) => c[0]))].slice(0, web.length ? 3 : 4);
    let svg = "";
    const pts = [];
    order.forEach((t, i) => {
      const d = decks.find((x) => x.tag === t);
      if (!d) return;
      const full = { ...d, state: d.state === "solved" ? "solved" : "read", seen: Array.from({ length: d.slides }, (_, k) => k + 1) };
      const L = F.freeLemma(full, 52 + i * 66, H - 14, 78, { label: false, ticks: true });
      svg += `<g class="pv-deck">${L.svg}<text class="tag" x="${f1(L.P.x - 6)}" y="${f1(L.P.y + 2)}" text-anchor="end" style="font-size:12.5px">${esc(t)}</text></g>`;
      for (const [tt, k] of cites) if (tt === t && k >= 1 && k <= d.slides) { const r = L.at((k - 0.5) / d.slides); pts.push({ x: r.p.x, y: r.p.y, k }); }
    });
    const ties = pts.map((p) => `<path class="aux-dash pv-tie" d="M${f1(p.x)},${f1(p.y)} L${ax},${ay}"/>`).join("");
    const points = pts.map((p) => `<g class="pv-pt"><circle class="cite-pt" cx="${f1(p.x)}" cy="${f1(p.y)}" r="4.6"/><circle class="cite-c" cx="${f1(p.x)}" cy="${f1(p.y)}" r="1.4"/><text class="hitlab" x="${f1(p.x + 9)}" y="${f1(p.y + 4)}">s${p.k}</text></g>`).join("");
    const webs = web.slice(0, 3).map((w, i) => {
      const ex = W + 26, ey = ay - 14 - i * 12, a = Math.atan2(ey - ay, ex - ax), s = 6;
      return `<path class="ray pv-web" d="M${ax},${ay} L${f1(ex)},${f1(ey)}"/><path class="arrowhead pv-web" d="M${f1(ex - s * Math.cos(a - 0.45))},${f1(ey - s * Math.sin(a - 0.45))} L${f1(ex)},${f1(ey)} L${f1(ex - s * Math.cos(a + 0.45))},${f1(ey - s * Math.sin(a + 0.45))}"/>`;
    }).join("");
    const fig = `<svg class="lmfig" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" focusable="false">${svg}${ties}${points}<circle class="ans-pt" cx="${ax}" cy="${ay}" r="3.2"/><text class="ans-sign" x="${ax + 9}" y="${ay + 5}">∴</text><text class="ptlab" x="${ax - 8}" y="${ay - 11}" text-anchor="end">this answer</text>${webs}</svg>`;
    const box = document.createElement("div");
    box.className = "lm-prov";
    box.innerHTML = `<span class="sign-col" aria-hidden="true"><span class="sign">∵</span><span class="sign-word">because</span></span>${fig}<div class="cap"></div>`;
    const cap = box.querySelector(".cap");
    cites.forEach(([t, k], i) => {
      if (i) cap.append(" · ");
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = `${t} s${k}`;
      b.setAttribute("aria-label", `Source: ${t} slide ${k}`);
      b.addEventListener("click", () => opts.open && opts.open(t, k));
      cap.append(b);
    });
    if (web.length) cap.append(`${cites.length ? " · " : ""}the web (${web.slice(0, 3).join(", ")})`);
    cap.append(cites.length ? ". Each point opens its slide." : ".");
    if (opts.motion && !still()) {        // drawn once, constructed over 400 ms, when the live answer settles
      const s = box.querySelector("svg");
      s.querySelectorAll(".pv-deck path.proof, .pv-deck path.con, .pv-deck path.stated").forEach((p) => {
        const L = lengthOf(p);
        if (L) p.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }], { duration: 240, easing: EASE, fill: "backwards" });
      });
      s.querySelectorAll(".pv-pt, .ans-pt, .ans-sign, .ptlab").forEach((p) => p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay: 200, fill: "backwards" }));
      s.querySelectorAll(".pv-tie, .pv-web").forEach((p) => {
        const L = lengthOf(p);
        if (L) p.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }], { duration: 240, delay: 160, easing: EASE, fill: "backwards" });
      });
    }
    return box;
  }

  window.Construct = { pump, settle, cueChanged, finishAll, inkAll, ink, mermaid, plot, wait, provenance };
})();
