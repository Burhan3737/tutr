// Themes: the same Yellow Room, lit differently. Loaded in <head> before anything is drawn, so the page never flashes
// the wrong colours. The choice is kept per browser (a phone and a laptop can differ) and changes live from the
// ⋯ menu → Theme; nothing is restarted or reloaded.
//
// <html data-theme="<id>" data-mode="light|dark"> is what the stylesheet reads: data-theme picks the palette (the
// tokens in style.css §2), data-mode the handful of rules that differ between light and dark palettes. "auto" is
// never written to data-theme: it resolves to Day or Night from the system setting, and to their high-contrast
// versions when the system asks for more contrast. A change of choice or of palette fires a "themechange" event on window.
"use strict";

const TutrTheme = window.TutrTheme = (() => {
  const THEMES = [
    { id: "auto", name: "Auto", note: "Day or Night, following your system" },
    { id: "day", name: "Day", mode: "light", note: "The bay lit: honey light, the original look" },
    { id: "night", name: "Night", mode: "dark", note: "The bay after dark: umber, the slide glowing amber" },
    { id: "day-contrast", name: "Day, high contrast", mode: "light", note: "Darker ink and firmer edges on brighter paper" },
    { id: "night-contrast", name: "Night, high contrast", mode: "dark", note: "Near-black room, bright ink, firmer edges" },
    { id: "dusk", name: "Dusk", mode: "light", note: "Dimmer, softer daylight: less glare" },
    { id: "sodium", name: "Sodium", mode: "dark", note: "A deep orange night lamp" },
  ];
  const KEY = "theme";
  const root = document.documentElement;
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const more = matchMedia("(prefers-contrast: more)");
  const byId = (id) => THEMES.find((t) => t.id === id);
  let memo = null;      // the choice, when this browser can't store it (private mode): this page only
  let last = null;      // the choice last applied

  function chosen() {
    try { const v = JSON.parse(localStorage.getItem(KEY)); return byId(v) ? v : "auto"; } catch { return "auto"; }
  }
  function resolve(id) {
    if (id !== "auto" && byId(id)) return byId(id);
    return byId((dark.matches ? "night" : "day") + (more.matches ? "-contrast" : ""));
  }
  function apply() {
    const t = resolve(get());
    const changed = root.dataset.theme !== t.id || last !== get();
    last = get();
    root.dataset.theme = t.id;
    root.dataset.mode = t.mode;
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = t.mode;
    if (changed) window.dispatchEvent(new CustomEvent("themechange", { detail: { id: t.id, mode: t.mode, chosen: get() } }));
  }
  function set(id) {
    if (!byId(id)) return;
    memo = null;
    try { localStorage.setItem(KEY, JSON.stringify(id)); } catch { memo = id; }
    apply();
  }
  function get() { return memo || chosen(); }

  for (const q of [dark, more]) if (q.addEventListener) q.addEventListener("change", apply);
  // Another tab of this browser changed the theme: follow it.
  window.addEventListener("storage", (e) => { if (e.key === KEY) apply(); });
  apply();

  return { THEMES, get, set, resolve: (id = get()) => resolve(id), isDark: () => root.dataset.mode === "dark" };
})();
