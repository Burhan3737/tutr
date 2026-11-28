// Yellow Room: the world's objects, drawn from the app's own data. A course is a wafer, each lecture deck a die
// coloured by how much of it has been seen (the thin-film colours engineers read wafers by); reviews due today are ink
// dots; the slide sits in a keyline with four alignment marks. None of the fab's words reach the screen.
// Plain script, loaded before app.js. Everything here is presentation: no requests, no state.
"use strict";

const YR = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------------------------------------------------------------- icons (1.5 px scribed lines, square caps, chamfers)
  const ICON = {
    lots: '<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 4.5h14M3 10h14M3 15.5h9"/><path d="M14.5 13.5l2 2-2 2"/></svg>',
    search: '<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><path d="M9 1.8v2.4M9 13.8v2.4M1.8 9h2.4M13.8 9h2.4M13 13l5 5"/></svg>',
    more: '<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 8v4M10 8v4M16 8v4"/></svg>',
    close: '<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>',
    prev: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" aria-hidden="true"><path d="M11.5 3.5L6 9l5.5 5.5"/></svg>',
    next: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" aria-hidden="true"><path d="M6.5 3.5L12 9l-5.5 5.5"/></svg>',
    camera: '<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M2.5 6.5h3.5l1.5-2h5l1.5 2h3.5v9.5h-15z"/><circle cx="10" cy="11" r="3.2"/><path d="M10 7.8l1.4 3.2M13.2 11l-3.2 1.4M10 14.2L8.6 11M6.8 11l3.2-1.4"/></svg>',
    mic: '<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><rect x="7.5" y="2.5" width="5" height="9" rx="2.5"/><path d="M4.5 9.5a5.5 5.5 0 0011 0M10 15v2.5M7 17.5h6"/></svg>',
    open: '<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M12 3.5h4.5v13H12M3.5 10h9M7 6.5L3.5 10 7 13.5"/></svg>',
    caret: '<svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true"><path d="M4 2.5L7.5 6 4 9.5"/></svg>',
    check: '<svg viewBox="0 0 14 12" width="14" height="12" aria-hidden="true"><path d="M1 6l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    print: '<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 7V2.5h9V7M5.5 14H3V7.5h14V14h-2.5M5.5 11.5h9v6h-9z"/></svg>',
  };
  // An element made from an icon's markup (for buttons that keep their own words as their name).
  function ico(name, cls = "") {
    const t = document.createElement("template");
    t.innerHTML = ICON[name];
    const el = t.content.firstElementChild;
    if (cls) el.classList.add(...cls.split(" "));
    return el;
  }

  // ---------------------------------------------------------------- the slide's alignment marks
  // A registration cross with an open centre, a 4 px box, and a vernier scale on the two outer arms; one per corner.
  function marks() {
    return ["tl", "tr", "bl", "br"].map((c) => {
      const fx = c[1] === "l" ? 1 : -1, fy = c[0] === "t" ? 1 : -1;
      return `<span class="amark ${c}" aria-hidden="true"><svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-linecap="butt">`
        + `<g transform="translate(13 13) scale(${fx} ${fy})"><path d="M0-12v8M0 4v8M-12 0h8M4 0h8" stroke-width="1.1"/>`
        + '<rect x="-2" y="-2" width="4" height="4" stroke-width="1"/>'
        + '<path d="M-11-3v-2.5M-9-3v-1.5M-7-3v-2.5M-5-3v-1.5M-3-11h-2.5M-3-9h-1.5M-3-7h-2.5M-3-5h-1.5" stroke-width=".9"/></g></svg></span>';
    }).join("");
  }
  // The marks converge from 8 px out when a deck opens ("aligned"); on each later step they tick 2 px inward and back.
  // The slide image is never touched. LOCK_PX = 0 keeps the tick to deck loads only.
  const LOCK_PX = 2;
  const DIRS = { tl: [-1, -1], tr: [1, -1], bl: [-1, 1], br: [1, 1] };
  function moveMarks(root, kind) {
    if (!root || reduced()) return;
    for (const m of root.querySelectorAll(":scope > .amark")) {
      const [dx, dy] = DIRS[[...m.classList].find((k) => DIRS[k])] || [0, 0];
      if (kind === "align") {
        m.animate([{ translate: `${dx * 8}px ${dy * 8}px` }, { translate: "0 0" }], { duration: 160, easing: "cubic-bezier(.3,0,0,1)" });
      } else if (LOCK_PX) {
        m.animate([{ translate: "0 0" }, { translate: `${-dx * LOCK_PX}px ${-dy * LOCK_PX}px` }, { translate: "0 0" }],
          { duration: 180, easing: "cubic-bezier(.3,0,0,1)" });
      }
    }
  }

  // ---------------------------------------------------------------- the field map: one square per slide
  function fieldMap(n, seen, here) {
    // Up to 40 slides: 9 px squares, ceil(√1.7n) columns (4 → 2 × 2, 40 → 8 × 5); a long deck packs smaller squares
    // so the map stays inside the lip; past 160 slides the counter alone says where you are.
    const dense = n > 40;
    const cols = dense ? Math.min(20, Math.ceil(Math.sqrt(n * 3))) : Math.max(2, Math.min(10, Math.ceil(Math.sqrt(n * 1.7))));
    const box = document.createElement("span");
    box.className = "fieldmap" + (dense ? " dense" : "");
    box.setAttribute("aria-hidden", "true");
    box.hidden = n > 160 || n < 1;
    box.style.gridTemplateColumns = `repeat(${cols}, ${dense ? 6 : 9}px)`;
    for (let i = 1; i <= n; i++) {
      const sq = document.createElement("i");
      sq.className = i === here ? "here" : seen.has(i) ? "seen" : "";
      box.append(sq);
    }
    return box;
  }
  function markField(box, seen, here) {
    if (!box) return;
    [...box.children].forEach((sq, i) => { sq.className = i + 1 === here ? "here" : seen.has(i + 1) ? "seen" : ""; });
  }

  // ---------------------------------------------------------------- thin-film colour
  const OXIDE = [[0, [154, 161, 168]], [0.001, [196, 168, 128]], [0.2, [150, 104, 66]], [0.36, [113, 64, 122]], [0.5, [48, 82, 163]],
    [0.66, [92, 148, 204]], [0.8, [182, 201, 156]], [0.92, [220, 198, 126]], [1, [217, 168, 58]]];
  function oxide(f) {
    if (!(f > 0)) return "rgb(154,161,168)";
    for (let i = 1; i < OXIDE.length; i++) {
      const [a, ca] = OXIDE[i - 1], [b, cb] = OXIDE[i];
      if (f <= b) { const t = (f - a) / (b - a || 1); return `rgb(${ca.map((v, j) => Math.round(v + (cb[j] - v) * t)).join(",")})`; }
    }
    return "rgb(217,168,58)";
  }
  // Ink or white on a die, whichever reads (≥ 4.6:1 on every stop).
  function textOn(rgb) {
    const [r, g, b] = rgb.match(/\d+/g).map(Number);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.55 ? "#1E150C" : "#FFFFFF";
  }
  // The share of a deck seen: the counts when known (seen), else what its state says.
  const share = (d) => (d.seen != null && d.slides ? Math.min(1, d.seen / d.slides)
    : d.state === "read" || d.state === "solved" ? 1 : d.state === "started" ? 0.5 : 0);
  const STATE = { new: "Not started", started: "Started", read: "Read · solve one to finish", solved: "Solved" };

  // ---------------------------------------------------------------- the die-fitting layout
  // The largest dies of a given aspect that fit n whole dies inside the wafer's usable circle (nearest the centre first),
  // then read in rows. Memoised: a wafer is laid out the same way every time it is drawn.
  const LAYOUTS = new Map();
  function layout(n, R, aspect = 1.42, gap = 7, edge = 0.085) {
    const key = `${n} ${R} ${aspect} ${gap} ${edge}`;
    if (LAYOUTS.has(key)) return LAYOUTS.get(key);
    let out = { w: 0, h: 0, pos: [], pitch: [60, 42] };
    const r = R * (1 - edge);
    if (n) {
      search: for (let w = R; w > 3; w -= 0.5) {
        const h = w / aspect, px = w + gap, py = h + gap;
        for (const [ox, oy] of [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]]) {
          const pos = [];
          const cols = Math.ceil((2 * r) / px) + 2, rows = Math.ceil((2 * r) / py) + 2;
          for (let j = -rows; j <= rows; j++) for (let i = -cols; i <= cols; i++) {
            const cx = (i + ox) * px, cy = (j + oy) * py;
            const fx = Math.abs(cx) + w / 2, fy = Math.abs(cy) + h / 2;
            if (fx * fx + fy * fy <= r * r) pos.push({ cx, cy, i: i + ox, j: j + oy });
          }
          if (pos.length >= n) {
            pos.sort((a, b) => (a.cx ** 2 + a.cy ** 2) - (b.cx ** 2 + b.cy ** 2));
            out = { w, h, pos: pos.slice(0, n).sort((a, b) => a.cy - b.cy || a.cx - b.cx), pitch: [px, py] };
            break search;
          }
        }
      }
    }
    LAYOUTS.set(key, out);
    if (LAYOUTS.size > 40) LAYOUTS.delete(LAYOUTS.keys().next().value);
    return out;
  }

  // ---------------------------------------------------------------- the wafer (hero, course page, reviews)
  function inkDotSVG(cx, cy, r) {
    return `<g class="ink" aria-hidden="true"><circle cx="${cx}" cy="${cy + 0.8}" r="${r}" fill="rgba(0,0,0,.35)"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#17110B"/>`
      + `<ellipse cx="${cx - r * 0.32}" cy="${cy - r * 0.38}" rx="${r * 0.32}" ry="${r * 0.2}" fill="rgba(255,255,255,.8)"/></g>`;
  }
  const corners = (x0, y0, x1, y1, l = 9) => [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]
    .map(([x, y, dx, dy]) => `<path d="M${x + dx * l},${y}H${x}V${y + dy * l}"/>`).join("");
  let seq = 0;
  // dies: [{ tag, title, slides, seen?, state, last, due, quiz, lit }]. opts: { size, course, bracket (the test's name,
  // or ""), link (dies are links to the deck at its last slide), subs (the seen/total line) }. Returns SVG markup.
  function waferSVG(dies, { size = 470, course = "", bracket = "", link = true, subs = true } = {}) {
    const R = size / 2, L = layout(dies.length, R, 1.42, Math.max(5, size / 70));
    const { w, h } = L, id = `yrw${++seq}`;
    const out = [`<svg class="wafer-svg" viewBox="${-R} ${-R} ${size} ${size}" width="${size}" height="${size}"${link ? ' role="group" aria-label="The course&#39;s decks"' : ' aria-hidden="true"'}>`,
      `<defs><linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/>`
      + `<stop offset=".45" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>`
      + `<clipPath id="${id}c"><circle r="${R - 2}"/></clipPath></defs>`];
    // the scribe grid across the whole disc, in step with the dies
    const [px, py] = L.pitch, g = [];
    const ox = L.pos.length ? L.pos[0].cx - Math.round(L.pos[0].cx / px) * px : 0;
    const oy = L.pos.length ? L.pos[0].cy - Math.round(L.pos[0].cy / py) * py : 0;
    for (let x = -R + (((ox + w / 2 + (px - w) / 2) % px) + px) % px; x < R; x += px) g.push(`M${x.toFixed(1)},${-R}V${R}`);
    for (let y = -R + (((oy + h / 2 + (py - h) / 2) % py) + py) % py; y < R; y += py) g.push(`M${-R},${y.toFixed(1)}H${R}`);
    out.push(`<g clip-path="url(#${id}c)" aria-hidden="true"><path d="${g.join("")}" stroke="rgba(255,255,255,.28)" stroke-width="1" fill="none"/>`
      + `<path d="${g.join("")}" stroke="rgba(0,0,0,.10)" stroke-width="1" fill="none" transform="translate(1,1)"/></g>`);
    const showTags = w >= 46, short = dies.length > 24;
    L.pos.forEach((p, k) => {
      const d = dies[k], f = share(d), col = oxide(f), ink = textOn(col);
      const x = +(p.cx - w / 2).toFixed(2), y = +(p.cy - h / 2).toFixed(2);
      const seen = d.seen != null ? d.seen : null;
      const label = `${d.tag}, ${d.title}: ${seen != null ? `${seen} of ${d.slides} slides seen, ` : ""}${(STATE[d.state] || d.state).toLowerCase()}`
        + (d.due ? `, ${d.due} due today` : "");
      out.push(link ? `<a class="die" data-tag="${esc(d.tag)}" href="#c=${encodeURIComponent(course)}&amp;d=${encodeURIComponent(d.tag)}&amp;s=${d.last || 1}" aria-label="${esc(label)}">`
        : `<g class="die" data-tag="${esc(d.tag)}">`);
      out.push(`<g class="die-face"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" fill="${col}"/>`
        + `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" fill="url(#${id}s)"/>`
        + `<rect class="die-edge" x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" rx="1.5" fill="none" stroke="rgba(0,0,0,.28)"/></g>`);
      if (showTags) {
        out.push(`<text class="die-tag" x="${x + 8}" y="${y + 19}" fill="${ink}" aria-hidden="true">${esc(short ? d.tag.slice(0, 5) : d.tag)}</text>`);
        if (subs && !short && h >= 44 && seen != null) out.push(`<text class="die-sub" x="${x + 8}" y="${y + 37}" fill="${ink}" opacity=".86" aria-hidden="true">${seen}/${d.slides}</text>`);
      }
      if (d.state === "solved") {
        out.push(`<g class="pass" aria-hidden="true"><path d="M${x + w - 19},${y + h - 13}l4,4 8,-9" fill="none" stroke="${ink}" stroke-width="2"/>`
          + `<path d="M${x + w - 19},${y + h - 12.2}l4,4 8,-9" fill="none" stroke="${ink === "#FFFFFF" ? "rgba(0,0,0,.4)" : "rgba(255,255,255,.55)"}" stroke-width="1" transform="translate(0,1.4)"/></g>`);
      }
      for (let i = 0; i < Math.min(3, d.due || 0); i++) out.push(inkDotSVG(x + w - 10 - i * 13, y + 11, Math.max(4, Math.min(6.5, w / 15))));
      if (d.lit) out.push(`<g class="die-lit" aria-hidden="true">${corners(x - 5, y - 5, x + w + 5, y + h + 5)}</g>`);
      out.push(link ? "</a>" : "</g>");
    });
    // the next test's scope: a dashed bracket round the covered dies' cells, with a tab carrying its name
    const covered = new Set(L.pos.map((p, k) => (dies[k] && dies[k].quiz ? `${p.i},${p.j}` : null)).filter(Boolean));
    if (covered.size && bracket) {
      const segs = [], hx = px / 2, hy = py / 2;
      L.pos.forEach((p, k) => {
        if (!dies[k].quiz) return;
        const has = (di, dj) => covered.has(`${p.i + di},${p.j + dj}`);
        const x0 = p.cx - hx + 1.5, x1 = p.cx + hx - 1.5, y0 = p.cy - hy + 1.5, y1 = p.cy + hy - 1.5;
        if (!has(0, -1)) segs.push(`M${x0},${y0}H${x1}`);
        if (!has(0, 1)) segs.push(`M${x0},${y1}H${x1}`);
        if (!has(-1, 0)) segs.push(`M${x0},${y0}V${y1}`);
        if (!has(1, 0)) segs.push(`M${x1},${y0}V${y1}`);
      });
      out.push(`<path class="qbracket" aria-hidden="true" d="${segs.join("")}"/>`);
      const taken = new Set(L.pos.map((p) => `${p.i},${p.j}`));
      const cand = L.pos.filter((p, k) => dies[k].quiz).sort((a, b) => a.cy - b.cy || a.cx - b.cx);
      const top = cand.find((p) => !taken.has(`${p.i},${p.j - 1}`)) || cand[0];
      const tw = Math.min(bracket.length * 7.6 + 18, px * 2);
      out.push(`<g class="qtab" aria-hidden="true" transform="translate(${top.cx - px / 2 + 1.5},${top.cy - py / 2 - 1})"><rect x="0" y="-21" width="${tw}" height="21" rx="2"/>`
        + `<text x="9" y="-6">${esc(bracket)}</text></g>`);
    }
    out.push("</svg>");
    return out.join("");
  }

  // The wafer on its vacuum chuck. An element: .chuck > .wafer-hero > svg.
  function chuck(dies, opts) {
    const size = opts.size || 470;
    const el = document.createElement("div");
    el.className = "chuck";
    el.style.setProperty("--d", `${size}px`);
    el.innerHTML = `<div class="wafer-hero" style="--d:${size}px">${dies.length || opts.bare ? waferSVG(dies, opts) : ""}</div>`;
    return el;
  }
  // The wafer's size in a column: the chuck (46 px rim) fits the width it has.
  const fitSize = (want, room) => Math.max(160, Math.floor(Math.min(want, room - 46)));

  // ---------------------------------------------------------------- the small wafer inside a course link
  // Its dies ARE the state dots: one titled die per lecture deck with more than one slide, nothing else titled inside.
  function waferMini(decks, size = 76) {
    const ds = decks.filter((d) => d.slides > 1);
    const solved = ds.filter((d) => d.state === "solved").length;
    const box = document.createElement("span");
    box.className = "dots wafer-mini";
    box.title = `${solved} of ${ds.length} decks solved`;
    box.setAttribute("aria-label", box.title);
    box.style.width = box.style.height = `${size}px`;
    const R = size / 2, L = layout(ds.length, R, 1.3, 2.5, 0.1);
    L.pos.forEach((p, k) => {
      const d = ds[k];
      const s = document.createElement("span");
      s.className = `dot die ${d.state}`;
      s.title = `${d.tag}: ${d.state}`;
      s.style.cssText = `left:${(R + p.cx - L.w / 2).toFixed(1)}px;top:${(R + p.cy - L.h / 2).toFixed(1)}px;width:${L.w.toFixed(1)}px;height:${L.h.toFixed(1)}px;background:${oxide(share(d))}`;
      if (d.due) { const i = document.createElement("i"); i.className = "mini-ink"; s.append(i); }
      box.append(s);
    });
    return box;
  }

  // ---------------------------------------------------------------- drawing parts: the brackets round the beam
  // Four hairline corners round the union of the parts named now (.cue-on), per drawing, 7 px outside; none while no
  // part is lit. Never animated: they appear with the colour.
  function bracketCues(root) {
    if (!root) return;
    root.querySelectorAll("g.cue-brackets").forEach((g) => g.remove());
    if (!root.classList.contains("cueing")) return;
    root.querySelectorAll("svg.cue-svg").forEach((svg) => {
      const on = [...svg.querySelectorAll(".cue-on")].filter((el) => !el.parentElement.closest(".cue-on"));
      if (!on.length) return;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const el of on) {
        let b;
        try { b = el.getBBox(); } catch { continue; }
        if (!b.width && !b.height) continue;
        x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height);
      }
      if (!isFinite(x0)) return;
      const g = document.createElementNS(NS, "g");
      g.setAttribute("class", "cue-brackets");
      g.setAttribute("aria-hidden", "true");
      g.innerHTML = corners(x0 - 7, y0 - 7, x1 + 7, y1 + 7);
      svg.append(g);
    });
  }

  // The beam: a part just drawn is written top to bottom by a raster (160 ms, linear); a part named before it is drawn
  // waits, hidden, and is written when it appears. Skipped under reduced motion (parts appear whole).
  const BEAMED = new WeakSet();
  function beam(node, k = 0) {
    if (reduced()) return { did: false, left: 0 };
    if (BEAMED.has(node)) return { did: false, left: 0 };
    if (node.closest && node.closest(".cue-hide")) return { did: false, left: 1 };
    BEAMED.add(node);
    if (node.localName === "defs" || node.localName === "g" && node.classList.contains("cue-brackets")) return { did: false, left: 0 };
    try {
      // (the box reaches 6 px past the part, so a stroke or a flat line is written too, not cut at its edge)
      node.animate([{ clipPath: "inset(-6px -6px calc(100% + 6px) -6px)" }, { clipPath: "inset(-6px -6px -6px -6px)" }],
        { duration: 160, delay: Math.min(k, 8) * 60, easing: "linear", fill: "backwards" });
    } catch { /* not animatable: it is simply there */ }
    return { did: true, left: 0 };
  }

  return { icon: ICON, ico, marks, moveMarks, fieldMap, markField, oxide, textOn, share, layout, waferSVG, chuck, fitSize,
    waferMini, inkDotSVG, bracketCues, beam, STATE, esc };
})();
