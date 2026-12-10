// Themes: the same Yellow Room, lit differently. Loaded in <head> before anything is drawn, so the page never flashes
// the wrong colours. Chosen in the app from ⋯ → Theme and applied at once; kept per browser (a phone and a laptop can
// differ) and followed by this browser's other tabs.
//
// Nothing here is a hand-written palette. style.css holds the design's two lights, Day and Night (picked by
// <html data-mode>); every theme is a combination of four settings, and its colours are computed from Day or Night:
//   mode      light (from Day) or dark (from Night)
//   room      the colour of the room's light: every surface, ink and shadow turned to that hue (OKLCH, so each
//             colour keeps its lightness and the design's light/dark structure stays exactly as it was)
//   lamp      the colour of the lamps, the primary key and the night glow round the slide
//   contrast  soft, standard or high: surfaces and ink pushed together or apart
// Then every text/background pair is checked and nudged until it reads (WCAG ratios, higher for high contrast), so
// any combination, including one the student makes, stays legible. The result is set as custom properties on <html>;
// Day and Night themselves set none, so they are exactly the stylesheet's colours.
//
// The named themes are saved combinations; "custom" is the student's own (⋯ → Theme → Make your own). "auto" follows
// the system: Day or Night, and their high-contrast versions when the system asks for more contrast. A change of
// choice or of colours fires a "themechange" event on window.
"use strict";

const TutrTheme = window.TutrTheme = (() => {
  // The colours a room or a lamp can take: OKLCH hues. Amber is the design's own (no change); neutral keeps amber's
  // hue with almost no colour (rooms only).
  const HUES = [
    { id: "amber", name: "Amber", h: null },
    { id: "orange", name: "Orange", h: 50 },
    { id: "red", name: "Red", h: 27 },
    { id: "rose", name: "Rose", h: 5 },
    { id: "plum", name: "Plum", h: 335 },
    { id: "lilac", name: "Lilac", h: 305 },
    { id: "indigo", name: "Indigo", h: 280 },
    { id: "blue", name: "Blue", h: 250 },
    { id: "teal", name: "Teal", h: 205 },
    { id: "green", name: "Green", h: 150 },
    { id: "olive", name: "Olive", h: 115 },
    { id: "neutral", name: "Neutral", h: null, tint: 0.12 },
  ];
  const CONTRASTS = [
    { id: "soft", name: "Softer" },
    { id: "standard", name: "Standard" },
    { id: "high", name: "Higher" },
  ];
  const P = (mode, room = "amber", lamp = "amber", contrast = "standard") => ({ mode, room, lamp, contrast });
  const THEMES = [
    { id: "auto", name: "Auto", note: "Day or Night, following your system" },
    { id: "day", name: "Day", note: "The bay lit: honey light, the original look", p: P("light") },
    { id: "day-contrast", name: "Day, high contrast", note: "Darker ink and firmer edges on brighter paper", p: P("light", "amber", "amber", "high") },
    { id: "dusk", name: "Dusk", note: "Dimmer, softer daylight: less glare", p: P("light", "amber", "amber", "soft") },
    { id: "paper", name: "Paper", note: "Plain daylight, amber lamps", p: P("light", "neutral") },
    { id: "cleanroom", name: "Cleanroom", note: "Cool blue-white light", p: P("light", "blue", "blue") },
    { id: "sage", name: "Sage", note: "A soft green studio", p: P("light", "green", "green") },
    { id: "rose", name: "Rose", note: "Blush light, rose lamps", p: P("light", "rose", "rose") },
    { id: "lilac", name: "Lilac", note: "Pale violet light", p: P("light", "lilac", "lilac") },
    { id: "night", name: "Night", note: "The bay after dark: umber, the slide glowing amber", p: P("dark") },
    { id: "night-contrast", name: "Night, high contrast", note: "Near-black room, bright ink, firmer edges", p: P("dark", "amber", "amber", "high") },
    { id: "sodium", name: "Sodium", note: "A deep orange night lamp", p: P("dark", "orange", "orange") },
    { id: "graphite", name: "Graphite", note: "Neutral grey night, amber lamps", p: P("dark", "neutral") },
    { id: "indigo", name: "Indigo", note: "Deep blue night, amber lamps", p: P("dark", "indigo") },
    { id: "lagoon", name: "Lagoon", note: "Dark teal water, teal lamps", p: P("dark", "teal", "teal") },
    { id: "forest", name: "Forest", note: "Dark green, olive lamps", p: P("dark", "green", "olive") },
    { id: "plum", name: "Plum", note: "Dark purple, plum lamps", p: P("dark", "plum", "plum") },
    { id: "safelight", name: "Safelight", note: "A darkroom's red light", p: P("dark", "red", "red") },
    { id: "custom", name: "Your own", note: "Made below: light, room, lamp and contrast" },
  ];
  const KEY = "theme", CUSTOM = "themeCustom";
  const byId = (id) => THEMES.find((t) => t.id === id);
  const hue = (id) => HUES.find((x) => x.id === id) || HUES[0];
  const root = document.documentElement;
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const more = matchMedia("(prefers-contrast: more)");

  // ---------------------------------------------------------------- colour maths (sRGB <-> OKLCH)
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const gam = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
  function toLch({ r, g, b }) {
    const [R, G, B] = [r, g, b].map((v) => lin(v / 255));
    const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
    const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
    const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
    const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
    const Bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    return { L, C: Math.hypot(A, Bb), H: ((Math.atan2(Bb, A) * 180) / Math.PI + 360) % 360 };
  }
  function rawRgb(L, C, H) {
    const A = C * Math.cos((H * Math.PI) / 180), Bb = C * Math.sin((H * Math.PI) / 180);
    const l = (L + 0.3963377774 * A + 0.2158037573 * Bb) ** 3;
    const m = (L - 0.1055613458 * A - 0.0638541728 * Bb) ** 3;
    const s = (L - 0.0894841775 * A - 1.2914855480 * Bb) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  }
  // Back to sRGB; a colour outside the screen's range loses chroma (not lightness or hue) until it fits.
  function fromLch(L, C, H) {
    L = Math.min(1, Math.max(0, L));
    let lo = 0, hi = C, rgb = rawRgb(L, C, H);
    const ok = (c) => c.every((v) => v >= -0.0005 && v <= 1.0005);
    if (!ok(rgb)) {
      for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; if (ok(rawRgb(L, mid, H))) lo = mid; else hi = mid; }
      rgb = rawRgb(L, lo, H);
    }
    const [r, g, b] = rgb.map((v) => Math.round(gam(Math.min(1, Math.max(0, v))) * 255));
    return { r, g, b };
  }
  const COLOURS = /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\([^)]*\)/g;
  const HAS_COLOUR = /#[0-9a-fA-F]{3,6}\b|rgba?\(/;
  function parse(s) {
    if (s[0] === "#") {
      const x = s.length === 4 ? s.slice(1).split("").map((c) => c + c).join("") : s.slice(1, 7);
      return { r: parseInt(x.slice(0, 2), 16), g: parseInt(x.slice(2, 4), 16), b: parseInt(x.slice(4, 6), 16), a: 1 };
    }
    const n = s.match(/[\d.]+/g).map(Number);
    return { r: n[0], g: n[1], b: n[2], a: n.length > 3 ? n[3] : 1 };
  }
  const hex = (v) => v.toString(16).padStart(2, "0");
  const fmt = ({ r, g, b, a }) => (a < 1 ? `rgba(${r}, ${g}, ${b}, ${+a.toFixed(3)})` : `#${hex(r)}${hex(g)}${hex(b)}`.toUpperCase());
  const lum = ({ r, g, b }) => { const [R, G, B] = [r, g, b].map((v) => lin(v / 255)); return 0.2126 * R + 0.7152 * G + 0.0722 * B; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const single = (v) => /^(#[0-9a-fA-F]{3,6}|rgba?\([^)]*\))$/.test(v);

  // ---------------------------------------------------------------- the two lights, read from style.css
  let BASE = null;
  function base() {
    if (BASE) return BASE;
    const day = {}, night = {};
    for (const sheet of document.styleSheets) {
      let rules;
      try { rules = sheet.cssRules; } catch { continue; }
      for (const r of rules || []) {
        if (!r.style || !r.selectorText || !r.style.getPropertyValue("--bay")) continue;
        const into = /data-mode="dark"/.test(r.selectorText) ? night : /^:root\b/.test(r.selectorText) ? day : null;
        if (!into) continue;
        for (const name of r.style) if (name.startsWith("--")) into[name] = r.style.getPropertyValue(name).trim();
      }
    }
    if (!day["--bay"] || !night["--bay"]) return null;   // the stylesheet isn't there: the CSS colours stand
    BASE = { light: day, dark: { ...day, ...night } };
    return BASE;
  }

  // Which tokens are the lamp's (the rest are the room's). At night the slide's glow, the pool of light and the dots
  // of the stage bed are lamp light too.
  const LAMP = new Set(["--lamp", "--lamp-core", "--lamp-rim", "--lamp-ring", "--go", "--go-hi", "--go-hover", "--go-sheen", "--go-glow", "--ink-ring"]);
  const LAMP_DARK = new Set(["--slide-shadow", "--pool", "--grid-dot"]);
  const FILTER = /sepia|hue-rotate/;

  const identity = (p) => p.room === "amber" && p.lamp === "amber" && p.contrast === "standard";
  const memo = new Map();

  // The full set of colour tokens for a combination (every one, so a swatch shows it whatever it sits in).
  function tokens(p) {
    const b = base();
    if (!b) return {};
    const key = JSON.stringify(p);
    if (memo.has(key)) return memo.get(key);
    const darkMode = p.mode === "dark";
    const src = b[darkMode ? "dark" : "light"];
    const bay = toLch(parse(src["--bay"])), lamp = toLch(parse(src["--lamp"]));
    const R = hue(p.room), Lm = hue(p.lamp);
    const dRoom = R.h == null ? 0 : R.h - bay.H;
    const tint = R.tint != null ? R.tint : R.h == null ? 1 : darkMode ? 1.7 : 1;
    const dLamp = Lm.h == null ? 0 : Lm.h - lamp.H;
    const c = p.contrast;

    // Lightness for contrast: surfaces and ink pushed apart (high) or together (soft). Translucent colours (shadows,
    // highlights, edges) change strength instead.
    function light(L) {
      if (c === "high") return darkMode ? (L <= 0.5 ? L * 0.62 : L + (1 - L) * 0.55) : (L >= 0.6 ? L + (1 - L) * 0.45 : L * 0.55);
      if (c === "soft") return darkMode ? (L <= 0.5 ? L + 0.035 : L - (L - 0.6) * 0.14) : (L >= 0.6 ? L - 0.055 : L + (0.5 - L) * 0.12);
      return L;
    }
    const alpha = (a) => (a >= 1 ? 1 : c === "high" ? Math.min(0.92, a * 1.45) : c === "soft" ? a * 0.85 : a);
    const roomColour = (col) => {
      const o = toLch(col);
      if (o.C < 0.003) return { ...fromLch(col.a < 1 ? o.L : light(o.L), o.C, o.H), a: alpha(col.a) };   // greys stay grey
      const L = col.a < 1 ? o.L : light(o.L);
      return { ...fromLch(L, o.C * tint * (c === "soft" ? 0.85 : 1), o.H + dRoom), a: alpha(col.a) };
    };
    const lampColour = (col) => { const o = toLch(col); return { ...fromLch(o.L, o.C, o.H + dLamp), a: col.a }; };

    const out = {};
    for (const [name, v] of Object.entries(src)) {
      if (FILTER.test(v)) {                      // the room light on drawings: a filter, turned to the room's hue
        let f = /hue-rotate\(/.test(v) ? v.replace(/hue-rotate\((-?[\d.]+)deg\)/, (_, d) => `hue-rotate(${Math.round(+d + dRoom)}deg)`)
          : dRoom ? `${v} hue-rotate(${Math.round(dRoom)}deg)` : v;
        if (tint < 1) f += ` saturate(${Math.max(0.15, tint * 2).toFixed(2)})`;
        out[name] = f;
        continue;
      }
      if (!HAS_COLOUR.test(v)) continue;
      const lampy = LAMP.has(name) || (darkMode && LAMP_DARK.has(name));
      out[name] = v.replace(COLOURS, (m) => fmt(lampy ? lampColour(parse(m)) : roomColour(parse(m))));
    }

    // Every text/background pair must read: move one side's lightness away from the other until it does.
    const need = c === "high" ? { t: 12, t2: 7, t3: 4.5, go: 7 } : { t: 7, t2: 4.5, t3: 3, go: 4.5 };
    const PAIRS = [["--ink", "--bay", need.t, 0], ["--ink", "--paper", need.t, 0], ["--ink", "--well", need.t, 0],
      ["--ink-2", "--paper", need.t2, 0], ["--ink-2", "--bay", need.t2, 0], ["--ink-3", "--paper", need.t3, 0],
      ["--key-ink", "--key-bot", 7, 0], ["--key-ink", "--key-top", 7, 0], ["--window-ink", "--window", 7, 0],
      ["--canvas-ink", "--canvas", need.t, 0], ["--canvas-ink", "--canvas-dim", need.t, 0], ["--canvas-line", "--canvas", need.t2, 0],
      ["--lit-ink", "--lit", 7, 1], ["--band-ink", "--band", 7, 1], ["--lit-strong-ink", "--lit-strong", 7, 1], ["--go-ink", "--go", need.go, 1]];
    for (const [fg, bg, min, moveBg] of PAIRS) {
      if (!single(out[fg] || "") || !single(out[bg] || "")) continue;
      const mv = moveBg ? bg : fg, other = moveBg ? fg : bg;
      let col = parse(out[mv]);
      const ref = parse(out[other]);
      if (col.a < 1 || ref.a < 1 || ratio(col, ref) >= min) continue;
      const o = toLch(col), dir = o.L >= toLch(ref).L ? 1 : -1;
      let L = o.L;
      for (let i = 0; i < 100 && ratio(col, ref) < min && L > 0 && L < 1; i++) {
        L += dir * 0.01;
        col = { ...fromLch(L, o.C, o.H), a: 1 };
      }
      out[mv] = fmt(col);
    }
    memo.set(key, out);
    return out;
  }

  // ---------------------------------------------------------------- the choice
  let memoChoice = null, memoCustom = null;    // when this browser can't store them (private mode): this page only
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  function get() { const v = memoChoice || read(KEY); return byId(v) ? v : "auto"; }
  function clean(p) {
    p = p && typeof p === "object" ? p : {};
    const lampHue = hue(p.lamp).id;
    return { mode: p.mode === "dark" ? "dark" : "light", room: hue(p.room).id, lamp: lampHue === "neutral" ? "amber" : lampHue,
      contrast: CONTRASTS.some((x) => x.id === p.contrast) ? p.contrast : "standard" };
  }
  function custom() { return clean(memoCustom || read(CUSTOM) || resolve("auto").p); }
  // The theme a choice shows now (auto: Day or Night, high contrast when asked).
  function resolve(id = get()) {
    if (id === "auto") return byId((dark.matches ? "night" : "day") + (more.matches ? "-contrast" : ""));
    return byId(id) || byId("day");
  }
  // A choice's settings: mode, room, lamp, contrast.
  function params(id = get()) { return id === "custom" ? custom() : { ...resolve(id).p }; }

  const onRoot = new Set();
  let lastKey = null;
  function apply() {
    const id = get(), p = params(id), shown = resolve(id);
    for (const name of onRoot) root.style.removeProperty(name);
    onRoot.clear();
    root.dataset.mode = p.mode;
    root.dataset.theme = shown.id;
    if (!identity(p)) for (const [name, v] of Object.entries(tokens(p))) { root.style.setProperty(name, v); onRoot.add(name); }
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = p.mode;
    const key = `${id}|${JSON.stringify(p)}`;
    if (key !== lastKey) {
      lastKey = key;
      window.dispatchEvent(new CustomEvent("themechange", { detail: { id: shown.id, chosen: id, mode: p.mode, params: p } }));
    }
  }
  function set(id) {
    if (!byId(id)) return;
    memoChoice = write(KEY, id) ? null : id;
    apply();
  }
  // Change the student's own theme (any of mode, room, lamp, contrast) and show it.
  function setCustom(change) {
    const p = clean({ ...custom(), ...change });
    memoCustom = write(CUSTOM, p) ? null : p;
    memoChoice = write(KEY, "custom") ? null : "custom";
    apply();
  }
  // How a combination looks, for a swatch: its mode and every colour token, as inline style.
  function look(p) {
    p = clean(p);
    const b = base();
    const vars = identity(p) && b ? Object.fromEntries(Object.entries(b[p.mode]).filter(([, v]) => HAS_COLOUR.test(v) || FILTER.test(v))) : tokens(p);
    return { mode: p.mode, style: Object.entries(vars).map(([k, v]) => `${k}: ${v}`).join("; ") };
  }

  for (const q of [dark, more]) if (q.addEventListener) q.addEventListener("change", apply);
  window.addEventListener("storage", (e) => { if (e.key === KEY || e.key === CUSTOM) apply(); });   // another tab
  apply();

  return { THEMES, HUES, CONTRASTS, get, set, custom, setCustom, resolve, params, look,
    isDark: () => root.dataset.mode === "dark" };
})();
