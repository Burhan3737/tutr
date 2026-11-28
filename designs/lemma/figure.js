// Lemma: the figures. Every figure is computed from this student's data (DESIGN.md §4): the next exam is a cyclic
// figure whose sides are the decks it covers, each side's central angle in proportion to its slides, on a circle that
// is never drawn. Seen slides are ruled in construction blue, a solved deck is inked, a mistake due today is a
// vermilion gap, and two arcs cross where the student left off. Renderers return SVG strings (aria-hidden: the
// meaning is always in text nearby). Geometry from the design kit (kit/lemma.js: geometry, partition, lens, orient).
"use strict";
(function () {
  const TAU = Math.PI * 2;
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const lerp = (P, Q, t) => ({ x: P.x + (Q.x - P.x) * t, y: P.y + (Q.y - P.y) * t });
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EASE = "cubic-bezier(.3,0,.1,1)";

  // ------------------------------------------------------------ data
  const byLecture = (a, b) => (a.week ?? 0) - (b.week ?? 0) || (a.order ?? 0) - (b.order ?? 0) || String(a.tag).localeCompare(String(b.tag));
  // A course's lecture decks (never its practice decks), in lecture order.
  const lectureDecks = (c) => (c && c.topics ? c.topics.flatMap((t) => t.decks || []) : []).slice().sort(byLecture);
  // The decks the next exam covers: lecture decks whose week lies in next.weeks (the hub's own "covers" rule).
  function covered(c) {
    const w = c && c.next && c.next.weeks;
    if (!Array.isArray(w) || w.length < 2) return [];
    return lectureDecks(c).filter((d) => d.slides > 0 && d.week >= w[0] && d.week <= w[1]);
  }
  // The slide numbers seen: the exact list once /api/deck has answered (d.seen), else from the deck's state alone.
  function seenOf(d) {
    if (Array.isArray(d.seen)) return d.seen;
    if (d.state === "read" || d.state === "solved") return Array.from({ length: d.slides }, (_, i) => i + 1);
    return d.state === "started" ? [1] : [];
  }
  // "S&D-2 s4", "s2", "s2–s3": the first slide (and the last).
  function slideOf(s) {
    const m = String(s || "").match(/s(\d+)(?:\s*[–-]\s*s?(\d+))?/);
    return m ? [+m[1], +(m[2] || m[1])] : [1, 1];
  }
  const dueFor = (due, tag) => (due || []).filter((x) => x && x.deck === tag);

  // ------------------------------------------------------------ geometry
  // Split decks (in lecture order) into k consecutive groups, the largest group's slide total as small as possible.
  function partition(sizes, k) {
    const n = sizes.length, pre = [0];
    sizes.forEach((s) => pre.push(pre[pre.length - 1] + s));
    const best = Array.from({ length: k + 1 }, () => Array(n + 1).fill(Infinity));
    const cut = Array.from({ length: k + 1 }, () => Array(n + 1).fill(0));
    best[0][0] = 0;
    for (let j = 1; j <= k; j++) for (let i = 1; i <= n; i++) for (let p = j - 1; p < i; p++) {
      const v = Math.max(best[j - 1][p], pre[i] - pre[p]);
      if (v < best[j][i]) { best[j][i] = v; cut[j][i] = p; }
    }
    const groups = [];
    let i = n;
    for (let j = k; j > 0; j--) { const p = cut[j][i]; groups.unshift([p, i]); i = p; }
    return groups;
  }

  // Two decks: a lens of two arcs on one chord, each arc's length in proportion to its slides (the longer a half circle).
  function lens(decks) {
    const L = decks.map((d) => d.slides), Lmax = Math.max(...L), c = (2 * Lmax) / Math.PI;
    const phiFor = (len) => {
      let lo = 1e-6, hi = Math.PI;
      for (let k = 0; k < 100; k++) { const mid = (lo + hi) / 2; if (mid / (2 * Math.sin(mid / 2)) < len / c) lo = mid; else hi = mid; }
      return (lo + hi) / 2;
    };
    const P = { x: -c / 2, y: 0 }, Q = { x: c / 2, y: 0 };
    const t = (-28 * Math.PI) / 180, rot = (p) => ({ x: p.x * Math.cos(t) - p.y * Math.sin(t), y: p.x * Math.sin(t) + p.y * Math.cos(t) });
    const sides = decks.map((d, i) => {
      const phi = phiFor(d.slides), r = c / (2 * Math.sin(phi / 2)), h = r * Math.cos(phi / 2);
      const C = { x: 0, y: i === 0 ? h : -h }, S = i === 0 ? P : Q, E = i === 0 ? Q : P;
      const a0 = Math.atan2(S.y - C.y, S.x - C.x), a1 = Math.atan2(E.y - C.y, E.x - C.x);
      const norm = (v) => ((v % TAU) + TAU) % TAU, up = norm(a1 - a0), dn = norm(a0 - a1);
      const sweep = Math.abs(up - phi) < Math.abs(dn - phi) ? up : -dn;
      return { arc: { C, r, a0, sweep }, P: rot(S), Q: rot(E), segs: [{ tag: d.tag, slides: d.slides, s0: 0, s1: d.slides, a: 0, b: 1 }] };
    });
    return { kind: "lens", sides, rot, tilt: t };
  }

  // Turn the polygon so no side lies near horizontal, the first deck starting at the upper left (lecture order clockwise).
  function orient(g) {
    const dirDev = (P, Q, t) => { const a = Math.atan2(Q.y - P.y, Q.x - P.x) + t; const d = Math.abs(((a % Math.PI) + Math.PI) % Math.PI); return Math.min(d, Math.PI - d); };
    const cen = g.sides.reduce((s, x) => ({ x: s.x + x.P.x / g.sides.length, y: s.y + x.P.y / g.sides.length }), { x: 0, y: 0 });
    let best = null;
    for (let deg = 0; deg < 360; deg += 1) {
      const t = (deg * Math.PI) / 180, dev = Math.min(...g.sides.map((s) => dirDev(s.P, s.Q, t)));
      const v = g.sides[0].P, a0 = Math.atan2(v.y - cen.y, v.x - cen.x) + t;
      const want = (-125 * Math.PI) / 180, off = Math.abs(Math.atan2(Math.sin(a0 - want), Math.cos(a0 - want)));
      const score = Math.min(dev, 0.35) * 10 - off;
      if (!best || score > best.score) best = { t, score };
    }
    const rot = (p) => ({ x: p.x * Math.cos(best.t) - p.y * Math.sin(best.t), y: p.x * Math.sin(best.t) + p.y * Math.cos(best.t) });
    g.sides.forEach((s) => { s.P = rot(s.P); s.Q = rot(s.Q); });
    return g;
  }

  // The figure for these decks: { kind: segment | lens | polygon, sides: [{ P, Q, segs: [{ tag, s0, s1, a, b, bend }] }] }.
  function geometry0(decks) {
    const n = decks.length;
    if (!n) return null;
    const seg = (d, s0, s1, a, b) => ({ tag: d.tag, slides: d.slides, s0, s1, a, b });
    if (n === 1) {
      const d = decks[0], ang = (-32 * Math.PI) / 180;
      return { kind: "segment", sides: [{ P: { x: 0, y: 0 }, Q: { x: Math.cos(ang), y: Math.sin(ang) }, segs: [seg(d, 0, d.slides, 0, 1)] }] };
    }
    if (n === 2) return lens(decks);
    let groups = n > 8 ? partition(decks.map((d) => d.slides), 8).map(([p, q]) => decks.slice(p, q)) : decks.map((d) => [d]);
    let sides = groups.map((g) => {
      const len = g.reduce((s, d) => s + d.slides, 0);
      let at = 0;
      return { len, segs: g.map((d) => { const s = seg(d, 0, d.slides, at / len, (at + d.slides) / len); at += d.slides; return s; }) };
    });
    // A side over half the exam bends at its middle slide into two sides (at most 3 times, at most 8 sides).
    for (let guard = 0; guard < 3; guard++) {
      const tot = sides.reduce((s, x) => s + x.len, 0), m = sides.reduce((bi, x, i) => (x.len > sides[bi].len ? i : bi), 0);
      if (sides[m].len <= tot / 2 || sides.length >= 8) break;
      const sd = sides[m], half = sd.len / 2, A = [], B = [];
      let at = 0;
      for (const sg of sd.segs) {
        const span = sg.s1 - sg.s0, from = at, to = at + span;
        at = to;
        if (to <= half) A.push({ ...sg });
        else if (from >= half) B.push({ ...sg });
        else { const cutAt = sg.s0 + Math.round(half - from); A.push({ ...sg, s1: cutAt, bend: true }); B.push({ ...sg, s0: cutAt, bend: true }); }
      }
      const norm = (list) => {
        list = list.filter((x) => x.s1 > x.s0);
        const len = list.reduce((s, x) => s + (x.s1 - x.s0), 0);
        let a = 0;
        return { len, segs: list.map((x) => { const r = { ...x, a: a / len, b: (a + x.s1 - x.s0) / len }; a += x.s1 - x.s0; return r; }) };
      };
      const nA = norm(A), nB = norm(B);
      if (!nA.len || !nB.len) break;
      sides.splice(m, 1, nA, nB);
    }
    const tot = sides.reduce((s, x) => s + x.len, 0), R = 1, ang = sides.map((s) => (TAU * s.len) / tot);
    let phi = 0;
    const V = [];
    for (let i = 0; i < sides.length; i++) { V.push({ x: R * Math.cos(phi), y: R * Math.sin(phi) }); phi += ang[i]; }
    return orient({ kind: "polygon", R, sides: sides.map((s, i) => ({ P: V[i], Q: V[(i + 1) % V.length], segs: s.segs })) });
  }
  const GEO = new Map();        // the orientation search is the costly part: once per deck list
  function geometry(decks) {
    const key = decks.map((d) => `${d.tag}\u0001${d.slides}`).join("\u0002");
    if (!GEO.has(key)) {
      GEO.set(key, geometry0(decks));
      if (GEO.size > 40) GEO.delete(GEO.keys().next().value);
    }
    return GEO.get(key);
  }

  const rotV = (g, v) => { const t = g.tilt || 0; return { x: v.x * Math.cos(t) - v.y * Math.sin(t), y: v.x * Math.sin(t) + v.y * Math.cos(t) }; };
  // A point along a side (straight, or an arc of the lens) at fraction t, with its unit tangent and normal.
  function along(side, t, g) {
    if (side.arc) {
      const A = side.arc, th = A.a0 + t * A.sweep;
      const p = { x: A.C.x + A.r * Math.cos(th), y: A.C.y + A.r * Math.sin(th) };
      const s = Math.sign(A.sweep) || 1;
      return { p: g.rot(p), tan: rotV(g, { x: -Math.sin(th) * s, y: Math.cos(th) * s }), n: rotV(g, { x: Math.cos(th), y: Math.sin(th) }) };
    }
    const p = lerp(side.P, side.Q, t), dx = side.Q.x - side.P.x, dy = side.Q.y - side.P.y, L = Math.hypot(dx, dy) || 1;
    const tan = { x: dx / L, y: dy / L };
    return { p, tan, n: { x: -tan.y, y: tan.x } };
  }

  // ------------------------------------------------------------ marks
  function arcCross(x, y, r = 9, cls = "mark") {
    const arc = (cx, cy, a0, a1) => {
      const p0 = { x: cx + r * Math.cos(a0), y: cy + r * Math.sin(a0) }, p1 = { x: cx + r * Math.cos(a1), y: cy + r * Math.sin(a1) };
      return `M${f1(p0.x)},${f1(p0.y)} A${r},${r} 0 0 1 ${f1(p1.x)},${f1(p1.y)}`;
    };
    const k = 0.62;
    return `<path class="${cls}" d="${arc(x - r * Math.cos(-k), y - r * Math.sin(-k), -k - 0.75, -k + 0.75)} ${arc(x - r * Math.cos(Math.PI + k), y - r * Math.sin(Math.PI + k), Math.PI + k - 0.75, Math.PI + k + 0.75)}"/>`;
  }
  const short = (t, n = 20) => {
    t = String(t || "");
    if (t.length <= n + 2) return t;
    const cut = t.slice(0, n), sp = cut.search(/[\s:,]+\S*$/);
    return (sp > 6 ? cut.slice(0, sp) : cut).replace(/[\s:,]+$/, "") + "…";
  };

  // ------------------------------------------------------------ the exam figure
  // decks: [{ tag, slides, state, seen? }]. opts: { w, h, pad, due, resume, cur: { deck, n }, mini, labels, ticks, sub(d),
  // vertexArcs, states: { tag: "proof" | "con" | "stated" }, emph (a due item's id), cls, overlay(geo), underlay(geo) }
  function exam(decks, opts = {}) {
    decks = (decks || []).filter((d) => d && d.slides > 0);
    const g = geometry(decks);
    if (!g) return "";
    const byTag = new Map(decks.map((d) => [d.tag, { ...d, seen: seenOf(d) }]));
    const W = opts.w || 380, H = opts.h || 380, pad = opts.pad ?? 58, mini = !!opts.mini;
    const labelsOn = opts.labels !== false && !mini, ticksOn = opts.ticks !== false && !mini;
    const pts = [];
    for (const s of g.sides) for (let k = 0; k <= 24; k++) pts.push(along(s, k / 24, g).p);
    const minX = Math.min(...pts.map((p) => p.x)), maxX = Math.max(...pts.map((p) => p.x));
    const minY = Math.min(...pts.map((p) => p.y)), maxY = Math.max(...pts.map((p) => p.y));
    const sc = Math.min((W - 2 * pad) / (maxX - minX || 1), (H - 2 * pad) / (maxY - minY || 1));
    const ox = (W - (maxX - minX) * sc) / 2 - minX * sc, oy = (H - (maxY - minY) * sc) / 2 - minY * sc;
    const T = (p) => ({ x: p.x * sc + ox, y: p.y * sc + oy });
    const cen = T(pts.reduce((s, p) => ({ x: s.x + p.x / pts.length, y: s.y + p.y / pts.length }), { x: 0, y: 0 }));
    const mid = g.kind === "lens" ? T(g.rot({ x: 0, y: 0 })) : cen;
    const at = (s, t) => {
      const r = along(s, t, g), p = T(r.p);
      let n = { x: r.n.x, y: r.n.y };
      if (g.kind === "segment") { if (n.y > 0) n = { x: -n.x, y: -n.y }; }      // (a lone segment: outward is up)
      else if ((p.x - mid.x) * n.x + (p.y - mid.y) * n.y < 0) n = { x: -n.x, y: -n.y };
      return { p, tan: r.tan, n };
    };
    const poly = (s, t0, t1) => {
      const k = Math.max(2, Math.ceil(Math.abs(t1 - t0) * (s.arc ? 36 : 1)));
      const pp = [];
      for (let i = 0; i <= k; i++) pp.push(at(s, t0 + ((t1 - t0) * i) / k).p);
      return pp.map((p, i) => `${i ? "L" : "M"}${f1(p.x)},${f1(p.y)}`).join("");
    };
    const due = opts.due || [];
    const lines = [], ticks = [], labels = [], marks = [], verts = [];
    const style = (d, k) => (opts.states && opts.states[d.tag]) || (d.state === "solved" ? "proof" : d.seen.includes(k) ? "con" : "stated");
    const crowd = decks.length > 8;
    g.sides.forEach((s, si) => {
      for (const sg of s.segs) {
        const d = byTag.get(sg.tag) || { tag: sg.tag, slides: sg.slides, state: "new", seen: [] };
        const span = sg.s1 - sg.s0, w = (sg.b - sg.a) / span;
        const isCur = opts.cur && opts.cur.deck === d.tag;
        const gaps = mini ? [] : dueFor(due, d.tag).map((x) => ({ ...x, k: slideOf(x.slides)[0] })).filter((x) => x.k > sg.s0 && x.k <= sg.s1);
        let run = null;
        const flush = () => {
          if (run) lines.push(`<path class="${run.cls}" data-side="${si}" d="${poly(s, run.t0, run.t1)}"/>`);
          run = null;
        };
        for (let k = sg.s0 + 1; k <= sg.s1; k++) {
          const t0 = sg.a + (k - 1 - sg.s0) * w, t1 = sg.a + (k - sg.s0) * w;
          const cls = mini ? (isCur ? (d.state === "solved" ? "proof" : "con") : "mini") : style(d, k);
          const gp = gaps.find((x) => x.k === k);
          if (gp) {
            const A0 = at(s, t0).p, A1 = at(s, t1).p, len = Math.hypot(A1.x - A0.x, A1.y - A0.y);
            const m = (t0 + t1) / 2, hw = Math.min(0.42, 6 / Math.max(len, 1)) * (t1 - t0);
            if (run && run.cls === cls) run.t1 = m - hw; else { flush(); run = { cls, t0, t1: m - hw }; }
            flush();
            run = { cls, t0: m + hw, t1 };
            const A = at(s, m - hw), B = at(s, m + hw), M = at(s, m);
            const hint = gp.mistake === "Needed hints", em = opts.emph && gp.id === opts.emph ? " emph" : "", gid = esc(gp.id || "");
            if (hint) {
              const o = 7, a = at(s, t0 + (t1 - t0) * 0.12), b = at(s, t1 - (t1 - t0) * 0.12);
              marks.push(`<path class="scaf${em}" data-gap="${gid}" d="M${f1(a.p.x + a.n.x * o)},${f1(a.p.y + a.n.y * o)} L${f1(b.p.x + b.n.x * o)},${f1(b.p.y + b.n.y * o)} M${f1(a.p.x)},${f1(a.p.y)} L${f1(a.p.x + a.n.x * o)},${f1(a.p.y + a.n.y * o)} M${f1(b.p.x)},${f1(b.p.y)} L${f1(b.p.x + b.n.x * o)},${f1(b.p.y + b.n.y * o)}"/>`);
            } else {
              for (const E of [A, B]) marks.push(`<path class="gapbar${em}" data-gap="${gid}" d="M${f1(E.p.x - E.n.x * 4.5)},${f1(E.p.y - E.n.y * 4.5)} L${f1(E.p.x + E.n.x * 4.5)},${f1(E.p.y + E.n.y * 4.5)}"/>`);
            }
            // (the seal: an ink stroke across the break, shown only when a review closes the gap)
            marks.push(`<path class="seal" data-gap="${gid}" d="M${f1(A.p.x)},${f1(A.p.y)} L${f1(B.p.x)},${f1(B.p.y)}"/>`);
            if (labelsOn) {
              const o = 22, x = M.p.x + M.n.x * o, y = M.p.y + M.n.y * o;
              const anchor = M.n.x > 0.35 ? "start" : M.n.x < -0.35 ? "end" : "middle";
              labels.push(`<text class="${hint ? "scaflab" : "gaplab"}${em}" data-gap="${gid}" x="${f1(x)}" y="${f1(y + 4 + M.n.y * 6)}" text-anchor="${anchor}">${esc(hint ? "hints · " + short(gp.concept) : short(gp.concept))}</text>`);
            }
            continue;
          }
          if (run && run.cls === cls) run.t1 = t1; else { flush(); run = { cls, t0, t1 }; }
        }
        flush();
        if (ticksOn) {
          for (let k = sg.s0 + 1; k < sg.s1; k++) {
            const t = sg.a + (k - sg.s0) * w, r = at(s, t), major = d.slides > 10 && k % 5 === 0, L = major ? 9 : 6;
            ticks.push(`<path class="tick${d.state === "solved" ? " ink" : ""}${major ? " major" : ""}" d="M${f1(r.p.x)},${f1(r.p.y)} L${f1(r.p.x + r.n.x * L)},${f1(r.p.y + r.n.y * L)}"/>`);
          }
          if (sg.a > 0 && !sg.bend) { const r = at(s, sg.a); ticks.push(`<path class="tick ink joint" d="M${f1(r.p.x - r.n.x * 6)},${f1(r.p.y - r.n.y * 6)} L${f1(r.p.x + r.n.x * 8)},${f1(r.p.y + r.n.y * 8)}"/>`); }
        }
        if (labelsOn && !(sg.bend && sg.s0 > 0)) {
          let tm = (sg.a + sg.b) / 2;
          for (const gp of gaps) {
            const gm = sg.a + (gp.k - 0.5 - sg.s0) * w;
            if (Math.abs(gm - tm) < (sg.b - sg.a) * 0.24) tm = gm < tm ? Math.min(sg.b - 0.08, gm + (sg.b - sg.a) * 0.42) : Math.max(sg.a + 0.08, gm - (sg.b - sg.a) * 0.42);
          }
          const r = at(s, tm), o = 14, x = r.p.x + r.n.x * o, y = r.p.y + r.n.y * o;
          const anchor = r.n.x > 0.3 ? "start" : r.n.x < -0.3 ? "end" : "middle";
          const subText = opts.sub && !crowd ? opts.sub(d) : "";
          const sub = subText ? `<tspan class="tagsub" dx="6">${esc(subText)}</tspan>` : "";
          labels.push(`<text class="tag${isCur ? " cur" : ""}${crowd ? " crowd" : ""}" x="${f1(x)}" y="${f1(y + 5 + r.n.y * 5)}" text-anchor="${anchor}">${esc(d.tag)}${sub}</text>`);
        }
        if (opts.resume && opts.resume.deck === d.tag && !mini) {
          const k = opts.resume.slide;
          if (k > sg.s0 && k <= sg.s1) {
            const r = at(s, Math.min(sg.a + (k - sg.s0) * w, sg.b));
            marks.push(arcCross(r.p.x, r.p.y, 10));
            if (labelsOn) {
              const o = -20, x = r.p.x + r.n.x * o, y = r.p.y + r.n.y * o;
              const anchor = -r.n.x > 0.35 ? "start" : -r.n.x < -0.35 ? "end" : "middle";
              labels.push(`<text class="marklab" x="${f1(x)}" y="${f1(y + 4)}" text-anchor="${anchor}">left off</text>`);
            }
          }
        }
        if (mini && isCur) {
          const k = Math.min(Math.max(1, opts.cur.n), d.slides);
          if (k > sg.s0 && k <= sg.s1) {
            const r = at(s, sg.a + (k - 0.5 - sg.s0) * w);
            marks.push(`<circle class="pivot" cx="${f1(r.p.x)}" cy="${f1(r.p.y)}" r="2.6"/>`);
          }
        }
      }
      const P = at(s, 0).p;
      verts.push(`<circle class="vtx" cx="${f1(P.x)}" cy="${f1(P.y)}" r="${mini ? 1.4 : 2.4}"/>`);
    });
    if (g.kind === "polygon" && opts.vertexArcs !== false && !mini) {
      const C = T({ x: 0, y: 0 }), r = sc * (g.R || 1);
      for (const s of g.sides) {
        const P = at(s, 0).p, a = Math.atan2(P.y - C.y, P.x - C.x), da = Math.min(0.14, 15 / r);
        const p0 = { x: C.x + r * Math.cos(a - da), y: C.y + r * Math.sin(a - da) }, p1 = { x: C.x + r * Math.cos(a + da), y: C.y + r * Math.sin(a + da) };
        marks.push(`<path class="aux" d="M${f1(p0.x)},${f1(p0.y)} A${f1(r)},${f1(r)} 0 0 1 ${f1(p1.x)},${f1(p1.y)}"/>`);
      }
    }
    if (g.kind === "segment") { const Q = at(g.sides[0], 1).p; verts.push(`<circle class="vtx" cx="${f1(Q.x)}" cy="${f1(Q.y)}" r="${mini ? 1.4 : 2.4}"/>`); }
    // geo, for overlays: a slide's point on its side, the centre, the scale
    const slidePoint = (tag, k, frac = 0.5) => {
      for (const s of g.sides) for (const sg of s.segs) {
        if (sg.tag !== tag || k <= sg.s0 || k > sg.s1) continue;
        const w = (sg.b - sg.a) / (sg.s1 - sg.s0);
        return at(s, sg.a + (k - 1 + frac - sg.s0) * w);
      }
      return null;
    };
    const geo = { g, T, at, cen, mid, sc, W, H, slidePoint, has: (tag) => byTag.has(tag),
      bbox: { x0: minX * sc + ox, x1: maxX * sc + ox, y0: minY * sc + oy, y1: maxY * sc + oy } };
    const extra = opts.overlay ? opts.overlay(geo) : "", under = opts.underlay ? opts.underlay(geo) : "";
    return `<svg class="lmfig${mini ? " mini" : ""}${opts.cls ? " " + opts.cls : ""}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" focusable="false">${under}<g class="sides">${lines.join("")}</g><g class="ticks">${ticks.join("")}</g><g class="marks">${marks.join("")}</g><g class="verts">${verts.join("")}</g><g class="labels">${labels.join("")}</g>${extra}</svg>`;
  }

  // A free lemma: a deck outside the theorem, as its own segment at −60° (len px, from (x, y) upward to the right).
  function freeLemma(d, x, y, len, opts = {}) {
    const ang = (-60 * Math.PI) / 180, P = { x, y }, Q = { x: x + len * Math.cos(ang), y: y + len * Math.sin(ang) };
    const tan = { x: Math.cos(ang), y: Math.sin(ang) }, n = { x: -tan.y, y: tan.x };
    const at = (t) => ({ p: lerp(P, Q, t), tan, n: { x: -n.x, y: -n.y } });
    const seen = seenOf(d), parts = [];
    const due = dueFor(opts.due, d.tag).map((g) => slideOf(g.slides)[0]);
    for (let k = 1; k <= d.slides; k++) {
      const t0 = (k - 1) / d.slides, t1 = k / d.slides, a = lerp(P, Q, t0), b = lerp(P, Q, t1);
      const cls = d.state === "solved" ? "proof" : seen.includes(k) ? "con" : "stated";
      if (due.includes(k)) {
        const m0 = lerp(P, Q, (t0 + t1) / 2 - 0.36 / d.slides), m1 = lerp(P, Q, (t0 + t1) / 2 + 0.36 / d.slides);
        parts.push(`<path class="${cls}" d="M${f1(a.x)},${f1(a.y)}L${f1(m0.x)},${f1(m0.y)}"/><path class="${cls}" d="M${f1(m1.x)},${f1(m1.y)}L${f1(b.x)},${f1(b.y)}"/>`);
        for (const E of [m0, m1]) parts.push(`<path class="gapbar" d="M${f1(E.x - n.x * 4.5)},${f1(E.y - n.y * 4.5)}L${f1(E.x + n.x * 4.5)},${f1(E.y + n.y * 4.5)}"/>`);
      } else parts.push(`<path class="${cls}" d="M${f1(a.x)},${f1(a.y)}L${f1(b.x)},${f1(b.y)}"/>`);
      if (k < d.slides && opts.ticks !== false) { const p = lerp(P, Q, t1); parts.push(`<path class="tick${d.state === "solved" ? " ink" : ""}" d="M${f1(p.x)},${f1(p.y)}L${f1(p.x - n.x * 4.5)},${f1(p.y - n.y * 4.5)}"/>`); }
    }
    parts.push(`<circle class="vtx" cx="${f1(P.x)}" cy="${f1(P.y)}" r="2.2"/><circle class="vtx" cx="${f1(Q.x)}" cy="${f1(Q.y)}" r="2.2"/>`);
    if (opts.label !== false) parts.push(`<text class="tag${opts.cur ? " cur" : ""}" x="${f1(Q.x + 8)}" y="${f1(Q.y + 4)}">${esc(d.tag)}</text>`);
    return { svg: parts.join(""), at, P, Q };
  }

  // The miniature beside the counter: the theorem with the open deck's side, or the deck's own lemma, and slide n.
  function mini(course, deck, n) {
    const cov = covered(course), inScope = cov.some((d) => d.tag === deck.tag);
    if (inScope) return exam(cov, { mini: true, cur: { deck: deck.tag, n }, w: 52, h: 52, pad: 4 });
    const k = Math.min(Math.max(1, n), Math.max(1, deck.slides)), t = (k - 0.5) / Math.max(1, deck.slides);
    const x0 = 11, y0 = 41, x1 = 41, y1 = 11, px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t;
    return `<svg class="lmfig mini" viewBox="0 0 52 52" width="52" height="52" aria-hidden="true" focusable="false"><path class="${deck.state === "solved" ? "proof" : "con"}" d="M${x0},${y0} L${x1},${y1}"/><circle class="vtx" cx="${x0}" cy="${y0}" r="1.6"/><circle class="vtx" cx="${x1}" cy="${y1}" r="1.6"/><circle class="pivot" cx="${f1(px)}" cy="${f1(py)}" r="2.6"/></svg>`;
  }

  // ------------------------------------------------------------ small glyphs
  // The tested state marks on home: a 60° zig-zag, one joined segment per lecture deck with more than one slide.
  // span.dots keeps classic's contract: title and aria-label "<solved> of <total> decks solved"; each span.zz the only
  // titled element inside, "<tag>: <state>".
  function zigzag(decks, gapTags) {
    const list = decks.filter((d) => d.slides > 1);
    const solved = list.filter((d) => d.state === "solved").length;
    const segs = list.map((d, i) => {
      const up = i % 2 === 0, y0 = up ? 12 : 1, y1 = up ? 1 : 12, gap = gapTags && gapTags.has(d.tag);
      const yy = (f) => f1(y0 + (y1 - y0) * f);
      const line = gap
        ? `<line class="seg" x1="0" y1="${y0}" x2="2.2" y2="${yy(0.31)}"/><line class="seg" x1="4.8" y1="${yy(0.69)}" x2="7" y2="${y1}"/><line class="gapbar" x1="1.3" y1="${yy(0.42)}" x2="4.3" y2="${yy(0.42)}"/><line class="gapbar" x1="2.7" y1="${yy(0.58)}" x2="5.7" y2="${yy(0.58)}"/>`
        : `<line class="seg" x1="0" y1="${y0}" x2="7" y2="${y1}"/>`;
      return `<span class="zz ${esc(d.state)}" title="${esc(d.tag)}: ${esc(d.state)}"><svg viewBox="0 0 7 13" aria-hidden="true" focusable="false">${line}<circle class="ep" cx="0" cy="${y0}" r="1.15"/><circle class="ep" cx="7" cy="${y1}" r="1.15"/></svg></span>`;
    }).join("");
    const label = `${solved} of ${list.length} decks solved`;
    return `<span class="dots" title="${label}" aria-label="${label}">${segs}</span>`;
  }
  // A deck's four-state segment (course rows, sidebar, drill dialog): endpoints · dashed construction · solid
  // construction · ink; a due item cuts a vermilion break in its middle. One mark per deck (no per-slide points).
  function seg4(state, gap = false) {
    const line = state === "started" ? `<line class="s4 started" x1="2" y1="5" x2="28" y2="5"/>`
      : state === "read" ? `<line class="s4 read" x1="2" y1="5" x2="28" y2="5"/>`
      : state === "solved" ? `<line class="s4 solved" x1="2" y1="5" x2="28" y2="5"/>` : "";
    const g = gap ? `<rect class="s4-cut" x="12" y="1" width="6" height="8"/><line class="s4-gap" x1="12.5" y1="1.5" x2="12.5" y2="8.5"/><line class="s4-gap" x1="17.5" y1="1.5" x2="17.5" y2="8.5"/>` : "";
    return `<svg class="seg4" viewBox="0 0 30 10" aria-hidden="true" focusable="false">${line}${g}<circle class="s4-ep" cx="2" cy="5" r="1.6"/><circle class="s4-ep" cx="28" cy="5" r="1.6"/></svg>`;
  }
  // The open deck's slides on a vertical ruled line (sidebar), drawn at the rows' measured centres ys (total height H).
  function vline(d, cur, dueSlides, ys, H) {
    const x = 9, parts = [], solved = d.state === "solved", seen = seenOf(d);
    const line = (a, b) => (b > a ? `<line class="vl${solved ? " ink" : ""}" x1="${x}" y1="${f1(a)}" x2="${x}" y2="${f1(b)}"/>` : "");
    let from = ys[0];
    ys.forEach((y, i) => {
      const k = i + 1;
      if (dueSlides.includes(k)) {
        parts.push(line(from, y - 7));
        parts.push(`<line class="vl-gap" x1="${x - 4.5}" y1="${f1(y - 6)}" x2="${x + 4.5}" y2="${f1(y - 6)}"/><line class="vl-gap" x1="${x - 4.5}" y1="${f1(y + 6)}" x2="${x + 4.5}" y2="${f1(y + 6)}"/>`);
        from = y + 7;
      }
      if (i === ys.length - 1) parts.push(line(from, y));
    });
    ys.forEach((y, i) => {
      const k = i + 1;
      if (k === cur) parts.push(arcCross(x, y, 6, "mark vl-cur"));
      else if (dueSlides.includes(k)) return;
      else if (seen.includes(k)) parts.push(`<circle class="vl-seen" cx="${x}" cy="${f1(y)}" r="3.6"/>`);
      else parts.push(`<circle class="vl-dot" cx="${x}" cy="${f1(y)}" r="1.6"/>`);
    });
    return `<svg class="vline" viewBox="0 0 26 ${f1(H)}" width="26" height="${f1(H)}" aria-hidden="true" focusable="false">${parts.join("")}</svg>`;
  }
  // The session pentagon: a side per step, clockwise from the top vertex. Done sides inked, the current one in
  // construction with the compass at its start, the rest dotted. Session done inks all five and draws ∎.
  function pentagon(step, done = false, size = 32) {
    const R = 13, c = 16;
    const V = Array.from({ length: 5 }, (_, i) => { const a = -Math.PI / 2 + (i * TAU) / 5; return { x: c + R * Math.cos(a), y: c + 1 + R * Math.sin(a) }; });
    const sides = V.map((P, i) => {
      const Q = V[(i + 1) % 5], st = done || i < step ? "ink" : i === step ? "con" : "todo";
      return `<line class="pg-${st}" data-i="${i}" x1="${f1(P.x)}" y1="${f1(P.y)}" x2="${f1(Q.x)}" y2="${f1(Q.y)}"/>`;
    }).join("");
    const cp = !done && step < 5 ? V[step] : null;
    const mark = cp ? arcCross(cp.x, cp.y, 5, "pg-mark") : "";
    const q = done ? `<rect class="pg-qed" x="${c - 3.2}" y="${c - 2.7}" width="6.4" height="7.4"/>` : "";
    return `<svg class="pent" viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true" focusable="false">${sides}${mark}${V.map((p) => `<circle class="pg-v" cx="${f1(p.x)}" cy="${f1(p.y)}" r="1.3"/>`).join("")}${q}</svg>`;
  }
  // The divider: two legs from a pivot, beside #counter. It steps once per slide (dividerStep).
  function divider() {
    return `<svg class="divider" viewBox="0 0 22 24" width="22" height="24" aria-hidden="true" focusable="false"><g class="leg a"><path d="M11 4 L4 22"/><circle cx="4" cy="22" r="1.2"/></g><g class="leg b"><path d="M11 4 L18 22"/><circle cx="18" cy="22" r="1.2"/></g><circle class="hinge" cx="11" cy="3.4" r="2.2"/></svg>`;
  }
  // One step: the trailing leg swings about the pivot past the other while that one swings back, so the glyph ends in
  // its rest pose. Forward: the left leg leads (clockwise); back: the right leg (anticlockwise). 160 ms; none when reduced.
  const SWING = 2 * Math.atan2(7, 18.6) * (180 / Math.PI);
  function dividerStep(root, dir) {
    const svg = root && root.querySelector("svg.divider");
    if (!svg || reduced() || document.hidden || !svg.animate) return;
    const a = svg.querySelector(".leg.a"), b = svg.querySelector(".leg.b");
    if (!a || !b) return;
    const front = dir > 0 ? a : b;
    svg.appendChild(front);                      // (the leading leg passes in front)
    svg.appendChild(svg.querySelector(".hinge"));
    const o = { duration: 160, easing: EASE };
    for (const el of [a, b]) el.getAnimations().forEach((x) => x.finish());
    a.animate([{ transform: "rotate(0deg)" }, { transform: `rotate(${-SWING}deg)` }], o);
    b.animate([{ transform: "rotate(0deg)" }, { transform: `rotate(${SWING}deg)` }], o);
  }
  const gapGlyph = () => `<svg class="gapglyph" viewBox="0 0 18 10" aria-hidden="true" focusable="false"><line class="gg-line" x1="1" y1="5" x2="6" y2="5"/><line class="gg-line" x1="12" y1="5" x2="17" y2="5"/><line class="gg-bar" x1="6.5" y1="1" x2="6.5" y2="9"/><line class="gg-bar" x1="11.5" y1="1" x2="11.5" y2="9"/></svg>`;
  const scafGlyph = () => `<svg class="scafglyph" viewBox="0 0 18 10" aria-hidden="true" focusable="false"><path d="M1 9 H17 M3 9 V3 H15 V9"/></svg>`;
  // A construction point: an open circle with two crossing arcs (the empty library).
  const point = () => `<svg class="lmfig cpoint" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true" focusable="false"><circle class="pivot" cx="20" cy="20" r="4"/>${arcCross(20, 20, 11)}</svg>`;

  const icons = {
    menu: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h11"/></svg>`,
    photo: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6.5" width="18" height="13"/><circle cx="12" cy="13" r="3.6"/><path d="M8.5 6.5 10 4h4l1.5 2.5"/></svg>`,
    mic: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>`,
    micOn: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle class="ring" cx="12" cy="12" r="10.5"/><rect class="stop" x="9" y="8.5" width="6" height="7"/></svg>`,
    open: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v16M20 12H8.5M13 7.5 8.5 12l4.5 4.5"/></svg>`,
    close: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>`,
    more: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.25" class="ic-dot"/><circle cx="12" cy="12" r="1.25" class="ic-dot"/><circle cx="19" cy="12" r="1.25" class="ic-dot"/></svg>`,
    prev: `<svg class="chev" viewBox="0 0 16 30" aria-hidden="true"><path d="M14 2 2 15l12 13"/></svg>`,
    next: `<svg class="chev" viewBox="0 0 16 30" aria-hidden="true"><path d="M2 2l12 13L2 28"/></svg>`,
    mark: `<svg class="pivot-mark" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="4"/><circle cx="11" cy="11" r="1" class="pm-c"/></svg>`,
    grip: `<svg class="grip-ic" viewBox="0 0 15 15" aria-hidden="true"><circle class="g-ring" cx="7.5" cy="7.5" r="5.6"/><circle class="g-c" cx="7.5" cy="7.5" r="1.4"/></svg>`,
    fold: `<svg class="fold-ic" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>`,
    hint: `<svg class="scaf" viewBox="0 0 18 60" preserveAspectRatio="none" aria-hidden="true"><path d="M4 0 V60 M4 8 H15 M4 52 H15"/></svg>`,
  };

  // ------------------------------------------------------------ motion (Web Animations: finishable, skipped when reduced)
  const RUNNING = new Set();
  const track = (a) => { if (!a) return a; RUNNING.add(a); a.finished.then(() => RUNNING.delete(a), () => RUNNING.delete(a)); return a; };
  const finishAll = () => { for (const a of [...RUNNING]) { try { a.finish(); } catch { /* gone */ } } RUNNING.clear(); };
  document.addEventListener("visibilitychange", () => { if (document.hidden) finishAll(); });
  const len = (el) => { try { return el.getTotalLength(); } catch { return 0; } };
  // Rule a stroke from its start (stroke-dashoffset from its length to 0); a dotted one is set instead.
  function rule(el, delay, dur) {
    const L = len(el);
    if (!(L > 0) || el.classList.contains("stated")) {
      return track(el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur, delay, easing: "linear", fill: "backwards" }));
    }
    return track(el.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }],
      { duration: dur, delay, easing: EASE, fill: "backwards" }));
  }
  const set = (el, delay, dur = 160) => track(el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur, delay, easing: "linear", fill: "backwards" }));
  // A figure constructs itself on page entry (§7.2): sides rule in lecture order from their start vertices, staggered
  // 40 ms, all within 360 ms; then ticks, marks and labels set. Never on redraws within a page.
  function construct(svg) {
    if (!svg || reduced() || document.hidden || !svg.animate) return;
    const sides = [...svg.querySelectorAll(".sides path")];
    const groups = [...new Set(sides.map((p) => p.dataset.side))];
    const step = Math.min(40, groups.length > 1 ? 160 / (groups.length - 1) : 0), dur = Math.max(120, 360 - step * Math.max(0, groups.length - 1) - 40);
    sides.forEach((p) => rule(p, groups.indexOf(p.dataset.side) * step, dur));
    const after = 360;
    svg.querySelectorAll(".ticks path, .marks > *:not(.seal):not(.aux)").forEach((el) => set(el, after * 0.8));
    svg.querySelectorAll(".labels text").forEach((el) => set(el, after));
  }
  // A review closed a gap: its bars fade (220 ms) while an ink stroke is ruled across the break (240 ms).
  function seal(svg, id) {
    if (!svg || !id) return;
    const q = (sel) => [...svg.querySelectorAll(sel)].filter((el) => el.dataset.gap === id);
    const bars = q(".gapbar, .scaf, .gaplab, .scaflab"), seals = q(".seal");
    seals.forEach((el) => el.classList.add("on"));
    if (reduced() || !svg.animate) { bars.forEach((el) => { el.style.opacity = "0"; }); return; }
    bars.forEach((el) => track(el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: "ease-in", fill: "forwards" })));
    seals.forEach((el) => rule(el, 0, 240));
  }
  // Proof complete: the last side inks (220 ms), then ∎ sets (160 ms).
  function inkIn(el) {
    if (!el || reduced() || !el.animate) return;
    track(el.animate([{ strokeWidth: ".75px" }, {}], { duration: 220, easing: "ease-out" }));
  }

  window.Figure = { covered, lectureDecks, seenOf, slideOf, geometry, partition, exam, freeLemma, mini, zigzag, seg4, vline,
    pentagon, divider, dividerStep, arcCross, gapGlyph, scafGlyph, point, icons, construct, seal, inkIn, rule, set, finishAll,
    esc, f1, reduced, EASE, short };
})();
