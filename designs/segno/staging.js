// SEGNO's staging of an answer: drawing parts that enter whole on the beat and leave a cue note in the margin, the
// phrase slur over the sentence being said, and the underlay: the line being heard, set under the slide.
// Uses app.js's cueParts() at run time (it is loaded after this file). A namespace, so nothing collides.
"use strict";

const Staging = (() => {
  const BEAT16 = 156;                     // a sixteenth note at ♩ = 96
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const qa = (s, r) => [...r.querySelectorAll(s)];

  // ---------------------------------------------------------------- the beat clock and entries
  // t0: the moment the answer's first text arrived; an entry lands on the next sixteenth after it.
  function clock(root) { if (root && !root.__t0) root.__t0 = performance.now(); }
  function toBeat(root) {
    const now = performance.now(), t0 = (root && root.__t0) || now;
    return Math.max(0, t0 + Math.ceil((now - t0) / BEAT16) * BEAT16 - now);
  }
  // A part's hidden state. Hiding is at once; while the answer is being built, showing waits for the next beat and
  // then the part enters whole (an opacity fade, no draw-on). Reduced motion: at once.
  function setHidden(el, hide, root, building) {
    if (hide) {
      if (el.__entry) { clearTimeout(el.__entry); el.__entry = 0; }
      el.classList.add("cue-hide");
      return;
    }
    if (!el.classList.contains("cue-hide") || el.__entry) return;
    if (!building || reduced()) { el.classList.remove("cue-hide"); return; }
    el.__entry = setTimeout(() => {
      el.__entry = 0;
      if (!el.classList.contains("cue-hide")) return;
      el.classList.remove("cue-hide");
      el.classList.add("entering");
      setTimeout(() => el.classList.remove("entering"), 120);
      cueNotes(root);
    }, toBeat(root));
  }

  // ---------------------------------------------------------------- cue notes
  // The order the text first names the parts in: the paragraphs carrying cues, in reading order.
  function mentionOrder(root) {
    const ids = [];
    for (const el of qa("[data-cues]", root)) for (const id of el.dataset.cues.split(" ")) if (id && !ids.includes(id)) ids.push(id);
    if (root.cue && root.cue.named) for (const id of root.cue.named) if (!ids.includes(id) && root.cue.shown && root.cue.shown.has(id)) ids.push(id);
    return ids;
  }
  // A part's anchor, in client coordinates: a line's first point, a circle's or ellipse's centre, otherwise the
  // top-left of its box.
  function anchor(el) {
    try {
      const tag = el.localName;
      if ((tag === "line" || tag === "circle" || tag === "ellipse") && el.getScreenCTM) {
        const m = el.getScreenCTM(), svg = el.ownerSVGElement;
        if (m && svg) {
          const p = svg.createSVGPoint();
          p.x = +el.getAttribute(tag === "line" ? "x1" : "cx") || 0;
          p.y = +el.getAttribute(tag === "line" ? "y1" : "cy") || 0;
          const q = p.matrixTransform(m);
          return { x: q.x, y: q.y };
        }
      }
    } catch { /* fall back to the box */ }
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top };
  }
  const visible = (el, fig) => !el.closest(".cue-hide") && fig.contains(el);
  // Engrave the cue notes of every drawing in an answer: a notehead and the part's number in the margin, at the
  // part's height, for each part shown; the parts lit now carry an accent and their notes turn accent.
  function cueNotes(root) {
    if (!root || !root.isConnected || typeof cueParts !== "function") return;
    const order = mentionOrder(root);
    for (const fig of qa(".diagram.svg-box, .mermaid-box", root)) {
      const { parts } = cueParts(fig);
      const notes = [], accents = [];
      if (order.length && parts.size) {
        const F = fig.getBoundingClientRect();
        if (F.width) for (const [id, els] of parts) {
          const n = order.indexOf(id) + 1;
          if (!n) continue;
          const shown = els.filter((e) => visible(e, fig));
          if (!shown.length) continue;
          const a = anchor(shown[0]), lit = els.some((e) => e.classList.contains("cue-on"));
          notes.push({ n, y: a.y - F.top, lit });
          if (lit) accents.push({ x: a.x - F.left, y: a.y - F.top });
        }
      }
      notes.sort((p, q) => p.y - q.y);
      for (let i = 1; i < notes.length; i++) if (notes[i].y < notes[i - 1].y + 20) notes[i].y = notes[i - 1].y + 20;
      const sig = notes.map((p) => `${p.n}:${Math.round(p.y)}:${p.lit ? 1 : 0}`).join(",") + "|" + accents.map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).join(";");
      let box = fig.querySelector(":scope > .cues");
      if (!notes.length) { box?.remove(); continue; }
      if (box && box.dataset.sig === sig) continue;
      if (!box) { box = document.createElement("span"); box.className = "cues"; box.setAttribute("aria-hidden", "true"); fig.append(box); }
      const had = new Set(qa(".cue", box).map((c) => c.dataset.n));
      box.dataset.sig = sig;
      box.replaceChildren(...notes.map((p) => {
        const c = document.createElement("span");
        c.className = `cue${p.lit ? " latest" : ""}${had.has(String(p.n)) || reduced() ? "" : " engrave"}`;
        c.dataset.n = String(p.n);
        c.style.top = `${Math.round(p.y)}px`;
        return c;
      }), ...accents.map((p) => {
        const m = document.createElement("span");
        m.className = "accent-mark";
        m.style.left = `${Math.round(p.x + 2)}px`;
        m.style.top = `${Math.round(p.y - 6)}px`;
        return m;
      }));
    }
  }

  // ---------------------------------------------------------------- the phrase slur
  const ROS = new WeakMap();
  function layerIn(root) {
    let l = root.querySelector(":scope > svg.slur-layer");
    if (!l) {
      l = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      l.setAttribute("class", "slur-layer");
      l.setAttribute("aria-hidden", "true");
      l.setAttribute("focusable", "false");
      root.append(l);
    }
    return l;
  }
  // Over the sentence being said in an answer (root: its .ans): one arc per line, or one over a block said whole.
  function slurUpdate(root) {
    if (!root || !root.isConnected) return;
    const spoken = qa(".spoken", root);
    const old = root.querySelector(":scope > svg.slur-layer");
    if (!spoken.length) { if (old) old.remove(); unwatch(root); return; }
    const layer = layerIn(root), L = root.getBoundingClientRect();
    const blocks = spoken.filter((el) => !el.classList.contains("snt") && !spoken.some((o) => o !== el && o.contains(el) && !o.classList.contains("snt")));
    let d = "";
    if (blocks.length) {
      const rs = blocks.map((b) => b.getBoundingClientRect()).filter((r) => r.width);
      if (rs.length) {
        const r = { left: Math.min(...rs.map((x) => x.left)), right: Math.max(...rs.map((x) => x.right)), top: Math.min(...rs.map((x) => x.top)) };
        d = Notation.blockSlur(r, L);
      }
    } else d = Notation.slurPath(spoken.flatMap((el) => [...el.getClientRects()]), L);
    if (layer.dataset.d !== d) {
      layer.dataset.d = d;
      layer.innerHTML = d ? `<path class="slur${reduced() ? "" : " fresh"}" d="${d}"/>` : "";
    }
    watch(root);
  }
  function watch(root) {
    if (ROS.has(root) || !window.ResizeObserver) return;
    const body = root.querySelector(".msg-a") || root;
    let w = body.clientWidth;
    const ro = new ResizeObserver(() => { if (body.clientWidth !== w) { w = body.clientWidth; const l = root.querySelector(":scope > svg.slur-layer"); if (l) l.dataset.d = ""; slurUpdate(root); } });
    ro.observe(body);
    ROS.set(root, ro);
  }
  function unwatch(root) { const ro = ROS.get(root); if (ro) { ro.disconnect(); ROS.delete(root); } }
  function slurClearAll() { qa("svg.slur-layer", document).forEach((l) => { const r = l.parentElement; l.remove(); if (r) unwatch(r); }); }

  // ---------------------------------------------------------------- the underlay
  // Under the slide, while an answer of the open course is read aloud: the line being heard, set like words under a
  // vocal line, with its own slur; or a spoken-only line ("spoken only · not in the text"). aria-hidden: it repeats the
  // thread. Cloned buttons become spans, ids and the sentence marks go, so nothing is named or counted twice.
  let shownOnce = false;
  function cleanClone(nodes) {
    const box = document.createElement("span");
    nodes.forEach((n, i) => { if (i) box.append(" "); box.append(n.cloneNode(true)); });
    qa("button", box).forEach((b) => {
      const s = document.createElement("span");
      s.className = b.classList.contains("term") ? "ul-term" : b.classList.contains("cite") ? "ul-cite" : "ul-btn";
      s.append(...b.childNodes);
      b.replaceWith(s);
    });
    for (const e of [box, ...qa("*", box)]) {
      e.classList?.remove("snt", "spoken", "cue-on", "cue-part", "cue-hide");
      for (const a of [...e.attributes]) if (a.name === "id" || a.name.startsWith("data-") || a.name === "tabindex" || a.name === "role" || a.name === "title") e.removeAttribute(a.name);
    }
    qa(".spoiler", box).forEach((s) => s.classList.add("ul-hidden"));
    return box;
  }
  function underlayEl(root) {
    const ul = document.getElementById("underlay");
    if (!ul || !root || !root.isConnected || !root.closest("#thread")) return null;
    return ul;
  }
  // From a piece of speech that just started: whole (a block said as one line, or a spoken-only line): its words;
  // otherwise the sentence glowing in the answer.
  function underlayFromSpeech(root, text, whole) {
    const ul = underlayEl(root);
    if (!ul) return;
    let line, who = "the tutor, reading aloud";
    const spoken = qa(".snt.spoken", root).filter((el) => !el.closest(".diagram"));
    if (!whole && spoken.length) {
      const tops = spoken.filter((el) => !spoken.some((o) => o !== el && o.contains(el)));
      line = cleanClone(tops);
    } else {
      line = document.createElement("span");
      line.textContent = text;
      if (whole) who = "spoken only · not in the text";
    }
    line.className = "ul-line";
    const phrase = document.createElement("span");
    phrase.className = "phrase";
    phrase.append(line);
    const cap = document.createElement("span");
    cap.className = "who";
    cap.textContent = who;
    const wrap = document.createElement("span");
    wrap.className = `ul-in${reduced() ? "" : " fresh"}`;
    wrap.append(phrase, cap);
    const first = !ul.childElementCount;
    ul.replaceChildren(wrap);
    ul.classList.add("on");
    requestAnimationFrame(() => {
      if (!phrase.isConnected) return;
      const L = phrase.getBoundingClientRect(), d = Notation.slurPath([...line.getClientRects()], L, 4);
      phrase.insertAdjacentHTML("afterbegin", `<svg class="slur-layer" aria-hidden="true" focusable="false"><path class="slur" d="${d}"/></svg>`);
    });
    if (first && typeof fitSlide === "function") { shownOnce = true; requestAnimationFrame(() => fitSlide()); }
  }
  function underlayClear() {
    const ul = document.getElementById("underlay");
    if (!ul || !ul.childElementCount) return;
    ul.replaceChildren();
    ul.classList.remove("on");
    if (shownOnce && typeof fitSlide === "function") requestAnimationFrame(() => fitSlide());
    shownOnce = false;
  }

  return { clock, setHidden, cueNotes, slurs: { update: slurUpdate, clearAll: slurClearAll },
    underlay: { fromSpeech: underlayFromSpeech, clear: underlayClear }, reduced };
})();
