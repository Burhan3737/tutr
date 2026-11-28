// SEGNO's notation engine: every builder returns SVG markup drawn from SMuFL glyphs (the "Segno Glyphs" subset of
// Bravura) and hairlines. Colours come from CSS custom properties, so light and dark follow the system.
// Lifted from the design's mockups (segno.js) and generalised to take the hub's data. A namespace, so nothing
// collides with app.js's top-level names.
"use strict";

const Notation = (() => {
  const SG = {
    segno: "", coda: "", ds: "", dc: "", fermata: "",
    repL: "", repR: "", whole: "", half: "", black: "", xhead: "",
    nWhole: "", nHalf: "", nQuarter: "", n8th: "",
    rWhole: "", rHalf: "", rQuarter: "", r8: "",
    accent: "", staccato: "", tenuto: "", breath: "", caesura: "",
    bracket: "", finalBar: "",
    digits: (n) => String(n).split("").map((c) => String.fromCharCode(0xE080 + Number(c))).join(""),
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const r1 = (v) => Math.round(v * 10) / 10;
  const glyph = (ch, x, y, size, cls = "", extra = "") =>
    `<text class="sg ${cls}" x="${r1(x)}" y="${r1(y)}" font-size="${size}" ${extra}>${ch}</text>`;
  const word = (t, x, y, cls = "", anchor = "start", extra = "") =>
    `<text class="w ${cls}" x="${r1(x)}" y="${r1(y)}" text-anchor="${anchor}" ${extra}>${esc(t)}</text>`;
  const lines5 = (x1, x2, y0, g, cls = "staff") =>
    [0, 1, 2, 3, 4].map((i) => `<line class="${cls}" x1="${r1(x1)}" x2="${r1(x2)}" y1="${y0 + i * g}" y2="${y0 + i * g}"/>`).join("");
  const bar = (x, y0, g, cls = "barline") => `<line class="${cls}" x1="${r1(x)}" x2="${r1(x)}" y1="${y0}" y2="${y0 + 4 * g}"/>`;
  const thick = (x, y0, g, w = 3.5, cls = "thick") => `<rect class="${cls}" x="${r1(x)}" y="${y0}" width="${w}" height="${4 * g}"/>`;
  const dot = (cx, cy, r) => `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}"/>`;
  function repStart(x, y0, g, cls = "") {
    return `<g class="rep ${cls}">${thick(x, y0, g, 3.5, "thick")}${bar(x + 6.5, y0, g, "barline strong")}` +
      dot(x + 11.5, y0 + 1.5 * g, g * .2 + .4) + dot(x + 11.5, y0 + 2.5 * g, g * .2 + .4) + "</g>";
  }
  function repEnd(x, y0, g, cls = "") {
    return `<g class="rep ${cls}">` + dot(x - 11.5, y0 + 1.5 * g, g * .2 + .4) + dot(x - 11.5, y0 + 2.5 * g, g * .2 + .4) +
      `${bar(x - 6.5, y0, g, "barline strong")}${thick(x - 3.5, y0, g, 3.5, "thick")}</g>`;
  }
  const finalBar = (x, y0, g) => `${bar(x - 7, y0, g, "barline strong")}${thick(x - 4, y0, g, 4.5, "thick")}`;
  // A multi-measure rest: an 8 px bar with serif ends, its count above in Bravura figures, "N evenings" under it.
  function mmr(x1, x2, y0, g, n, cls = "", unit = "") {
    const mid = y0 + 2 * g, cx = (x1 + x2) / 2;
    return `<g class="mmr ${cls}"><rect x="${r1(x1)}" y="${mid - g / 2}" width="${r1(Math.max(4, x2 - x1))}" height="${g}"/>` +
      `<line class="barline strong" x1="${r1(x1)}" x2="${r1(x1)}" y1="${mid - g}" y2="${mid + g}"/><line class="barline strong" x1="${r1(x2)}" x2="${r1(x2)}" y1="${mid - g}" y2="${mid + g}"/>` +
      glyph(SG.digits(n), cx, y0 - 6, r1(4 * g * .82), "num ink", 'text-anchor="middle"') +
      (unit ? word(`${n} ${unit}`, cx, y0 + 4 * g + 18, "lyric soft", "middle") : "") + "</g>";
  }

  // ---------------------------------------------------------------- the home score: one stave per course
  // c: { decks, days, undated, noTest, plan: [{bar, tag, current}], reviews, exam, when, date, lead, run, first }
  // G: { W, keyW, bar1W, dayW, y0, g, labelW, maxBars, phone }
  function courseStave(c, G) {
    const { y0, g } = G, mid = y0 + 2 * g, bot = y0 + 4 * g, sz = 4 * g;
    let s = "";
    const xs = G.keyW;                                       // tonight's bar starts here, the same x on every stave
    const xb1 = xs + G.bar1W;
    const xAt = (k) => xb1 + (k - 1) * G.dayW;               // the barline that closes bar k + 1
    const nb = c.days ? Math.min(c.days, G.maxBars) : 1;
    const xEnd = c.noTest ? xb1 : c.undated ? Math.min(G.W - G.labelW - 24, xb1 + Math.max(4, c.plan.length) * 46 + 70) : xAt(nb);
    s += lines5(0, c.noTest ? xb1 : xEnd, y0, g, "staff");
    if (c.noTest) s += lines5(xb1, Math.min(G.W - 8, xb1 + 4 * Math.max(G.dayW, 40)), y0, g, "staff fade");
    s += bar(0, y0, g, "barline strong");
    // tonight's bar: a repeat when reviews are due (with its count); its number in performance ink on the top stave
    s += c.reviews ? repStart(xs, y0, g) : bar(xs, y0, g, "barline");
    if (c.first) { s += word("1", xs + 1, y0 - 32, "acc it barno"); s += word("tonight", xs + 13, y0 - 32, "acc it lbl"); }
    const tonight = c.plan.filter((p) => p.bar === 1);
    const inL = xs + (c.reviews ? 22 : 14), inR = xb1 - (c.reviews ? 22 : 12);
    if (!tonight.length) s += glyph(SG.rWhole, (inL + inR) / 2 - 7, y0 + g, sz, "ink2");
    tonight.forEach((p, i) => {
      const step = (inR - inL) / tonight.length, x = inL + step * i + step / 2 - 6;
      if (p.current) {
        s += glyph(SG.black, x, mid, sz, "acc");
        s += `<line class="stem acc" x1="${r1(x + 1.18 * g - .6)}" x2="${r1(x + 1.18 * g - .6)}" y1="${mid - 1}" y2="${r1(mid - 3.4 * g)}"/>`;
        s += glyph(SG.accent, x, mid - 3.9 * g, sz, "acc");
      } else s += glyph(SG.nQuarter, x, mid, sz, "ink");
      s += word(p.tag, x + 6, bot + 18 + (i % 3) * 14, p.current ? "lyric acc" : "lyric", "middle");
    });
    const single = (c.days ?? 2) <= 1 && !c.undated && !c.noTest;   // the exam is tomorrow: tonight's bar ends on the fermata
    if (c.reviews) {
      s += single ? `<g class="rep">${dot(xb1 - 12.5, y0 + 1.5 * g, g * .2 + .4)}${dot(xb1 - 12.5, y0 + 2.5 * g, g * .2 + .4)}</g>` : repEnd(xb1, y0, g);
      s += word(`${c.reviews}×`, single ? xb1 - 30 : xb1 - 8, c.first ? y0 - 32 : y0 - 10, "acc it cnt", "end");
    } else if (!single && !c.noTest) s += bar(xb1, y0, g, "barline");
    if (c.noTest) {
      s += bar(xb1, y0, g, "barline");
      s += word("no test in your deadlines", xb1 + 20, y0 - 10, "it lbl soft");
      return s;
    }
    if (c.undated) {
      s += word("senza misura: no date set", xb1 + 16, y0 - 10, "it lbl soft");
      c.plan.filter((p) => p.bar > 1).forEach((p, i) => {
        const x = xb1 + 22 + i * 46;
        s += glyph(SG.nQuarter, x, mid, sz, "ink");
        s += word(p.tag, x + 6, bot + 18 + (i % 2) * 15, "lyric", "middle");
      });
      s += glyph(SG.caesura, xEnd - 36, y0 + g * 1.1, sz, "ink2");
    } else {
      // the evenings after tonight: the plan's notes, rests, a multi-measure rest for a long empty stretch, a run
      // the night before
      const items = [];
      for (let k = 2; k <= nb; k++) items.push({ k, notes: c.plan.filter((p) => p.bar === k), run: c.run === k });
      let i = 0, li = 0;
      while (i < items.length) {
        const it = items[i], x1 = xAt(it.k - 1), x2 = xAt(it.k);
        if (!it.notes.length && !it.run) {
          let j = i;
          while (j < items.length && !items[j].notes.length && !items[j].run) j++;
          const n = j - i, a = xAt(it.k - 1), b = xAt(items[j - 1].k);
          if (n >= 3 || G.phone) s += mmr(a + 6, b - 6, y0, g, n, "", n === 1 ? "evening" : "evenings");
          else for (let q = i; q < j; q++) {
            const qa = xAt(items[q].k - 1), qb = xAt(items[q].k);
            s += glyph(SG.rWhole, (qa + qb) / 2 - 7, y0 + g, sz, "ink2");
            if (q < j - 1) s += bar(qb, y0, g);
          }
          if (items[j - 1].k < nb) s += bar(b, y0, g);
          i = j;
          continue;
        }
        if (it.run) {
          const cx = (x1 + x2) / 2 - 6;
          s += glyph(SG.nHalf, cx, mid, sz, "acc");
          s += word("run", cx + 6, bot + 18, "lyric acc", "middle");
        } else {
          const k = it.notes.length, step = (x2 - x1) / k;
          it.notes.forEach((p, q) => {
            const cx = x1 + step * q + step / 2 - 6;
            s += glyph(SG.nQuarter, cx, mid, sz, "ink");
            s += word(p.tag, cx + 6, bot + 18 + (li++ % 3) * 14, "lyric", "middle");
          });
        }
        if (it.k < nb) s += bar(x2, y0, g);
        i++;
      }
      if (c.days > G.maxBars) s += glyph(SG.caesura, xEnd - 30, y0 + g * 1.1, sz, "ink2");
    }
    // the fermata over the final barline; the exam's words beside it; a crescendo hairpin as steep as the time is short
    s += finalBar(xEnd, y0, g);
    s += glyph(SG.fermata, xEnd - 15, y0 - 5, sz, c.lead ? "acc" : "ink");
    const lx = xEnd + 14;
    s += `<text class="exam ${c.lead ? "acc" : ""}" x="${r1(lx)}" y="${y0 + 14}">${esc(c.exam)}</text>`;
    s += word(c.when, lx, y0 + 32, "it lbl");
    if (c.date) s += word(c.date, lx, y0 + 48, "lbl soft");
    const hy = bot + 62, open = 5;
    s += `<path class="hairpin" d="M${r1(xs + 4)},${hy} L${r1(xEnd - 8)},${hy - open} M${r1(xs + 4)},${hy} L${r1(xEnd - 8)},${hy + open}"/>`;
    if (c.first && !G.phone) s += word("cresc.", xs - 8, hy + 4, "it lbl soft", "end");
    return s;
  }

  // A compact part for the phone: one line, its length proportional to the days left, ending on the exam's fermata.
  function compactStave(c, G) {
    const y = 26, sz = 30;
    const len = c.noTest ? 0 : c.undated ? G.W * .62 : Math.min(G.W - 130, 36 + (G.W - 160) * Math.min(1, (c.days || 0) / G.horizon));
    let s = `<line class="staff" x1="0" x2="${r1(c.noTest ? G.W * .5 : len)}" y1="${y}" y2="${y}"/>` +
      `<line class="barline strong" x1="0" x2="0" y1="${y - 8}" y2="${y + 8}"/>`;
    if (c.reviews) s += `<g class="rep"><rect class="thick" x="3" y="${y - 8}" width="3" height="16"/>${dot(10, y - 3, 1.7)}${dot(10, y + 3, 1.7)}</g>` +
      word(`${c.reviews}× tonight`, 16, y - 10, "acc it lbl");
    if (c.noTest) return s + word("no test in your deadlines", G.W * .5 + 10, y + 5, "it lbl soft");
    s += `<rect class="thick" x="${r1(len - 3)}" y="${y - 8}" width="3.5" height="16"/><line class="barline strong" x1="${r1(len - 7)}" x2="${r1(len - 7)}" y1="${y - 8}" y2="${y + 8}"/>`;
    s += glyph(SG.fermata, len - 14, y - 9, sz, "ink");
    s += `<text class="exam sm" x="${r1(len + 10)}" y="${y + 6}">${esc(c.exam)}</text>`;
    return s;
  }

  // The whole system: one stave per .course-row in root (in the order of courses), the system bracket joining them.
  // opts: { g, y0, bar1W, labelW, minDay, maxDay, maxBars, phone, noBracket, keyDecks }
  function scoreSystem(root, courses, opts = {}) {
    root.querySelectorAll("svg.stave, svg.system-bracket").forEach((s) => s.remove());
    const rows = [...root.querySelectorAll(".course-row")];
    if (!rows.length) return;
    const wrap0 = rows[0].querySelector(".staff-wrap");
    const W = Math.max(200, wrap0.getBoundingClientRect().width);
    const g = opts.g || 9, y0 = opts.y0 || 46;
    const maxDots = opts.keyDecks ?? Math.max(0, ...courses.map((c) => c.decks));
    const keyW = opts.phone || opts.noKey ? 0 : 16 + maxDots * 20 + 18;
    const bar1W = opts.bar1W || 164, labelW = opts.labelW || 170, maxBars = opts.maxBars || 28;
    const dated = courses.filter((c) => c.days != null && !c.undated && !c.noTest).map((c) => Math.min(maxBars, Math.max(1, c.days)));
    // (on a phone only the lead course is a full stave: its bars are set to its own days)
    const full = opts.phone && !opts.single ? courses.filter((c) => c.lead) : courses;
    const fullDated = full.filter((c) => c.days != null && !c.undated && !c.noTest).map((c) => Math.min(maxBars, Math.max(1, c.days)));
    const maxDays = Math.max(2, ...fullDated);
    const dayW = Math.max(opts.minDay || 22, Math.min(opts.maxDay || 64, (W - keyW - bar1W - labelW) / Math.max(1, maxDays - 1)));
    const G = { W, keyW, bar1W, dayW, y0, g, labelW, maxBars, phone: !!opts.phone, horizon: Math.max(14, ...dated) };
    rows.forEach((row, i) => {
      const c = courses[i];
      if (!c) return;
      const compact = opts.phone && !c.lead && !opts.single;
      c.first = opts.phone && !opts.single ? !!c.lead : i === 0;     // "1 tonight" and "cresc." mark the top full stave
      const wrap = row.querySelector(".staff-wrap");
      wrap.classList.toggle("compact", compact);
      wrap.insertAdjacentHTML("afterbegin", `<svg class="stave" aria-hidden="true" focusable="false">${compact ? compactStave(c, G) : courseStave(c, G)}</svg>`);
    });
    if (!opts.noBracket && rows.length > 1) {
      const R = root.getBoundingClientRect();
      const r0 = rows[0].getBoundingClientRect(), rN = rows[rows.length - 1].getBoundingClientRect();
      const wN = rows[rows.length - 1].querySelector(".staff-wrap").getBoundingClientRect();
      const w0 = wrap0.getBoundingClientRect();
      const top = w0.top - R.top + y0, bottom = wN.top - R.top + y0 + 4 * g, h = bottom - top;
      const x = w0.left - R.left - 14;
      void r0; void rN;
      root.insertAdjacentHTML("afterbegin", `<svg class="system-bracket" aria-hidden="true" focusable="false" style="left:${r1(x)}px;top:${r1(top - 8)}px;width:18px;height:${r1(h + 16)}px">` +
        `<rect class="thick" x="2" y="8" width="5" height="${r1(h)}"/>` +
        `<path class="thick" d="M2,8 L7,8 C10,8 13,5 15.5,1 L16.2,1.6 C14.4,6 11.2,10.4 7,11 L2,11 Z"/>` +
        `<path class="thick" d="M2,${r1(h + 8)} L7,${r1(h + 8)} C10,${r1(h + 8)} 13,${r1(h + 11)} 15.5,${r1(h + 15)} L16.2,${r1(h + 14.4)} C14.4,${r1(h + 10)} 11.2,${r1(h + 5.6)} 7,${r1(h + 5)} L2,${r1(h + 5)} Z"/></svg>`);
    }
  }

  // The tested state marks: each draws its note value, more ink the further the deck has come: whole (not started),
  // half (started), quarter (read), eighth (solved). The glyph svg carries no title (NAV-043).
  const DOT_GLYPH = { new: SG.nWhole, started: SG.nHalf, read: SG.nQuarter, solved: SG.n8th };
  const stateOf = (el) => ["solved", "read", "started", "new"].find((k) => el.classList.contains(k)) || "new";
  function drawDot(d, y, size, h, w = 20) {
    const st = stateOf(d);
    d.innerHTML = `<svg aria-hidden="true" focusable="false" width="${w}" height="${h}">` +
      `<text class="sg ${st === "new" ? "ink2" : "ink"}" x="1" y="${y}" font-size="${size}">${DOT_GLYPH[st]}</text></svg>`;
  }
  function drawDots(group, y, size, h, w = 20) { group.querySelectorAll(".dot").forEach((d) => drawDot(d, y, size, h, w)); }

  // ---------------------------------------------------------------- the viewer's stave strip: one bar per slide
  // { W, H, n (slides), seen: Set, cur, due (reviews due today for this deck), end (the end card shows) }
  function stripSVG(o) {
    const g = o.g || 8, y0 = o.y0 || 22, mid = y0 + 2 * g, sz = 4 * g, bot = y0 + 4 * g, H = o.H || 64;
    const codaW = 34, left = 2, right = Math.max(left + 20, o.W - codaW);
    let s = lines5(left, right, y0, g) + bar(left, y0, g, "barline strong");
    if (!o.n) {
      s += finalBar(right, y0, g);
    } else {
      const l0 = left + (o.due ? 14 : 0), bw = (right - l0) / o.n;
      if (o.due) s += repStart(left, y0, g);
      const every = bw >= 26 ? 1 : bw >= 14 ? 5 : 10;
      for (let i = 1; i <= o.n; i++) {
        const a = l0 + (i - 1) * bw, b = l0 + i * bw, cx = (a + b) / 2;
        const cur = i === o.cur && !o.end;
        if (cur) { s += glyph(SG.black, cx - .59 * g, mid, sz, "acc"); s += glyph(SG.accent, cx - .59 * g, y0 - 5, sz, "acc"); }
        else if (o.seen.has(i)) s += glyph(SG.black, cx - .59 * g, mid, sz, `ink${o.fresh === i ? " engrave" : ""}`);
        else s += glyph(SG.rWhole, cx - .6 * g, y0 + g, sz, "ink2");
        if (i === o.n) s += o.due ? repEnd(b, y0, g) : finalBar(b, y0, g);
        else s += bar(b, y0, g);
        if (i === 1 || i % every === 0 || cur || i === o.n) s += word(String(i), cx, bot + 18, `num-lbl ${cur ? "acc" : ""}`, "middle");
      }
      if (o.due) s += word(`${o.due}×`, right - 14, y0 - 6, "acc it cnt", "end");
    }
    s += glyph(SG.coda, right + 9, mid + 5, r1(sz * .78), o.end ? "acc" : "ink2");
    return `<svg class="strip-svg" aria-hidden="true" focusable="false" width="${r1(o.W)}" height="${H}" viewBox="0 0 ${r1(o.W)} ${H}">${s}</svg>`;
  }
  // Where each bar of the strip is (for the buttons laid over it): [left, width] per slide.
  function stripBars(o) {
    const codaW = 34, left = 2, right = Math.max(left + 20, o.W - codaW);
    const l0 = left + (o.due ? 14 : 0), bw = o.n ? (right - l0) / o.n : 0;
    return Array.from({ length: o.n }, (_, i) => [l0 + i * bw, bw]);
  }

  // ---------------------------------------------------------------- a deck's mini-stave: bars = slides
  // { W, n, seen: Set, cur, due, solved, pending (seen data still coming: bars only) }
  function miniSVG(o) {
    const g = 5, y0 = 18, mid = y0 + 2 * g, sz = 4 * g;
    const W = Math.max(60, o.W || 236), left = 2, right = W - 6, n = Math.max(1, o.n || 0);
    const l0 = left + (o.due ? 13 : 0), bw = (right - l0 - (o.due ? 9 : 0)) / n;
    let s = lines5(left, right, y0, g, o.pending ? "staff pending" : "staff") + (o.due ? repStart(left, y0, g) : bar(left, y0, g));
    for (let i = 1; i <= n; i++) {
      const a = l0 + (i - 1) * bw, b = l0 + i * bw, cx = (a + b) / 2;
      if (!o.pending) {
        if (i === o.cur) { s += glyph(SG.black, cx - 4.7, mid, sz, "acc"); s += glyph(SG.accent, cx - 4.7, y0 - 3, sz, "acc"); }
        else if (o.seen.has(i)) s += glyph(SG.black, cx - 4.7, mid, sz, "ink");
        else s += glyph(SG.rWhole, cx - 4.4, y0 + g, sz, "ink2");
      }
      if (i < n) s += bar(b, y0, g, o.pending ? "barline pending" : "barline");
    }
    s += o.due ? repEnd(right, y0, g) : o.solved ? finalBar(right, y0, g) : bar(right, y0, g, "barline strong");
    if (o.due) s += word(`${o.due}×`, right - 12, y0 - 5, "acc it cnt sm", "end");
    return `<svg aria-hidden="true" focusable="false" viewBox="0 0 ${W} 56" width="${W}" height="56">${s}</svg>`;
  }

  // ---------------------------------------------------------------- the session bar: five bars I–V
  // { W, step, durs: [5 strings], breathAfter: index or -1 }
  function sessionSVG(o) {
    const labels = ["Review", "New slides", "Practise", "Mixed", "Note"], nums = ["I", "II", "III", "IV", "V"];
    const g = 5, y0 = 18, mid = y0 + 2 * g, sz = 4 * g, W = Math.max(300, o.W), bw = (W - 8) / 5, phone = W < 560;
    let s = lines5(0, W - 4, y0, g) + bar(0, y0, g, "barline strong");
    for (let i = 0; i < 5; i++) {
      const a = i * bw, b = (i + 1) * bw, cx = a + (phone ? 12 : 26);
      const st = i < o.step ? "done" : i === o.step ? "current" : "todo";
      s += word(nums[i], a + 8, y0 - 6, `it num-lbl ${st === "current" ? "acc" : ""}`);
      if (st === "done") s += glyph(SG.black, cx, mid, sz, "ink");
      else if (st === "current") { s += glyph(SG.black, cx, mid, sz, "acc"); s += glyph(SG.accent, cx, y0 - 3, sz, "acc"); }
      else s += glyph(SG.rWhole, cx + .5, y0 + g, sz, "ink2");
      if (!phone) {
        s += word(labels[i], cx + 18, mid + 4, `sess-lbl ${st}`);
        if (o.durs && o.durs[i]) s += word(o.durs[i], b - 12, mid + 4, "sess-dur num", "end");
      } else s += word(labels[i], a + bw / 2 + 6, y0 + 4 * g + 13, `sess-lbl ${st}`, "middle");
      if (i < 4) s += bar(b, y0, g);
      else s += finalBar(b - 4, y0, g);
      if (o.breathAfter === i) s += glyph(SG.breath, b - 7, y0 - 3, sz, "acc");
    }
    if (!phone) s += word("attacca", 2, y0 + 4 * g + 14, "it tiny soft");
    return `<svg class="sess-svg" aria-hidden="true" focusable="false" width="${r1(W)}" height="${phone ? 58 : 52}" viewBox="0 0 ${r1(W)} ${phone ? 58 : 52}">${s}</svg>`;
  }

  // ---------------------------------------------------------------- the return rhythm: the review rule, drawn as a rule
  // Five returns at 1 · 3 · 7 · 14 · 30 days, rests growing between them, a final barline, "retires". Never an item's step.
  function returnRhythmSVG(o = {}) {
    const W = Math.max(300, o.W || 520), g = 6, y0 = 22, mid = y0 + 2 * g, sz = 4 * g, bot = y0 + 4 * g;
    const k = (W - 86) / 434;
    const xs = [24, 84, 168, 284, 434].map((x) => 24 + (x - 24) * k), lbl = ["tomorrow", "+3 days", "+7", "+14", "+30"];
    const rests = [[SG.rQuarter], [SG.rHalf], [SG.rWhole, SG.rHalf], [SG.rWhole, SG.rWhole]];
    let s = lines5(0, W - 60, y0, g) + bar(0, y0, g, "barline strong");
    xs.forEach((x, i) => {
      s += `<g class="rh-note" style="--i:${i}">` + glyph(SG.nQuarter, x, mid, sz, i === 0 ? "acc" : "ink") +
        word(lbl[i], x + 6, bot + 18, `lyric ${i === 0 ? "acc" : ""}`, "middle");
      if (i < 4) {
        const r = rests[i], span = xs[i + 1] - x - 16;
        r.forEach((ch, j) => { s += glyph(ch, x + 18 + (span / (r.length + 1)) * (j + 1) - 6, ch === SG.rWhole ? y0 + g : mid, sz, "ink2"); });
      }
      s += "</g>";
    });
    s += `<g class="rh-note" style="--i:5">${finalBar(W - 60, y0, g)}${word("retires", W - 50, mid + 5, "it lbl")}</g>`;
    return `<svg class="rhythm-svg" aria-hidden="true" focusable="false" width="${r1(W)}" height="70" viewBox="0 0 ${r1(W)} 70">${s}</svg>`;
  }

  // ---------------------------------------------------------------- slurs
  // A phrase slur over a run of inline boxes: one arc per line box, open-ended where the sentence wraps. rects: the
  // client rects, L: the layer's rect. Returns path data.
  function slurPath(rects, L, cap = 7) {
    const lines = [];
    rects.filter((r) => r.width > 2).forEach((r) => {
      const ln = lines.find((l) => Math.abs(l.top - r.top) < 6);
      if (ln) { ln.left = Math.min(ln.left, r.left); ln.right = Math.max(ln.right, r.right); ln.top = Math.min(ln.top, r.top); }
      else lines.push({ top: r.top, left: r.left, right: r.right });
    });
    lines.sort((a, b) => a.top - b.top);
    let d = "";
    lines.forEach((l, i) => {
      const x1 = l.left - L.left + 1, x2 = l.right - L.left - 1, y = l.top - L.top + cap, h = Math.min(8, 3 + (x2 - x1) / 60);
      if (x2 - x1 < 4) return;
      const first = i === 0, last = i === lines.length - 1;
      const y1 = first ? y : y - h * .85, y2 = last ? y : y - h * .85;
      d += `M${r1(x1)},${r1(y1)} C${r1(x1 + (x2 - x1) * .18)},${r1(y - h)} ${r1(x2 - (x2 - x1) * .18)},${r1(y - h)} ${r1(x2)},${r1(y2)} `;
    });
    return d.trim();
  }
  // One arc over a whole block (a table, a formula, a drawing): 2 px over its top edge, 12 px high.
  function blockSlur(r, L) {
    const x1 = r.left - L.left + 4, x2 = r.right - L.left - 4, y = r.top - L.top - 2;
    return `M${r1(x1)},${r1(y)} C${r1(x1 + (x2 - x1) * .18)},${r1(y - 12)} ${r1(x2 - (x2 - x1) * .18)},${r1(y - 12)} ${r1(x2)},${r1(y)}`;
  }

  return { SG, esc, glyph, word, lines5, bar, repStart, repEnd, finalBar, mmr, courseStave, compactStave, scoreSystem,
    drawDot, drawDots, stripSVG, stripBars, miniSVG, sessionSVG, returnRhythmSVG, slurPath, blockSlur };
})();
