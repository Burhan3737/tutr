// Tutr — slide-first study with a tutor. Course → Topic → Deck → Slide.
// Routes (hash): "" home · c=ID course · c=ID&d=TAG&s=N slide · c=ID&notes=PATH class notes ·
//                review=ID reviews · upload=PID phone photo page
"use strict";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "html") e.innerHTML = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : String(k));
  return e;
};
// Let replaceChildren/append skip null/false, so "cond ? el : null" can be passed straight in.
for (const proto of [Element.prototype, DocumentFragment.prototype]) {
  for (const name of ["replaceChildren", "append"]) {
    const orig = proto[name];
    proto[name] = function (...kids) { return orig.apply(this, kids.flat().filter((k) => k != null && k !== false)); };
  }
}
const store = {
  get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const isPhone = () => matchMedia("(max-width: 760px)").matches;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// Yellow Room: the world's icons and objects (world.js), and whether motion is wanted at all.
const ico = (name, cls) => YR.ico(name, cls);
const stillMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const lampEl = (on = true, cls = "") => h("span", { class: `lamp${on ? " on" : ""}${cls ? " " + cls : ""}`, "aria-hidden": "true" });

async function api(path, body, ms = 0) {
  const opt = body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {};
  const ctl = ms ? new AbortController() : null, timer = ctl && setTimeout(() => ctl.abort(), ms);   // ms: give up after
  if (ctl) opt.signal = ctl.signal;
  let r;
  try { r = await fetch(path, opt); } catch { throw new Error("The hub isn't responding. Start it again with start.bat, then retry."); } finally { clearTimeout(timer); }
  const data = await r.json().catch(() => ({}));
  if (!r.ok || data.error) throw new Error(data.error || "Something went wrong. Try again.");
  return data;
}

// POST that streams: the server sends "status" lines and "text" deltas as Server-Sent Events, then
// "done" with the final result (or "error"). on = { status(text), text(delta) }. An aborted signal rejects with
// the browser's AbortError (callers ignore it: whoever aborted already moved on).
const isAbort = (e) => e && e.name === "AbortError";
async function apiStream(path, body, on = {}, signal = undefined) {
  let r;
  try {
    r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, stream: true }), signal });
  } catch (e) { if (isAbort(e)) throw e; throw new Error("The hub isn't responding. Start it again with start.bat, then retry."); }
  if (!r.ok || !(r.headers.get("content-type") || "").includes("event-stream")) {
    const data = await r.json().catch(() => ({}));
    throw new Error(data.error || "Something went wrong. Try again.");
  }
  const reader = r.body.getReader(), dec = new TextDecoder();
  let buf = "", final = null;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const chunk = buf.slice(0, i);
      buf = buf.slice(i + 2);
      let ev = "message", data = "";
      for (const line of chunk.split("\n")) {
        if (line.startsWith("event: ")) ev = line.slice(7);
        else if (line.startsWith("data: ")) data += line.slice(6);
      }
      const val = data ? JSON.parse(data) : null;
      if (ev === "done") final = val;
      else if (ev === "error") throw new Error((val && val.error) || "Something went wrong. Try again.");
      else if (on[ev]) on[ev](val);
    }
  }
  if (!final) throw new Error("The answer was cut off. Try again.");
  return final;
}

const APP = {
  home: null, courses: {}, deck: null, n: 1, tutor: "closed", pending: null, text: false, zoom: false,
  model: null, models: [], phoneUrl: null, scope: store.get("scope", "slide"),
  session: store.get("session", null),
};
const STEPS = [["review", "Review"], ["new", "New slides"], ["practise", "Practise"], ["mix", "Mixed"], ["note", "Note"]];

// ------------------------------------------------------------ markdown + math

// A cue in an answer, [#left]: lights up that part of the answer's drawing; [#@3]: puts its running visualization
// (anim.js) at step 3. Never shown as text.
const CUE_ID = "(?:[A-Za-z][\\w-]{0,40}|@\\d{1,3})";
const CUE = new RegExp(`\\[#(${CUE_ID})\\]`, "g");
const CUE_ANY = new RegExp(`[ \\t]?\\[#${CUE_ID}\\]`, "g");
const uncue = (t) => String(t || "").replace(CUE_ANY, "");
const CUE_ONLY = new RegExp(`^([ \\t]*\\[#${CUE_ID}\\])*[ \\t]*$`);         // nothing but cues
const CUE_LEAD = new RegExp(`^(\\[#${CUE_ID}\\][ \\t]*)*`);                  // the cues a line goes on with

// A spoken line, [say: …], on its own line before a table, formula, working, code block or drawing: what the voice
// says in its place. Never shown, copied or printed; inside a code fence it is code and stays as written.
const SAY = /^[ \t]*\[say:[ \t]*([^\]\n]{1,400})\][ \t]*$/gm;
const SAY_OR_FENCE = new RegExp(`(\`\`\`|~~~)[\\s\\S]*?(?:\\1|(?![\\s\\S]))|${SAY.source}(?:\\r?\\n|(?![\\s\\S]))`, "gm");
const unsay = (t) => String(t || "").replace(SAY_OR_FENCE, (m, fence) => (fence ? m : ""));
// Text still streaming in, without the half cue or half spoken line at its end (final: only a spoken line's half).
const halfCut = (t, final = false) => (final ? t : t.replace(/\[(#[\w@-]*)?$/, "")).replace(/(^|\n)[ \t]*\[(?:say:[^\]\n]*|s|sa|say)$/, "$1");

function renderMd(md, courseId) {
  const code = [], math = [];
  let src = String(md || "").replace(/```[\s\S]*?```|`[^`\n]+`/g, (m) => { code.push(m); return `CODETOKEN${code.length - 1}X`; });
  src = unsay(uncue(src));
  // [[term]] becomes a button that explains the term in a side question (openSide), its maths still rendered.
  const terms = [];
  src = src.replace(/\[\[([^[\]\n]{1,120}?)\]\]/g, (_, t) => { terms.push(t); return `TERMOPEN${terms.length - 1}X${t}TERMCLOSEX`; });
  src = src.replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => { math.push([t, true]); return `MATHTOKEN${math.length - 1}X`; });
  src = src.replace(/(^|[^\\$])\$([^\s$](?:[^$\n]*?[^\s$])?)\$(?!\d)/g, (_, pre, t) => { math.push([t, false]); return `${pre}MATHTOKEN${math.length - 1}X`; });
  // ||hidden answer|| becomes a blurred span you click to reveal (works inside lists and around maths).
  src = src.replace(/\|\|([^|\n][^\n]*?)\|\|/g, '<span class="spoiler" tabindex="0" role="button" title="Click to show the answer">$1</span>');
  src = src.replace(/CODETOKEN(\d+)X/g, (_, i) => code[+i]);
  const box = document.createElement("div");
  box.innerHTML = marked.parse(src, { gfm: true, breaks: false });
  box.innerHTML = box.innerHTML.replace(/MATHTOKEN(\d+)X/g, (_, i) => {
    const [tex, display] = math[+i];
    try { return katex.renderToString(tex, { displayMode: display, throwOnError: false }); } catch { return esc(tex); }
  });
  if (terms.length) box.innerHTML = box.innerHTML
    .replace(/TERMOPEN(\d+)X/g, (_, i) => `<button class="term" type="button" title="Explain this on the side" data-term="${esc(terms[+i])}">`)
    .replace(/TERMCLOSEX/g, "</button>");
  const openFence = (String(md || "").match(/^ {0,3}```/gm) || []).length % 2 === 1;   // still streaming in
  enhanceVisuals(box, openFence);   // ```mermaid / ```svg / ```plot become drawings (visuals.js)
  box.querySelectorAll("a[href]").forEach((a) => {
    if (/^https?:/.test(a.getAttribute("href"))) {
      a.target = "_blank"; a.rel = "noopener";
      try { if (a.textContent.trim() === a.href || /^https?:/.test(a.textContent)) a.textContent = new URL(a.href).hostname.replace(/^www\./, ""); } catch { /* keep */ }
    }
  });
  if (courseId) linkCitations(box, courseId);
  return box;
}

function courseTags(courseId) {
  const c = APP.courses[courseId];
  return c ? [...c.topics.flatMap((t) => t.decks), ...(c.practice || [])].map((d) => d.tag) : [];
}

// [S&D-2 s14] / [S&D-2 s14–s16] become chips that open the slide.
function linkCitations(root, courseId) {
  const tags = courseTags(courseId).sort((a, b) => b.length - a.length).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!tags.length) return;
  const re = new RegExp(`\\[(${tags.join("|")}) s(\\d+)([^\\]]*)\\]`, "g");
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => n.parentElement.closest("code,pre,.katex,a,button") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  });
  const nodes = [];
  while (walker.nextNode()) { re.lastIndex = 0; if (re.test(walker.currentNode.nodeValue)) nodes.push(walker.currentNode); }
  for (const node of nodes) {
    const frag = document.createDocumentFragment();
    const text = node.nodeValue;
    let last = 0;
    re.lastIndex = 0;
    for (let m; (m = re.exec(text));) {
      frag.append(text.slice(last, m.index));
      const [tag, n] = [m[1], +m[2]];
      frag.append(h("button", { class: "cite", type: "button", title: `Open ${tag} slide ${n}`,
        "data-c": courseId, "data-d": tag, "data-s": String(n) }, m[0].slice(1, -1)));
      last = m.index + m[0].length;
    }
    frag.append(text.slice(last));
    node.replaceWith(frag);
  }
}

document.addEventListener("click", (e) => {
  const sp = e.target.closest(".spoiler");
  if (sp) { sp.classList.add("shown"); return; }
  const term = e.target.closest("button.term");
  if (term && !term.closest("#print-root")) { openSide({ anchor: term.dataset.term, para: paraOf(term), nested: !!term.closest(".side-sheet") }); return; }
  // A tap on the chat above the side sheet closes it (not the end of a drag that selected text, and not the panel's
  // header, actions or Ask box: Read, the scope switch and the like leave it open).
  if (APP.side && e.target.isConnected && !APP.side.el.contains(e.target) && e.target.closest("#thread")
      && getSelection().isCollapsed) closeSide();
  const c = e.target.closest(".cite[data-d]");
  if (c && !c.closest("#print-root")) go({ c: c.dataset.c, d: c.dataset.d, s: +c.dataset.s });
});

document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("spoiler")) { e.preventDefault(); e.target.classList.add("shown"); }
});
// A ⋯ menu closes on a click anywhere else.
document.addEventListener("click", (e) => { $$("details.more-menu[open]").forEach((d) => { if (!d.contains(e.target)) d.open = false; }); });

// Rendering Markdown with many formulas is the expensive part of a long chat, so finished answers
// are rendered once and reused (as HTML) whenever the thread is drawn again.
const MD_CACHE = new Map();
function renderMdCached(text, courseId) {
  const key = `${courseId}\u0000${text}`;
  const hit = MD_CACHE.get(key);
  const box = document.createElement("div");
  if (hit != null) { box.innerHTML = hit; return box; }
  const fresh = renderMd(text, courseId);
  MD_CACHE.set(key, fresh.innerHTML);
  if (MD_CACHE.size > 300) MD_CACHE.delete(MD_CACHE.keys().next().value);
  return fresh;
}

// ------------------------------------------------------------ routing

function params() { return Object.fromEntries(new URLSearchParams(location.hash.slice(1))); }
function go(p) {
  const hash = "#" + new URLSearchParams(Object.entries(p).filter(([, v]) => v != null && v !== "")).toString();
  if (location.hash === hash) route(); else location.hash = hash;
}

async function loadCourse(id, fresh) {
  if (!APP.courses[id] || fresh) APP.courses[id] = await api(`/api/course?id=${encodeURIComponent(id)}`);
  return APP.courses[id];
}

let routeToken = 0;
async function route() {
  const p = params();
  const token = ++routeToken;
  closeMenu();
  draftFollow(p.c || null);         // the Ask box's live draft is the course's (before the box is drawn)
  renderSessionBar();
  // A recording never outlives the page; speech carries on while staying in the course's slides (another deck, a citation).
  cancelDictation();
  if (!(APP.deck && p.c === APP.deck.course && p.d && $(".viewer"))) stopSpeaking();
  const main = $("#main");
  try {
    if (p.upload) await showUpload(p.upload);
    else if (p.chat) await showOldChat(p.chat, token);
    else if (p.review) await showReview(p.review, token);
    else if (p.c && p.d) await showViewer(p.c, p.d, +p.s || 0, token);
    else if (p.c && p.notes) await showNotes(p.c, p.notes, token);
    else if (p.c) await showCourse(p.c, token);
    else if (p.step === "note") showNoteStep();
    else await showHome(token);
  } catch (e) {
    if (token !== routeToken) return;
    main.replaceChildren(h("div", { class: "page fault" }, h("p", { class: "err" }, e.message)));   // a fault readout on the bay
  }
  if (token === routeToken) { renderSidenav(); applyTopChrome(); }
}

// ------------------------------------------------------------ topics sidebar
// Course → topics → decks (with state dots); the open deck lists its slides. Toggle with ☰ or "[".

APP.navOpen = store.get("navOpen", false) && !matchMedia("(max-width: 760px)").matches;
APP.snCollapsedDeck = null;

function toggleNav(open = !APP.navOpen) {
  APP.navOpen = open;
  if (!isPhone()) store.set("navOpen", open);
  renderSidenav();
}

// The course the page is in (null on the home page): the sidebar opens it and History lists only its chats.
function routeCourseId() {
  const p = params();
  return p.c || p.review || (APP.session && APP.session.course) || null;
}

// Every course, for the sidebar's course switcher; fetched once if the hub was opened straight into a course.
async function allCourses() {
  if (!APP.home) {
    APP.home = await api("/api/home");
    APP.home.courses.forEach((c) => { APP.courses[c.id] = APP.courses[c.id] || c; });
  }
  return APP.home.courses;
}

function sidenavCourseIds() {
  const cid = routeCourseId();
  if (cid) return [cid];
  return (APP.home ? APP.home.courses : Object.values(APP.courses)).map((c) => c.id);
}

async function renderSidenav() {
  const nav = $("#sidenav");
  $("#nav-btn").setAttribute("aria-expanded", String(APP.navOpen));
  document.body.classList.toggle("nav-open", APP.navOpen);
  $("#nav-scrim").hidden = !(APP.navOpen && isPhone());
  nav.hidden = !APP.navOpen || !!params().upload;
  if (nav.hidden) return;
  const p = params();
  const ids = sidenavCourseIds();
  let courses, others = [];
  try { courses = await Promise.all(ids.map((id) => loadCourse(id))); } catch { return; }
  if (routeCourseId()) {
    try { others = (await allCourses()).filter((c) => !ids.includes(c.id)); } catch { /* the switcher is optional */ }
  }
  const here = APP.deck && p.c === APP.deck.course && p.d === APP.deck.tag ? APP.deck : null;
  if (!here || APP.snCollapsedDeck !== `${here.course}\0${here.tag}`) APP.snCollapsedDeck = null;
  const parts = [];
  for (const c of courses) {
    parts.push(h("a", { class: "sn-course" + (p.c === c.id && !p.d ? " here" : ""), href: `#c=${encodeURIComponent(c.id)}` },
      h("b", {}, c.code), h("span", {}, c.title)));
    for (const t of c.topics) {
      const hasHere = here && t.decks.some((d) => d.tag === here.tag && c.id === here.course);
      const solved = t.decks.filter((d) => d.state === "solved").length;
      const box = h("details", { class: "sn-topic", open: hasHere || courses.length === 1 && !here ? true : hasHere },
        h("summary", {}, h("span", {}, t.name), h("span", { class: "sn-count" }, `${solved}/${t.decks.length}`)));
      box.append(...t.decks.flatMap((d) => sidenavDeck(c, d, here)));
      parts.push(box);
    }
    // Homework and practice exams: their own list under the topics, not a topic.
    if (c.practice?.length) parts.push(h("div", { class: "sn-practice" }, h("p", { class: "sn-label" }, "Practice"),
      ...c.practice.flatMap((d) => sidenavDeck(c, d, here))));
  }
  // Course switcher, pinned to the top so it stays in reach while a long slide list is scrolled.
  if (others.length) {
    const all = [...courses, ...others].sort((a, b) => a.code.localeCompare(b.code));
    parts.unshift(h("nav", { class: "sn-switch", "aria-label": "Courses" }, ...all.map((c) =>
      h("a", { class: ids.includes(c.id) ? "here" : "", href: `#c=${encodeURIComponent(c.id)}`, title: c.title,
        "aria-current": ids.includes(c.id) ? "page" : null }, c.code))));
  }
  nav.replaceChildren(...parts);
  const cur = $(".sn-slides:not([hidden]) .sn-slide.here", nav) || $(".sn-deck.here", nav);
  if (cur) cur.scrollIntoView({ block: "center" });
}

// How many slides of each deck have been seen (course id -> tag -> count), from the /api/deck replies this page has had:
// a die's colour is the share seen. Before a count is known, the deck's state stands in (YR.share).
APP.seen = {};
const seenOf = (course, d) => ({ ...d, seen: APP.seen[course] && APP.seen[course][d.tag] != null ? APP.seen[course][d.tag] : undefined });
const noteSeen = (course, tag, state) => {
  if (!state) return;
  (APP.seen[course] = APP.seen[course] || {})[tag] = Array.isArray(state.seen) ? state.seen.length : 0;
};
// A die's swatch (course page, sidebar): its thin-film colour, an ink corner when a review of it is due today.
function swatch(course, d, { title = null, due = 0 } = {}) {
  return h("span", { class: "swatch", title, style: `background:${YR.oxide(YR.share(seenOf(course, d)))}`, "data-tag": d.tag },
    due ? h("i", { class: "mini-ink" }) : null);
}

// A deck's sidebar link, plus its collapsible slide list when it's the open deck.
function sidenavDeck(c, d, here) {
  const isHere = here && here.tag === d.tag && here.course === c.id;
  const cells = [swatch(c.id, d), h("span", { class: "sn-tag" }, d.tag), h("span", { class: "sn-title" }, d.title),
    h("span", { class: "chip week" }, `W${d.week}`)];
  const title = `${d.title} · ${stateLabel(d.state)}`;
  if (!isHere) {
    return [h("a", { class: "sn-deck", href: `#c=${encodeURIComponent(c.id)}&d=${encodeURIComponent(d.tag)}&s=${d.last || 1}`, title }, ...cells)];
  }
  const key = `${c.id}\0${d.tag}`;
  const collapsed = APP.snCollapsedDeck === key;
  const list = h("ol", { class: "sn-slides", hidden: collapsed });
  for (const s of here.slides_text) {
    list.append(h("li", {}, h("a", { class: "sn-slide" + (s.n === APP.n ? " here" : ""), "data-n": String(s.n),
      href: `#c=${encodeURIComponent(c.id)}&d=${encodeURIComponent(d.tag)}&s=${s.n}`,
      onclick: (e) => { if (APP.deck === here) { e.preventDefault(); APP.n = s.n; showSlide(); if (APP.tutor === "open") updateTutorWhere(); else updateComposeHint(); if (isPhone()) toggleNav(false); } } },
      h("span", { class: "sn-n" }, String(s.n)), s.title || `Slide ${s.n}`)));
  }
  const btn = h("button", { class: "sn-deck here", type: "button", "aria-expanded": String(!collapsed), title,
    onclick: () => {
      const next = !list.hidden;
      list.hidden = next;
      btn.setAttribute("aria-expanded", String(!next));
      APP.snCollapsedDeck = next ? key : null;
    } }, ...cells);
  return [btn, list];
}

// Keep the highlighted slide in step with the viewer without rebuilding the sidebar.
function markSidenavSlide(n) {
  const nav = $("#sidenav");
  if (!nav || nav.hidden) return;
  let cur = null;
  $$(".sn-slide", nav).forEach((a) => { const on = +a.dataset.n === n; a.classList.toggle("here", on); if (on) cur = a; });
  if (cur && !cur.closest(".sn-slides")?.hidden) cur.scrollIntoView({ block: "nearest" });
}

$("#nav-btn").addEventListener("click", () => toggleNav());
$("#nav-scrim").addEventListener("click", () => toggleNav(false));
$("#sidenav").addEventListener("click", (e) => { if (isPhone() && e.target.closest("a")) toggleNav(false); });

function setCrumbs(...parts) {
  const nav = $("#crumbs");
  nav.replaceChildren();
  if (APP.session && !params().upload) {
    const c = APP.courses[APP.session.course];
    nav.append(h("span", { class: "here" }, `Session${c ? " · " + c.code : ""}`),
      h("button", { class: "key small end-session", type: "button", onclick: endSession }, "End session"));
    return;
  }
  parts.filter(Boolean).forEach((p, i, arr) => {
    if (i) nav.append(h("span", { class: "sep" }, "›"));
    nav.append(i === arr.length - 1 ? h("span", { class: "here" }, p.label) : h("a", { href: p.href }, p.label));
  });
}

// ------------------------------------------------------------ home

function whenText(a) {
  if (!a) return "";
  if (a.days == null) return a.date_text;
  const d = a.days === 0 ? "today" : a.days === 1 ? "tomorrow" : `${a.days} days`;
  return (a.approx ? "~" : "") + (a.days <= 1 ? d : `in ${d}`);
}

// The small wafer in a course link: its dies are the state dots (one titled die per lecture deck with more than one
// slide, nothing else titled inside), state-only colours under amber light.
function dotsFor(course) {
  return YR.waferMini(courseDeckOrder(course), 76);
}

// A course's dies: its lecture decks with more than one slide, in lecture order, as the wafer draws them.
// due: reviews due today by deck tag; covered: the next test's topics.
function courseDies(c, due = {}) {
  const covered = new Set(c.next ? c.next.topics : []);
  return courseDeckOrder(c).filter((d) => d.slides > 1).map((d) => ({ ...seenOf(c.id, d), due: due[d.tag] || 0, quiz: covered.has(d.topic) }));
}
// Each die's seen count (one read-only /api/deck per die, in parallel) and the reviews due today (one /api/reviews):
// the wafer is drawn from the course data first and put right when these land. Resolves to the due counts by tag and
// the due items, or null when the page moved on meanwhile.
async function waferData(c, token) {
  const tags = courseDeckOrder(c).filter((d) => d.slides > 1).map((d) => d.tag);
  const [items] = await Promise.all([
    api(`/api/reviews?course=${encodeURIComponent(c.id)}`).catch(() => []),
    ...tags.map((tag) => api(`/api/deck?course=${encodeURIComponent(c.id)}&tag=${encodeURIComponent(tag)}`)
      .then((r) => noteSeen(c.id, tag, r.state)).catch(() => {})),
  ]);
  if (token !== routeToken) return null;
  const due = {};
  for (const it of items || []) if (it.deck) due[it.deck] = (due[it.deck] || 0) + 1;
  return { due, items: items || [] };
}
const waferSize = (want, room) => YR.fitSize(want, room);

// Home → course: the clicked course's small wafer travels and grows into the course page's wafer (FLIP, non-blocking).
// Course or home → deck: a hairline keyline grows from the die (or row) to the slide's keyline.
let FLIP = null, GHOST = null;
document.addEventListener("click", (e) => {
  const row = e.target.closest?.(".course-row");
  if (row) { const w = $(".wafer-mini", row); FLIP = w ? { href: row.getAttribute("href"), rect: w.getBoundingClientRect(), at: Date.now() } : null; }
  const die = e.target.closest?.(".wafer-svg a.die, .deck-row, a.sn-deck");
  if (die) { const r = ($(".die-face rect", die) || die).getBoundingClientRect(); GHOST = { rect: r, at: Date.now() }; }
}, true);
function flipWafer(id, chuckEl) {
  const f = FLIP;
  FLIP = null;
  if (!f || !chuckEl || stillMotion() || Date.now() - f.at > 1500 || f.href !== `#c=${encodeURIComponent(id)}`) return;
  const to = chuckEl.getBoundingClientRect();
  if (!to.width) return;
  const k = f.rect.width / to.width;
  chuckEl.animate([{ transformOrigin: "0 0", transform: `translate(${f.rect.left - to.left}px, ${f.rect.top - to.top}px) scale(${k})` },
    { transformOrigin: "0 0", transform: "none" }], { duration: 240, easing: "cubic-bezier(.3,0,0,1)" });
  const rec = $(".cpage .record");
  rec?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "linear" });
}
function ghostKeyline(target) {
  const g = GHOST;
  GHOST = null;
  if (!g || !target || stillMotion() || Date.now() - g.at > 1500) return;
  const to = target.getBoundingClientRect();
  if (!to.width) return;
  const el = h("div", { class: "ghost-keyline", "aria-hidden": "true" });
  document.body.append(el);
  const box = (r) => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  const a = el.animate([{ ...box(g.rect), opacity: 1 }, { ...box(to), opacity: 1, offset: 0.75 }, { ...box(to), opacity: 0 }],
    { duration: 240, easing: "cubic-bezier(.3,0,0,1)" });
  a.onfinish = a.oncancel = () => el.remove();
}

async function showHome(token) {
  const data = await api("/api/home");
  if (token !== routeToken) return;
  setCrumbs();
  APP.home = data;
  data.courses.forEach((c) => { APP.courses[c.id] = c; });
  const main = $("#main");
  const sug = data.courses.find((c) => c.id === data.suggested) || data.courses[0];
  const page = h("div", { class: "home" });
  const room = main.clientWidth || innerWidth;
  if (sug) {
    const a = sug.next;
    // Left: the suggested course's wafer on its vacuum chuck, under the inspection lamp.
    const size = isPhone() ? Math.min(470, room - 32 - 46) : waferSize(470, Math.min(1320, room) - 128 - 56 - 440);
    const stage = h("div", { class: "chuck-stage" }, h("div", { class: "pool", "aria-hidden": "true" }));
    let chuck = YR.chuck(courseDies(sug), { size, course: sug.id, bracket: a ? a.name : "" });
    stage.append(chuck);
    // Right: the card. The caption is not a paragraph: the next-test line is the page's first <p>, the review line its second.
    const legend = h("div", { class: "scope" });
    const reading = h("div", { class: "reading", "aria-live": "off" });
    const fillLegend = (dies, items) => {
      const rows = [];
      if (a) {
        const cov = dies.filter((d) => d.quiz);
        const known = cov.length && cov.every((d) => d.seen != null);
        if (cov.length) rows.push(h("span", { class: "row" }, h("span", { class: "qb", "aria-hidden": "true" }),
          h("span", {}, h("b", {}, a.name), ` covers ${cov.map((d) => d.tag).join(", ")}`,
            known ? ` · ${cov.reduce((n, d) => n + d.seen, 0)} of ${cov.reduce((n, d) => n + d.slides, 0)} slides seen` : "")));
      }
      if (sug.reviews.count) {
        const on = [...new Set((items || []).map((it) => it.deck).filter(Boolean))];
        rows.push(h("span", { class: "row" }, h("span", { class: "inkdot", "aria-hidden": "true" }),
          h("span", {}, h("b", {}, `${sug.reviews.count} due today`), on.length ? ` on ${on.join(", ")}` : "")));
      }
      if (dies.length) rows.push(h("span", { class: "row" }, h("span", { class: "swatch", style: `background:${YR.oxide(0.5)}`, "aria-hidden": "true" }),
        h("span", {}, "Colour is how much of a deck you've seen: bare, then bronze, blue, gold when read")));
      if (dies.length && !isPhone()) rows.push(reading);
      legend.replaceChildren(...rows);
      legend.hidden = !rows.length;
    };
    fillLegend(courseDies(sug), null);
    const card = h("div", { class: "traveller paper" },
      h("div", { class: "caption" }, lampEl(!!a), "Next test"),
      h("p", { class: "next-line" + (a ? "" : " none") }, ...(a
        ? [h("b", {}, `${sug.code} ${a.name}`), h("span", { class: "dotsep" }, " · "), h("span", { class: "when" }, whenText(a)),
          ...(a.topics.length ? [h("span", { class: "dotsep" }, " · "), h("span", { class: "topics" }, a.topics.join(", "))] : [])]
        : ["No upcoming tests found in your deadlines."])),
      h("button", { class: "key go big block", type: "button", onclick: () => startSession(sug.id) }, `Start session · ${sug.code}`),
      h("p", { class: "under" }, reviewLine(sug)),
      legend);
    page.append(stage, card);
    // The inspection lamp (desktop, hover only): a soft highlight follows the pointer; the die under it is read out.
    const lampOn = (dies) => {
      if (isPhone() || stillMotion()) return;
      const hero = $(".wafer-hero", chuck);
      if (!hero) return;
      const spec = h("span", { class: "spec", "aria-hidden": "true" });
      hero.append(spec);
      let raf = 0, at = null;
      stage.onpointermove = (e) => {
        at = e;
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const r = hero.getBoundingClientRect();
          hero.style.setProperty("--gx", `${at.clientX - r.left}px`);
          hero.style.setProperty("--gy", `${at.clientY - r.top}px`);
        });
      };
      stage.onpointerenter = () => stage.classList.add("lamp-on");
      stage.onpointerleave = () => { stage.classList.remove("lamp-on"); reading.textContent = ""; };
      stage.onpointerover = (e) => {
        const die = e.target.closest?.("a.die");
        const d = die && dies.find((x) => x.tag === die.dataset.tag);
        reading.textContent = d ? [d.tag, d.title, d.seen != null ? `${d.seen} of ${d.slides} seen` : `${d.slides} slides`, stateLabel(d.state).split(" · ")[0],
          d.due ? `${d.due} due today` : ""].filter(Boolean).join(" · ") : "";
      };
    };
    lampOn(courseDies(sug));
    // Then the counts: each die's colour and seen/total, the ink dots of today's reviews.
    waferData(sug, token).then((got) => {
      if (!got || !chuck.isConnected) return;
      const dies = courseDies(sug, got.due);
      const fresh = YR.chuck(dies, { size, course: sug.id, bracket: a ? a.name : "" });
      chuck.replaceWith(fresh);
      chuck = fresh;
      fillLegend(dies, got.items);
      lampOn(dies);
    });
  } else {
    // An empty library: the chuck stands empty (its grooves and the vacuum port).
    const size = isPhone() ? Math.min(300, room - 32) : 460;
    page.append(h("div", { class: "chuck-stage" }, h("div", { class: "chuck-empty", style: `--d:${size}px`, "aria-hidden": "true" }, h("i"))),
      h("div", { class: "welcome" }, h("h1", {}, "The table is empty"),
        h("div", {}, "Your library has no courses yet. Put a course folder with a ", h("code", {}, "course.json"), " in your library and it appears here.")));
  }
  // Below: every course, a row of course links (each with its small wafer).
  const list = h("nav", { class: "courses", "aria-label": "Your courses" });
  for (const c of data.courses) {
    const a = c.next;
    list.append(h("a", { class: "course-row" + (sug && c.id === sug.id ? " examined" : ""), href: `#c=${encodeURIComponent(c.id)}` },
      dotsFor(c),
      h("span", { class: "name" }, h("b", {}, `${c.code} ${c.title}`),
        h("span", { class: "sub" }, a ? `${a.name} ${whenText(a)}` : `${c.topics.length} topics`)),
      h("span", { class: "go-arrow", "aria-hidden": "true" }, "›")));
  }
  page.append(h("div", { class: "rack-wrap" }, data.courses.length ? h("div", { class: "rack-head", "aria-hidden": "true" }, "Your courses") : null, list));
  main.replaceChildren(page);
  main.focus({ preventScroll: true });
}

function reviewLine(c) {
  const r = c.reviews;
  if (r.count) return [`${r.count} quick review${r.count === 1 ? "" : "s"} · ~${r.minutes} min first · `, h("a", { href: `#review=${encodeURIComponent(c.id)}` }, "Just the reviews")];
  const res = c.resume;
  return res ? ["Nothing due. ", h("a", { href: `#c=${encodeURIComponent(c.id)}&d=${encodeURIComponent(res.deck)}&s=${res.slide}` }, `Pick up at ${res.deck} →`)] : "Nothing due.";
}

// ------------------------------------------------------------ course page

async function showCourse(id, token) {
  const c = await loadCourse(id, true);
  if (token !== routeToken) return;
  const p = params();
  setCrumbs({ label: "Home", href: "#" }, { label: c.code });
  const page = h("div", { class: "cpage" });
  const record = h("div", { class: "record" });
  // Left (sticky): the map. The course's wafer on its chuck, its dies links to the decks, the next test's bracket.
  const lecture = courseDeckOrder(c), dies = courseDies(c);
  const solvedN = dies.filter((d) => d.state === "solved").length;
  const room = isPhone() ? ($("#main").clientWidth || innerWidth) - 32 : 520;
  const size = isPhone() ? Math.min(470, room - 46) : waferSize(dies.length > 12 ? 480 : 460, room);
  let chuck = YR.chuck(dies, { size, course: id, bracket: c.next ? c.next.name : "", bare: true });
  const map = h("div", { class: "map" },
    h("div", { class: "stagecap" }, lampEl(dies.length > 0), dies.length ? `${dies.length} decks · ${solvedN} solved` : "No decks yet"),
    chuck,
    dies.length ? h("div", { class: "legend", "aria-hidden": "true" },
      h("span", {}, h("span", { class: "sw", style: `background:${YR.oxide(0)}` }), "Not started"),
      h("span", {}, h("span", { class: "sw", style: `background:${YR.oxide(0.5)}` }), "Part seen"),
      h("span", {}, h("span", { class: "sw", style: `background:${YR.oxide(1)}` }), "Read"),
      h("span", {}, YR.ico("check"), "Solved"),
      h("span", {}, h("span", { class: "inkdot" }), "Review due today")) : null);
  // Right: the record.
  record.append(h("h1", { class: "page-title" }, c.code), h("p", { class: "page-sub" }, c.title));
  if (c.next) record.append(h("p", { class: "next-line2" }, h("b", {}, c.next.name), ` · ${whenText(c.next)}`,
    c.next.topics.length ? ` · covers ${c.next.topics.join(", ")}` : "", c.next.assumed ? " (scope assumed)" : ""));
  const res = c.resume;
  const actions = h("div", { class: "actions-col" },
    h("button", { class: "key go big block", type: "button", onclick: () => startSession(id) }, "Start session"),
    h("p", { class: "under" }, reviewLine(c)),
    res ? h("div", { class: "continue" }, h("a", { class: "link", href: `#c=${encodeURIComponent(id)}&d=${encodeURIComponent(res.deck)}&s=${res.slide}` },
      `Continue reading: ${res.deck} · slide ${res.slide} ›`)) : null,
    res ? h("p", { class: "under" }, h("button", { class: "link", type: "button",
      title: "Exam-style questions from a range of decks, in the format of a practice paper, worked on paper",
      onclick: () => { APP.pending = { drill: true }; go({ c: id, d: res.deck, s: res.slide }); } }, "Exam drill ›")) : null);
  record.append(actions);
  const topics = h("div", { class: "topics" });
  const openTopic = p.t || (res && findDeck(c, res.deck)?.topic);
  for (const t of c.topics) {
    const solved = t.decks.filter((d) => d.state === "solved").length;
    const box = h("section", { class: "topic" + (t.name === openTopic ? " open" : "") });
    const btn = h("button", { type: "button", "aria-expanded": String(t.name === openTopic),
      onclick: () => { box.classList.toggle("open"); btn.setAttribute("aria-expanded", box.classList.contains("open")); } },
      h("span", { class: "caret", "aria-hidden": "true" }, "›"), h("b", {}, t.name),
      h("span", { class: "count", title: `${solved} of ${t.decks.length} decks solved` }, `${solved}/${t.decks.length}`));
    const decks = h("div", { class: "decks" }, ...t.decks.map((d) => deckRow(id, d)));
    if (t.read_more) decks.append(h("p", { class: "read-more" }, `Textbook: ${t.read_more}`));
    box.append(btn, decks);
    topics.append(box);
  }
  if (c.topics.length) record.append(topics);
  // Homework and practice exams: a list of their own, apart from the topics.
  if (c.practice?.length) record.append(h("section", { class: "practice-list" + (p.t === "Practice" ? " open" : "") },
    h("h2", {}, "Practice"), h("p", { class: "muted small" }, "Homework and practice exams"),
    ...c.practice.map((d) => deckRow(id, d, "pages"))));
  if (!lecture.length && !(c.practice || []).length) record.append(h("div", { class: "nodecks-note" },
    "This course has no decks yet. Add a deck folder under ", h("b", {}, "decks/"), " and it appears here the next time you open the page."));
  const docs = h("div", { class: "docs" });
  if (c.notes.length) {
    docs.append(h("p", { class: "notes-line" }, "Your class notes: ",
      ...c.notes.map((n, i) => {
        const k = c.notes.slice(0, i).filter((x) => x.week === n.week).length;
        return h("a", { href: `#c=${encodeURIComponent(id)}&notes=${encodeURIComponent(n.path)}` }, `W${n.week}${k ? ` (${k + 1})` : ""}`);
      })));
  }
  const label = { exams: "Mock tests & cheat sheets", labs: "Labs", assignments: "Assignments", tutor: "Voice tutor" };
  // Any other folder in the course's me/notes/ is listed under its own name, before the tutor's notes.
  const other = [...new Set(c.docs.map((g) => g.kind))].filter((k) => !Object.hasOwn(label, k));
  for (const kind of ["exams", "labs", "assignments", ...other, "tutor"]) {
    const groups = c.docs.filter((g) => g.kind === kind);
    if (!groups.length) continue;
    docs.append(h("p", { class: "notes-line" }, `${Object.hasOwn(label, kind) ? label[kind] : kind}: `,
      ...groups.flatMap((g) => [g.name ? h("span", { class: "muted" }, `${g.name} `) : null,
        ...g.files.map((f) => h("a", { href: `#c=${encodeURIComponent(id)}&notes=${encodeURIComponent(f.path)}` }, f.name))])));
  }
  if (docs.childElementCount) record.append(docs);
  page.append(map, record);
  $("#main").replaceChildren(page);
  if (p.t) $(".topic.open, .practice-list.open")?.scrollIntoView({ block: "center" });
  flipWafer(id, chuck);
  // The linked highlight: a deck row and its die light together (hover or focus on either).
  const light = (tag, on) => {
    if (!tag) return;
    $$(`.deck-row[data-tag="${CSS.escape(tag)}"], .wafer-svg a.die[data-tag="${CSS.escape(tag)}"]`, page).forEach((el) => el.classList.toggle("lit", on));
  };
  const tagAt = (e) => e.target.closest?.(".deck-row[data-tag], .wafer-svg a.die[data-tag]")?.dataset.tag;
  page.addEventListener("pointerover", (e) => light(tagAt(e), true));
  page.addEventListener("pointerout", (e) => light(tagAt(e), false));
  page.addEventListener("focusin", (e) => light(tagAt(e), true));
  page.addEventListener("focusout", (e) => light(tagAt(e), false));
  // Then the counts: each die's colour and seen/total, the swatches and rows, and today's ink dots.
  if (dies.length) waferData(c, token).then((got) => {
    if (!got || !chuck.isConnected) return;
    const fresh = YR.chuck(courseDies(c, got.due), { size, course: id, bracket: c.next ? c.next.name : "", bare: true });
    chuck.replaceWith(fresh);
    chuck = fresh;
    for (const row of $$(".deck-row[data-tag]", page)) {
      const d = findDeck(c, row.dataset.tag);
      if (!d) continue;
      const sw = $(".swatch", row);
      if (sw) sw.replaceWith(swatch(id, d, { title: stateLabel(d.state), due: got.due[d.tag] || 0 }));
      const meta = $(".meta", row), n = APP.seen[id] && APP.seen[id][d.tag];
      if (meta && d.state !== "read" && n && !row.closest(".practice-list")) meta.textContent = `${n} of ${d.slides} slides`;
    }
  });
}

function deckRow(id, d, unit = "slides") {
  return h("a", { class: "deck-row", "data-tag": d.tag, href: `#c=${encodeURIComponent(id)}&d=${encodeURIComponent(d.tag)}&s=${d.last || 1}` },
    swatch(id, d, { title: stateLabel(d.state) }),
    h("span", { class: "t" }, h("b", {}, d.tag), ` · ${d.title}`),
    h("span", { class: "chip week" }, `W${d.week}`),
    h("span", { class: "meta" }, d.state === "read" ? "Solve one to finish" : `${d.slides} ${unit}`));
}

const stateLabel = (s) => ({ new: "Not started", started: "Started", read: "Read · solve one to finish", solved: "Solved" })[s] || s;
function findDeck(c, tag) { for (const t of c.topics) for (const d of t.decks) if (d.tag === tag) return d; return (c.practice || []).find((d) => d.tag === tag) || null; }
// Lecture order (week, then each deck's order), not topic order: topics can interleave within a week.
function courseDeckOrder(c) { return c.topics.flatMap((t) => t.decks).sort((a, b) => a.week - b.week || (a.order ?? 0) - (b.order ?? 0)); }

async function showNotes(id, path, token) {
  const c = await loadCourse(id);
  if (token !== routeToken) return;
  const n = c.notes.find((x) => x.path === path);
  const label = n ? `Class notes W${n.week}` : path === "me/tutor-memory.md" ? "What your tutor remembers"
    : path.split("/").slice(-2).join(" · ").replace(/\.md$/, "");
  setCrumbs({ label: "Home", href: "#" }, { label: c.code, href: `#c=${encodeURIComponent(id)}` }, { label });
  const r = await fetch(`/api/note?course=${encodeURIComponent(id)}&path=${encodeURIComponent(path)}`);
  const text = r.ok ? await r.text() : "Not found.";
  if (token !== routeToken) return;
  const body = path.endsWith(".txt") ? h("pre", { style: "white-space:pre-wrap" }, text) : renderMd(text, id);
  $("#main").replaceChildren(h("article", { class: "prose" }, body));
}

// ------------------------------------------------------------ slide viewer

// The chat is the course's: every deck of a course reads and writes the same one (and its earlier chats) here, through
// its `chat` / `chats`. Fetched on entering a course's viewer; the live channel keeps it current after that.
APP.courseChat = {};         // course id -> { chat, chats }
async function loadCourseChat(id) {
  const r = await api(`/api/course/chat?course=${encodeURIComponent(id)}`);
  return (APP.courseChat[id] = { chat: r.chat, chats: r.chats || [] });
}

// The slides of this deck asked about in the course's chat (older messages carry no deck: the chat's own).
const askedIn = (chat, tag) => (chat ? [...new Set(chat.messages.filter((m) => m.slide && msgDeck(m, chat) === tag).map((m) => m.slide))].sort((a, b) => a - b) : []);

// A deck from /api/deck, wired to its course's chat (again is fine: a cached reply is adopted each time it's shown).
function adoptDeck(deck) {
  const cc = () => APP.courseChat[deck.course] || (APP.courseChat[deck.course] = { chat: null, chats: [] });
  return Object.defineProperties(deck, {
    chat: { get: () => cc().chat, set: (v) => { cc().chat = v; }, configurable: true },
    chats: { get: () => cc().chats, set: (v) => { cc().chats = v; }, configurable: true },
    asked: { get: () => askedIn(deck.chat, deck.tag), configurable: true },
  });
}

// /api/deck replies of the open course, so the decks either side open at once (prefetchNeighbours). A few at most.
const DECKS = new Map();     // "course/tag" -> the reply (a promise)
let decksCourse = null;
function fetchDeck(course, tag) {
  if (decksCourse !== course) { DECKS.clear(); decksCourse = course; }
  const k = `${course}/${tag}`;
  if (!DECKS.has(k)) {
    DECKS.set(k, api(`/api/deck?course=${encodeURIComponent(course)}&tag=${encodeURIComponent(tag)}`).catch((e) => { DECKS.delete(k); throw e; }));
    if (DECKS.size > 8) DECKS.delete(DECKS.keys().next().value);
  }
  return DECKS.get(k);
}

// After a deck shows: the decks either side and the slide each opens on, when the browser has nothing else to do.
function prefetchNeighbours(d) {
  const { prev, next } = neighbourDecks(d);
  (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => {
    for (const [x, n] of [[next, 1], [prev, prev && prev.slides]]) {
      if (!x || d.course !== decksCourse) continue;
      fetchDeck(d.course, x.tag).catch(() => {});
      new Image().src = slideSrc(d.course, x.tag, n);
    }
  });
}

async function showViewer(courseId, tag, n, token) {
  // Another deck of the same course on screen: only the stage changes, the tutor panel stays as it is (the chat is the
  // course's), like changing slide. Practice closes as before (a problem belongs to its deck): the viewer is built again.
  const inCourse = () => !!(APP.deck && APP.deck.course === courseId && $(".viewer") && APP.tutor !== "focus");
  const cached = decksCourse === courseId && DECKS.has(`${courseId}/${tag}`);
  const chatNow = !(APP.deck && APP.deck.course === courseId && $(".viewer") && APP.courseChat[courseId]);   // entering the course's viewer: its chat as it is now
  const [c, deck] = await Promise.all([loadCourse(courseId), fetchDeck(courseId, tag), chatNow ? loadCourseChat(courseId) : null]);
  if (token !== routeToken) return;
  const same = APP.deck && APP.deck.course === courseId && APP.deck.tag === tag && $(".viewer");
  const swap = !same && inCourse();
  APP.deck = adoptDeck(deck);
  APP.n = Math.min(Math.max(1, n || deck.state.last || 1), deck.slides + 1);
  setCrumbs({ label: "Home", href: "#" }, { label: c.code, href: `#c=${encodeURIComponent(courseId)}` },
    { label: deck.topic, href: `#c=${encodeURIComponent(courseId)}&t=${encodeURIComponent(deck.topic)}` }, { label: `${deck.tag} (W${deck.week})` });
  if (swap) { if (APP.text) toggleText(false); }      // the stage as a new viewer has it (showSlide unzooms)
  else if (!same) buildViewer();
  showSlide();
  if (APP.pending && APP.pending.drill) { APP.pending = null; APP.tutor = "open"; renderTutor(); openDrillSetup(false); }
  else if (APP.pending) { const p = APP.pending; APP.pending = null; startPracticeInPanel(p); }
  else if (swap) keepTutor();
  else if (!same) renderTutor();
  // A cached reply's state may be older than the deck's: shown at once, then put right.
  if (cached) api(`/api/deck?course=${encodeURIComponent(courseId)}&tag=${encodeURIComponent(tag)}`).then((f) => { deck.state = f.state; }).catch(() => {});
  prefetchNeighbours(deck);
}

// The kept panel, on its new deck: where it is, the hint, and each question's slide label (relative to the deck).
function keepTutor() {
  updateTutorWhere();
  updateComposeHint();
  $$("#thread .msg-q").forEach((q) => {
    const w = $(".where", q);
    if (q.__m && w) w.textContent = msgWhere(q.__m, APP.deck.chat, APP.deck.tag);
  });
  if (APP.side && !(APP.side.course === APP.deck.course && APP.side.tag === APP.deck.tag)) closeSide();
}

function buildViewer() {
  // The stage bed holds the slide in its keyline; jog keys at the sides; the Text sheet rises from the lip below, where
  // the readout sits (the field map, the counter, Text) and, with the tutor closed, its Ask box.
  const stage = h("section", { class: "stage", id: "stage" },
    h("div", { class: "stage-main", id: "stage-main" }),
    h("button", { class: "jog prev", id: "prev", type: "button", "aria-label": "Previous slide (←)", onclick: () => step(-1) }, ico("prev")),
    h("button", { class: "jog next", id: "next", type: "button", "aria-label": "Next slide (→)", onclick: () => step(1) }, ico("next")),
    h("div", { class: "transcript paper", id: "transcript", hidden: true }, h("div", { class: "inner", id: "transcript-inner" })),
    h("div", { class: "lip stage-foot" },
      h("span", { class: "asked", id: "asked" }),
      h("div", { class: "readout" },
        h("span", { class: "mob-arrows" },
          h("button", { class: "key", type: "button", "aria-label": "Previous slide", onclick: () => step(-1) }, ico("prev")),
          h("span", { class: "counter", id: "counter-m" }),
          h("button", { class: "key", type: "button", "aria-label": "Next slide", onclick: () => step(1) }, ico("next"))),
        h("span", { class: "fieldmap", id: "fieldmap", "aria-hidden": "true" }),
        h("span", { class: "counter", id: "counter" }),
        h("button", { class: "key small textkey", id: "text-btn", type: "button", "aria-pressed": "false", title: "Slide text (T)", onclick: () => toggleText() }, "Text"),
        h("span", { class: "zoomtag", id: "zoomtag", hidden: true, "aria-hidden": "true" }, "2×"))));
  const tutor = h("aside", { class: "tutor", id: "tutor", "aria-label": "Tutor" });
  const resizer = h("div", { class: "resizer", id: "resizer", role: "separator", "aria-orientation": "vertical", tabindex: "0",
    "aria-label": "Resize the tutor panel (drag, or ← → keys; double-click to reset)", title: "Drag to resize · double-click to reset", hidden: true });
  $("#main").replaceChildren(h("div", { class: "viewer" }, stage, resizer, tutor));
  setupResizer();
  const sm = $("#stage-main");
  let x0 = null, y0 = null;
  sm.addEventListener("touchstart", (e) => { if (e.touches.length === 1) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } }, { passive: true });
  sm.addEventListener("touchend", (e) => {
    if (x0 == null || APP.zoom) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
    x0 = null;
  });
  sm.addEventListener("dblclick", () => { if (!isPhone()) toggleZoom(); });
  // Phone: tap the left or right half of the slide to go back or forward; zoom is the browser's own two-finger pinch.
  sm.addEventListener("click", (e) => {
    if (!isPhone() || !e.target.classList.contains("slide-img")) return;
    if (window.visualViewport && visualViewport.scale > 1.05) return;   // pinched in: a tap shouldn't turn the page
    const r = e.target.getBoundingClientRect();
    step(e.clientX < r.left + r.width / 2 ? -1 : 1);
  });
  stageObserver.disconnect();
  stageObserver.observe(sm);
  APP.text = false; APP.zoom = false;
  APP.marksFor = null;
  if (APP.tutor === "focus") APP.tutor = "open";
}

// The slide's frame: the 1 px quartz keyline round 6 px of bed, and the four alignment marks outside its corners.
function reticle(...kids) {
  const r = h("div", { class: "reticle" });
  r.innerHTML = YR.marks();
  r.append(...kids);
  return r;
}

const slideSrc = (course, tag, n) => `/api/slide?course=${encodeURIComponent(course)}&tag=${encodeURIComponent(tag)}&n=${n}`;
function slideUrl(n) { return slideSrc(APP.deck.course, APP.deck.tag, n); }

let seenTimer;
function showSlide() {
  const d = APP.deck, n = APP.n, sm = $("#stage-main");
  if (!sm) return;
  const end = n > d.slides;
  sm.classList.toggle("zoomed", false); APP.zoom = false;
  const zt = $("#zoomtag");
  if (zt) zt.hidden = true;
  const { prev: prevDeck, next: nextDeck } = neighbourDecks(d);
  // The marks converge once when a deck opens ("aligned"); each later step ticks them. The image never moves.
  const deckKey = `${d.course}/${d.tag}`, motion = APP.marksFor === deckKey ? "lock" : "align";
  APP.marksFor = deckKey;
  if (end) {
    sm.classList.remove("portrait");
    const st = d.state || {};
    const ret = reticle(h("div", { class: "plate end-card" }, h("div", { class: "inner" },
      st.solved ? h("span", { class: "state" }, YR.ico("check"), "Solved")
        : st.read ? h("span", { class: "state" }, h("span", { class: "swatch", style: `background:${YR.oxide(1)}`, "aria-hidden": "true" }), "Read · solve one to finish") : null,
      h("h2", {}, `End of ${d.tag}`),
      h("p", {}, d.state.solved ? "You've solved a problem from this deck." : "Solve one problem from it to finish the deck."),
      h("button", { class: "btn go", type: "button", onclick: () => startPracticeInPanel({ kind: "deck" }) }, "Try one"),
      h("div", { class: "deck-links" },
        prevDeck ? h("a", { class: "link quiet", href: `#c=${encodeURIComponent(d.course)}&d=${encodeURIComponent(prevDeck.tag)}&s=${prevDeck.slides}` }, `‹ Previous deck: ${prevDeck.tag}`) : null,
        nextDeck ? h("a", { class: "link", href: `#c=${encodeURIComponent(d.course)}&d=${encodeURIComponent(nextDeck.tag)}&s=1` }, `Next deck: ${nextDeck.tag} ›`) : null))));
    sm.replaceChildren(ret);
    YR.moveMarks(ret, motion);
    ghostKeyline(ret);
  } else {
    let img = $(".slide-img", sm), ret = img && img.closest(".reticle");
    if (!img || !ret) {
      img = h("img", { class: "slide-img", alt: "", draggable: "false" });
      ret = reticle(h("div", { class: "plate missing-plate", "aria-hidden": "true" }, "No image for this slide"), img);
      sm.replaceChildren(ret);
    }
    ret.classList.remove("missing");
    img.style.opacity = ".001";
    let moved = false;
    const settle = () => {
      if (moved || !img.isConnected) return;
      moved = true;
      YR.moveMarks(ret, motion);
      if (motion === "align") ghostKeyline(ret);
    };
    img.onload = () => { ret.classList.remove("missing"); fitSlide(); img.style.opacity = "1"; settle(); };
    img.onerror = () => { if (img.isConnected) { ret.classList.add("missing"); fitSlide(); } settle(); };
    const s = d.slides_text[n - 1];
    img.alt = s && s.title ? `Slide ${n}: ${s.title}` : `Slide ${n}`;
    img.src = slideUrl(n);
    if (n < d.slides) { const pre = new Image(); pre.src = slideUrl(n + 1); }
  }
  markSidenavSlide(n);
  drawFieldMap();
  const label = end ? `${d.slides} / ${d.slides}` : `${n} / ${d.slides}`;
  $("#counter").textContent = label; $("#counter-m").textContent = label;
  // At the edges of a deck the arrows carry on into the previous / next deck.
  $("#prev").disabled = n <= 1 && !prevDeck; $("#next").disabled = end && !nextDeck;
  $("#prev").title = n <= 1 && prevDeck ? `Previous deck: ${prevDeck.tag} (←)` : "Previous slide (←)";
  $("#next").title = end && nextDeck ? `Next deck: ${nextDeck.tag} (→)` : "Next slide (→)";
  $("#text-btn").hidden = end;
  if (APP.text) fillTranscript();
  requestAnimationFrame(fitSlide);
  const hash = `#c=${encodeURIComponent(d.course)}&d=${encodeURIComponent(d.tag)}&s=${n}`;
  if (location.hash !== hash) history.replaceState(null, "", hash);
  clearTimeout(seenTimer);
  if (!end) seenTimer = setTimeout(async () => {
    try {
      const r = await api("/api/seen", { course: d.course, tag: d.tag, n });
      d.state = r.state;
      noteSeen(d.course, d.tag, r.state);
      if (APP.deck === d) drawFieldMap();
    } catch { /* offline */ }
  }, 500);
}

// The field map in the lip: one square per slide, seen ones filled, the current one under white light.
function drawFieldMap() {
  const box = $("#fieldmap"), d = APP.deck;
  if (!box || !d) return;
  const seen = new Set((d.state && d.state.seen) || []);
  const here = APP.n <= d.slides ? APP.n : 0;
  if (box.dataset.deck !== `${d.course}/${d.tag}` || box.childElementCount !== d.slides) {
    const fresh = YR.fieldMap(d.slides, seen, here);
    fresh.id = "fieldmap";
    fresh.dataset.deck = `${d.course}/${d.tag}`;
    box.replaceWith(fresh);
  } else YR.markField(box, seen, here);
}

// Contain the slide in the stage, allowing up to 1.5x its native size; portrait pages (as in
// web lessons) fill a readable column and scroll instead of shrinking to fit the height.
function fitSlide() {
  const sm = $("#stage-main"), ret = sm && $(".reticle", sm), img = ret && $(".slide-img", ret);
  if (!sm || !ret || APP.zoom) return;
  const cs = getComputedStyle(sm);
  // (the keyline's 6 px of bed on each side are the frame's, not the slide's)
  const rp = parseFloat(getComputedStyle(ret).paddingLeft) * 2 || 0;
  const w = sm.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - rp;
  let hgt = sm.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - rp;
  if (isPhone()) {   // the slide sizes the stage on a phone, so measure the room around it, not the slide itself
    const st = $("#stage"), foot = $(".stage-foot", st);
    if (st) hgt = st.clientHeight - (foot ? foot.offsetHeight : 0) - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - rp;
  }
  // An empty plate (the end card, or a slide whose image is missing) takes the room a 16:9 slide would.
  const plate = ret.classList.contains("missing") ? $(".missing-plate", ret) : $(".end-card", ret);
  if (plate) plate.style.width = `${Math.max(200, Math.floor(Math.min(w, hgt * 16 / 9, 960)))}px`;
  if (!img || !img.naturalWidth) return;
  const portrait = img.naturalHeight > img.naturalWidth * 1.1;
  sm.classList.toggle("portrait", portrait);
  const k = portrait ? Math.min(w / img.naturalWidth, 760 / img.naturalWidth, 1.5)
                     : Math.min(w / img.naturalWidth, hgt / img.naturalHeight, isPhone() ? 9 : 1.5);
  img.style.width = Math.floor(img.naturalWidth * k) + "px";
  img.style.height = "auto";
}
window.addEventListener("resize", () => fitSlide());
const stageObserver = new ResizeObserver(() => fitSlide());

// The decks either side of this one, in lecture order across the whole course.
function neighbourDecks(d) {
  const c = APP.courses[d.course];
  const order = c ? courseDeckOrder(c) : [];
  const i = order.findIndex((x) => x.tag === d.tag);
  return { prev: i > 0 ? order[i - 1] : null, next: i >= 0 ? order[i + 1] || null : null };
}

function step(k) {
  if (!APP.deck) return;
  const d = APP.deck, { prev, next } = neighbourDecks(d);
  if (k < 0 && APP.n <= 1 && prev) return go({ c: d.course, d: prev.tag, s: prev.slides });
  if (k > 0 && APP.n > d.slides && next) return go({ c: d.course, d: next.tag, s: 1 });
  const n = Math.min(Math.max(1, APP.n + k), APP.deck.slides + 1);
  if (n === APP.n) return;
  APP.n = n;
  showSlide();
  if (APP.tutor === "open") updateTutorWhere(); else updateComposeHint();
}

function toggleText(on = !APP.text) {
  APP.text = on;
  $("#transcript").hidden = !on;
  $("#text-btn").setAttribute("aria-pressed", String(on));
  if (on) fillTranscript();
  requestAnimationFrame(fitSlide);
}

function fillTranscript() {
  const s = APP.deck.slides_text[APP.n - 1];
  const inner = $("#transcript-inner");
  if (!s) { inner.replaceChildren(); return; }
  inner.replaceChildren(h("h3", {}, `Slide ${s.n}${s.title ? " · " + s.title : ""}`),
    s.raw ? h("p", { class: "muted small" }, "Text layer only; equations and diagrams may be missing.") : null,
    s.raw ? h("pre", { class: "raw", style: "white-space:pre-wrap;font-family:inherit;background:none;padding:0" }, s.md) : renderMd(s.md, APP.deck.course));
}

function toggleZoom() {
  const sm = $("#stage-main");
  if (!sm || !$(".slide-img", sm)) return;
  APP.zoom = !APP.zoom;
  sm.classList.toggle("zoomed", APP.zoom);
  const zt = $("#zoomtag");
  if (zt) zt.hidden = !APP.zoom;
  const img = $(".slide-img", sm);
  if (APP.zoom) { img.style.width = img.naturalWidth * 2 + "px"; } else fitSlide();
}

// ------------------------------------------------------------ tutor panel

function setTutor(mode) {
  APP.tutor = mode;
  const t = $("#tutor");
  if (!t) return;
  const fromBar = mode !== "closed" && $(".viewer")?.classList.contains("ask-closed");
  t.classList.toggle("open", mode === "open");
  t.classList.toggle("focus", mode === "focus");
  $(".viewer")?.classList.toggle("ask-closed", mode === "closed");   // the ask bar under the slide
  // Out of the ask bar, the panel slides in from the edge rather than shrinking from the bar's width.
  if (fromBar && !isPhone()) { t.style.transition = "none"; t.style.width = "0px"; void t.offsetWidth; t.style.transition = ""; }
  // The panel's width is dragged by its left edge; practice mode remembers its own width.
  const saved = mode === "open" ? store.get("panelW", 0) : mode === "focus" ? store.get("focusW", 0) : 0;
  t.style.width = saved && !isPhone() ? `${clampPanel(saved)}px` : "";
  $("#resizer")?.toggleAttribute("hidden", mode === "closed" || isPhone());
  $("#stage")?.classList.toggle("shrunk", mode === "focus");
  $(".viewer")?.classList.toggle("ask-open", mode === "open");   // phone: slide on top, chat below
  if (mode !== "focus") restoreStage();
  requestAnimationFrame(fitSlide);
  applyReading();
}

// Reading view: the chat takes the whole viewer and reads like a PDF page. A preference, so it's remembered.
// Zoom scales the text and the page with it; "Fit width" drops the grey margins so the page fills the screen.
const READ_ZOOMS = [0.8, 0.9, 1, 1.1, 1.25, 1.4, 1.6, 1.8, 2];

function setReadAsk(open) {
  APP.readAskOpen = !!open;
  $(".viewer")?.classList.toggle("read-ask-open", APP.readAskOpen);
}

function shouldKeepReadAskOpen() {
  const ta = $("#ask-input");
  return APP.view === "voice" || !!(ta && ta.value.trim()) || !!$(".ask-photos")?.children.length || (typeof DICT !== "undefined" && DICT.state !== "idle");
}

function applyReading() {
  const on = APP.tutor === "open" && store.get("reading", false);
  const v = $(".viewer");
  if (v) {
    v.classList.toggle("reading", on);
    v.classList.toggle("read-wide", on && store.get("readWide", false));
    v.style.setProperty("--rz", store.get("readZoom", 1));
    if (on) {
      if (shouldKeepReadAskOpen()) APP.readAskOpen = true;
      v.classList.toggle("read-ask-open", !!APP.readAskOpen);
    } else {
      APP.readAskOpen = false;
      v.classList.remove("read-ask-open");
    }
  }
  $("#read-btn")?.setAttribute("aria-pressed", String(on));
  $("#read-wide")?.setAttribute("aria-pressed", String(store.get("readWide", false)));
  const z = $("#read-zoom");
  if (z) z.textContent = `${Math.round(store.get("readZoom", 1) * 100)}%`;
  applyTopChrome();
}

// Re-lays out the chat while keeping the reader at the same place in it.
function keepPlace(change) {
  const th = $("#thread");
  const at = th && th.scrollHeight > th.clientHeight ? th.scrollTop / (th.scrollHeight - th.clientHeight) : 1;
  change();
  applyReading();
  if (th) th.scrollTop = at * (th.scrollHeight - th.clientHeight);
  return th;
}

function toggleReading() {
  // The Read view is the same chat on a wider page: an answer being read aloud carries on, glowing as before.
  const on = !store.get("reading", false);
  const th = keepPlace(() => store.set("reading", on));
  if (th && $(".viewer.reading")) th.focus({ preventScroll: true });
}

function zoomReading(dir) {   // -1, +1, or 0 to reset
  const cur = READ_ZOOMS.indexOf(store.get("readZoom", 1));
  const i = dir === 0 ? READ_ZOOMS.indexOf(1) : Math.max(0, Math.min(READ_ZOOMS.length - 1, (cur < 0 ? 2 : cur) + dir));
  keepPlace(() => store.set("readZoom", READ_ZOOMS[i]));
}

function readTools() {
  return h("span", { class: "read-tools" },
    h("button", { class: "icon-btn", type: "button", title: "Smaller text (−)", "aria-label": "Zoom out", onclick: () => zoomReading(-1) }, "−"),
    h("button", { class: "link quiet zoom-level", type: "button", id: "read-zoom", title: "Reset zoom (0)", onclick: () => zoomReading(0) }, "100%"),
    h("button", { class: "icon-btn", type: "button", title: "Larger text (+)", "aria-label": "Zoom in", onclick: () => zoomReading(1) }, "+"),
    h("button", { class: "link quiet new-chat", type: "button", id: "read-wide", title: "Fill the screen width, no side margins (W)",
      onclick: () => keepPlace(() => store.set("readWide", !store.get("readWide", false))) }, "Fit width"));
}

function clampPanel(w) {
  const v = $(".viewer");
  const max = (v ? v.clientWidth : innerWidth) * 0.75;
  return Math.round(Math.max(300, Math.min(max, w)));
}

function setupResizer() {
  const r = $("#resizer"), t = $("#tutor");
  if (!r || !t) return;
  r.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    r.setPointerCapture(e.pointerId);
    t.classList.add("dragging"); r.classList.add("active");
    const right = $(".viewer").getBoundingClientRect().right;
    const move = (ev) => { t.style.width = `${clampPanel(right - ev.clientX)}px`; };
    const up = () => {
      t.classList.remove("dragging"); r.classList.remove("active");
      r.removeEventListener("pointermove", move);
      store.set(APP.tutor === "focus" ? "focusW" : "panelW", parseInt(t.style.width, 10));
    };
    r.addEventListener("pointermove", move);
    r.addEventListener("pointerup", up, { once: true });
  });
  r.addEventListener("dblclick", () => { store.set(APP.tutor === "focus" ? "focusW" : "panelW", 0); t.style.width = ""; });
  r.addEventListener("keydown", (e) => {      // keyboard: ←/→ widen or narrow by 40 px
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const w = clampPanel(t.getBoundingClientRect().width + (e.key === "ArrowLeft" ? 40 : -40));
    t.style.width = `${w}px`;
    store.set(APP.tutor === "focus" ? "focusW" : "panelW", w);
  });
}

// ---- star and rename

async function updateChat(chat, change) {
  const r = await api("/api/chat/update", { id: chat.id, ...change });
  chat.title = r.title; chat.starred = r.starred;
  return r;
}

function starButton(chat, after) {
  const b = h("button", { class: "star" + (chat.starred ? " on" : ""), type: "button" }, chat.starred ? "★" : "☆");
  const label = () => { b.title = chat.starred ? "Unstar this chat" : "Star this chat"; b.setAttribute("aria-label", b.title); b.setAttribute("aria-pressed", String(!!chat.starred)); };
  label();
  b.onclick = async (e) => {
    e.stopPropagation();
    try { await updateChat(chat, { starred: !chat.starred }); } catch (err) { return toast(err.message); }
    b.textContent = chat.starred ? "★" : "☆"; b.classList.toggle("on", chat.starred); label();
    if (after) after();
  };
  return b;
}

// Click the title to rename it in place: Enter saves, Esc cancels.
function renamable(chat, cls, after) {
  const t = h("button", { class: `chat-title ${cls || ""}`, type: "button", title: "Rename this chat" }, chat.title);
  t.onclick = (e) => {
    e.stopPropagation();
    const input = h("input", { class: "rename", type: "text", value: chat.title, maxlength: "120", "aria-label": "Chat name" });
    let done = false;
    const finish = async (save) => {
      if (done) return; done = true;
      const v = input.value.trim();
      if (save && v && v !== chat.title) { try { await updateChat(chat, { title: v }); } catch (err) { toast(err.message); } }
      t.textContent = chat.title; input.replaceWith(t);
      if (after) after();
    };
    input.addEventListener("keydown", (ev) => { if (ev.key === "Enter") { ev.preventDefault(); finish(true); } if (ev.key === "Escape") { ev.stopPropagation(); finish(false); } });
    input.addEventListener("blur", () => finish(true));
    t.replaceWith(input); input.focus(); input.select();
  };
  return t;
}

function chatBar(chat) {
  return h("div", { class: "chat-bar" }, starButton(chat), renamable(chat), chat.drill ? drillStatus(chat.drill) : null,
    chat.practice ? topicPracticeStatus(chat.practice) : null);
}

// The course's current chat switches (New chat here, an earlier chat opened, another device's New chat / open / delete):
// a question still being answered belongs to the chat it was asked in. Each turn remembers how many switches there had
// been when it was asked; if it finishes after a switch, in a chat other than the one now on screen, its question and
// answer leave the screen and that chat is not brought back (the answer is saved in it on the hub).
APP.chatGen = {};
const chatGen = (course) => APP.chatGen[course] || 0;
function chatSwitched(course) { if (course) APP.chatGen[course] = chatGen(course) + 1; }
const staleTurn = (gen, course, chatId) => gen !== chatGen(course) && (APP.deck && APP.deck.course === course && APP.deck.chat ? APP.deck.chat.id : null) !== chatId;

async function newChat() {
  const d = APP.deck;
  chatSwitched(d.course);
  try { await api("/api/chat/new", { course: d.course, client: DRAFT.client }); } catch { /* the next question still starts fresh */ }
  if (d.chat) d.chats = [{ id: d.chat.id, title: d.chat.title, updated: d.chat.updated }, ...(d.chats || [])].slice(0, 5);
  d.chat = null;
  cancelDictation();
  stopSpeaking();
  drawThread();
  $("#ask-input")?.focus();
}

async function openChat(id) {
  try {
    const r = await api("/api/chat/open", { id, client: DRAFT.client });
    chatSwitched(r.course);
    APP.tutor = "open";
    // One chat per course: in a deck of its course, it opens beside that deck; otherwise go to the deck it started on.
    if (APP.deck && APP.deck.course === r.course) {
      await loadCourseChat(r.course);
      renderTutor();
    } else go({ c: r.course, d: r.deck, s: "" });
  } catch (e) { alert(e.message); }
}

function renderTutor() {
  const t = $("#tutor");
  if (!t) return;
  if (APP.tutor === "closed") {
    closeSide();
    stopSpeaking();
    cancelDictation();
    setTutor("closed");
    // Closed, the tutor is an ask bar under the slide: sending opens the panel with the question in it.
    // Closed, the tutor is an Ask box machined into the stage's lip: sending opens the station with the question in it.
    t.replaceChildren(h("div", { class: "askbar" },
      composeBox(composeHint(), (q, spoken) => tutorAsk(replyMode(), q, { spoken })),
      h("button", { class: "icon-btn askbar-open", type: "button", title: "Open the tutor", "aria-label": "Open the tutor",
        onclick: () => { APP.tutor = "open"; renderTutor(); $("#ask-input")?.focus(); } }, ico("open"))));
    return;
  }
  setTutor("open");
  // Open: the station beside the stage, honey paper in a dark bezel.
  const compose = composeBox(composeHint(), (q, spoken) => {
    if ($(".viewer.reading") && APP.view !== "voice") setReadAsk(false);
    tutorAsk(replyMode(), q, { spoken });
  }, { modes: true });
  t.replaceChildren(h("div", { class: "panel" },
    h("div", { class: "panel-head" }, h("h2", {}, "Tutor"), h("span", { class: "muted small", id: "tutor-where" }), readTools(),
      h("button", { class: "link quiet new-chat", type: "button", id: "read-btn", title: "Reading view: the chat as full-width pages, like a PDF (R)", onclick: toggleReading }, "Read"),
      h("button", { class: "link quiet new-chat", type: "button", title: "Start a new chat in this course", onclick: newChat }, "New chat"),
      h("button", { class: "link quiet new-chat", type: "button", title: "Print the chat or save it as a PDF", onclick: () => printChat(APP.deck.chat, APP.deck) }, "Print"),
      h("details", { class: "more-menu" },
        h("summary", { class: "icon-btn", title: "More", "aria-label": "More" }, ico("more")),
        h("div", { class: "more-pop", role: "menu", onclick: (e) => { if (e.target.closest("button")) e.currentTarget.parentElement.open = false; } },
          h("button", { type: "button", role: "menuitem", onclick: () => copyChat(APP.deck.chat, APP.deck) }, "Copy chat as Markdown"))),
      h("button", { class: "icon-btn", type: "button", "aria-label": "Close the tutor", onclick: () => { APP.tutor = "closed"; renderTutor(); } }, ico("close"))),
    // The modes, as a grid while the chat is empty (CSS hides it once the thread has a question); after that the
    // ✦ Modes key beside Text | Voice opens the same list above the Ask box (composeBox).
    h("div", { class: "panel-actions" }, scopeSwitch(), modeKeys()),
    h("div", { class: "thread", id: "thread", "aria-live": "polite", tabindex: "-1",
      onclick: (e) => { if ($(".viewer.reading.read-ask-open") && !shouldKeepReadAskOpen() && !e.target.closest("button, a")) setReadAsk(false); } }),
    h("div", { class: "ask-area" }, compose.modes.pop, h("div", { class: "ask-tools" }, viewSwitch(), compose.modes.key,
      h("button", { class: "icon-btn read-ask-hide", type: "button", title: "Hide Ask box", "aria-label": "Hide Ask box", onclick: () => setReadAsk(false) }, "▾")), compose, voiceRow()),
    h("button", { class: "read-ask-pill", id: "read-ask-pill", type: "button", title: "Ask a follow-up ( / )",
      onclick: () => { setReadAsk(true); $("#ask-input")?.focus(); } },
      h("span", { class: "mark", "aria-hidden": "true" }, "✦"), "Ask a follow-up…")));
  fillVoices();
  voiceSet(VOICE.state);
  if (APP.view === "voice") warmOnce();       // Voice reads answers aloud: the voice loads meanwhile
  updateTutorWhere();
  drawThread();
  applyReading();
  // A side question survives the panel being redrawn (e.g. the scope switch), but not a change of deck.
  if (APP.side && APP.deck && APP.side.course === APP.deck.course && APP.side.tag === APP.deck.tag) $(".panel", t).append(APP.side.el);
  else closeSide();
}

// ------------------------------------------------------------ side questions
// Tapping a [[term]] or asking about a selection opens a sheet over the lower part of the tutor panel. The
// server forks the course's chat for it, so it knows the conversation, but nothing it says joins the chat; the
// chat underneath keeps its place (and keeps streaming). × or a tap on the chat closes it; it isn't saved.
// A term tapped inside the sheet opens its own side on top; ‹ (or Esc) goes back to the previous one.

const sideStack = [];   // the sides under APP.side, still open on the server

function paraOf(el) {
  const p = el.closest("p, li, td, blockquote") || el.parentElement;
  return p ? p.textContent.trim().slice(0, 600) : "";
}

function openSide({ anchor, para = "", selection = false, nested = false }) {
  const d = APP.deck;
  if (!d || !anchor) return;
  hideSelAsk();
  if (APP.tutor !== "open") { APP.tutor = "open"; renderTutor(); }
  if (nested && APP.side) { sideStack.push(APP.side); APP.side.el.remove(); APP.side = null; }
  else closeSide();
  const thread = h("div", { class: "side-thread", "aria-live": "polite" });
  const ta = h("textarea", { rows: "1", placeholder: selection ? "What do you want to know about this?" : "Ask a follow-up", "aria-label": "Side question" });
  const form = h("form", { class: "compose side-compose", onsubmit: (e) => { e.preventDefault(); const q = ta.value.trim(); if (!q) return; ta.value = ""; sideAsk(q); } },
    h("span", { class: "mark", "aria-hidden": "true" }, "✦"), ta, h("button", { class: "btn ghost", type: "submit" }, "Ask"));
  ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  const el = h("section", { class: "side-sheet", role: "dialog", "aria-label": "Side question" },
    h("div", { class: "side-head" },
      sideStack.length ? h("button", { class: "icon-btn side-back", type: "button", "aria-label": "Back to the previous side question",
        title: "Back (Esc)", onclick: () => sideBack() }, "‹") : null,
      h("div", { class: "side-quote" }, h("span", { class: "side-label" }, "On the side · not added to your chat"),
        h("div", { class: "side-anchor" }, ...inlineMd(anchor, d.course))),
      h("button", { class: "icon-btn", type: "button", "aria-label": "Close the side question", title: "Close (Esc)", onclick: () => closeSide() }, "×")),
    thread, form);
  APP.side = { el, thread, ta, id: null, course: d.course, tag: d.tag, n: Math.min(APP.n, d.slides), anchor, para, selection, busy: false };
  $("#tutor .panel")?.append(el);
  if (selection) ta.focus(); else sideAsk("");
}

function dropSide(s) {
  s.el.remove();
  if (s.id) api("/api/side/close", { course: s.course, side: s.id }).catch(() => {});
}

function closeSide() {   // closes the whole stack
  if (APP.side) dropSide(APP.side);
  APP.side = null;
  while (sideStack.length) dropSide(sideStack.pop());
}

function sideBack() {
  if (!sideStack.length) return closeSide();
  if (APP.side) dropSide(APP.side);
  APP.side = sideStack.pop();
  $("#tutor .panel")?.append(APP.side.el);
}

async function sideAsk(question, s = APP.side, shown = false) {
  if (!s) return;
  // A follow-up sent while the side answer is still being written waits its turn: shown at once, asked after it.
  if (s.busy) {
    if (question) {
      (s.queued = s.queued || []).push(question);
      s.thread.append(h("p", { class: "msg-q" }, question));
      s.thread.scrollTop = s.thread.scrollHeight;
    }
    return;
  }
  if (!s.id && !question && s.selection) return;      // a selection waits for the student's question
  s.busy = true;
  if (question && !shown) s.thread.append(h("p", { class: "msg-q" }, question));
  const wait = h("p", { class: "waiting" }, "Thinking…");
  const live = h("div", { class: "msg-a" });
  s.thread.append(wait);
  s.thread.scrollTop = s.thread.scrollHeight;
  let acc = "", queued = false;
  const paint = () => { queued = false; live.replaceChildren(...renderMd(halfCut(acc), s.course).childNodes); s.thread.scrollTop = s.thread.scrollHeight; };
  const deck = APP.deck;
  try {
    const r = await apiStream("/api/side", { course: s.course, tag: s.tag, n: s.n, chat: deck.chat ? deck.chat.id : "", side: s.id,
      anchor: s.anchor, para: s.para, question, model: APP.model, slides_only: slidesOnly(s.course) }, {
      status: (t) => { wait.textContent = `${t}…`; },
      text: (t) => {
        if (!acc) { wait.replaceWith(live); }
        acc += t;
        if (!queued) { queued = true; requestAnimationFrame(paint); }
      },
    });
    s.id = r.side;
    if (APP.side !== s && !sideStack.includes(s)) { api("/api/side/close", { course: s.course, side: r.side }).catch(() => {}); return; }   // closed meanwhile
    const done = renderMdCached(r.message.text, s.course);
    done.className = "msg-a";
    (live.isConnected ? live : wait).replaceWith(done);
    s.thread.scrollTop = s.thread.scrollHeight;
  } catch (e) {
    (live.isConnected ? live : wait).replaceWith(h("p", { class: "err" }, e.message));
  } finally {
    s.busy = false;
    if (s.queued && s.queued.length && (APP.side === s || sideStack.includes(s))) sideAsk(s.queued.shift(), s, true);
  }
}

// Select part of an answer (main chat or side) → "Ask about this" just below the selection.
let selAskBtn = null;
function hideSelAsk() { selAskBtn?.remove(); selAskBtn = null; }

// The selected text as Markdown: formulas come back as $TeX$ (from KaTeX's annotation), not as jumbled glyphs.
function selectionMarkdown(range) {
  const k0 = range.startContainer.parentElement?.closest(".katex"), k1 = range.endContainer.parentElement?.closest(".katex");
  if (k0) range.setStartBefore(k0);
  if (k1) range.setEndAfter(k1);
  const frag = range.cloneContents();
  frag.querySelectorAll(".katex").forEach((k) => {
    const tex = k.querySelector("annotation")?.textContent || k.textContent;
    k.replaceWith(k.closest(".katex-display") ? `$$${tex}$$` : `$${tex}$`);
  });
  const box = document.createElement("div");
  box.append(frag);
  return box.textContent.replace(/\s+\n/g, "\n").trim();
}

function maybeShowSelAsk() {
  hideSelAsk();
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || !sel.rangeCount) return;
  const range = sel.getRangeAt(0);
  const msg = range.commonAncestorContainer.nodeType === 1 ? range.commonAncestorContainer.closest(".msg-a") : range.commonAncestorContainer.parentElement?.closest(".msg-a");
  if (!msg || !msg.closest("#tutor") || !sel.toString().trim()) return;
  const rect = range.getBoundingClientRect();
  selAskBtn = h("button", { class: "sel-ask", type: "button",
    onmousedown: (e) => e.preventDefault(),         // keep the selection while clicking
    onclick: () => { const r = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : range; const md = selectionMarkdown(r); const para = paraOf(r.startContainer.parentElement); sel.removeAllRanges(); openSide({ anchor: md, para, selection: true }); } },
    "Ask about this");
  selAskBtn.style.left = `${Math.max(8, Math.min(window.innerWidth - 140, rect.left + rect.width / 2 - 60))}px`;
  selAskBtn.style.top = `${Math.min(window.innerHeight - 44, rect.bottom + 8)}px`;
  document.body.append(selAskBtn);
}
let selTimer = 0;
document.addEventListener("selectionchange", () => { clearTimeout(selTimer); selTimer = setTimeout(maybeShowSelAsk, 250); });
document.addEventListener("scroll", hideSelAsk, true);

function updateTutorWhere() {
  const w = $("#tutor-where");
  if (w && APP.deck) w.textContent = APP.scope === "deck" || APP.n > APP.deck.slides ? `${APP.deck.tag} · whole deck` : `${APP.deck.tag} s${APP.n}`;
}

// What Try one / Worked example / Explain simply / Grill me / Quiz prep / Before you start work on: the current slide or
// the whole deck. (Big picture and Cheat sheet are always the whole deck.)
const tryKind = () => (APP.scope === "deck" ? "deck" : "try");
// Changed from inside the ✦ Modes list, the switch redraws the panel with the list open again (composeBox).
let MODES_REOPEN = false;
function scopeSwitch() {
  const mk = (value, label) => h("button", { type: "button", role: "radio", "aria-checked": String(APP.scope === value),
    class: APP.scope === value ? "on" : "", onclick: (e) => {
      MODES_REOPEN = !!e.currentTarget.closest(".modes-pop");
      APP.scope = value; store.set("scope", value); renderTutor();
    } }, label);
  return h("div", { class: "scope-switch selector", role: "radiogroup", "aria-label": "Work on" }, mk("slide", "This slide"), mk("deck", "Whole deck"));
}

// The tutor's modes, in the grid of an empty chat and in the ✦ Modes list: one list, so the two can't drift apart.
const QUICK_ACTIONS = [
  { label: "Big picture", run: () => tutorAsk("map_deck"), title: "Every concept in this deck at a glance (always the whole deck)" },
  { label: "Worked example", run: () => tutorAsk("example") },
  { label: "Explain simply", run: () => tutorAsk("explain") },
  { label: "Grill me", run: () => tutorAsk("grill"), title: "An oral exam: one question at a time, follow-ups on weak answers, a summary at the end" },
  { label: "Exam drill", run: () => openDrillSetup(), title: "Exam-style questions from a range of decks, in the format of a practice paper, solved on paper: hints, marks, then the written solution" },
  { label: "Practice by topic", run: () => tutorAsk("practice"), title: "Topic by topic through the whole deck: the concepts, then every problem solved with one for you to try (/practice)" },
  { label: "Quiz prep", run: () => tutorAsk("quiz") },
  { label: "Before you start", run: () => tutorAsk("before"), title: "What to know first: prerequisites, rules and symbols" },
  { label: "Cheat sheet", run: () => tutorAsk("cheatsheet_deck"), title: "Methods, formulas and shortcuts to copy onto your sheet (always the whole deck)" },
];
// before: runs first when one is chosen (the Modes list closes itself).
const modeKeys = (before = () => {}) => h("div", { class: "links" }, ...QUICK_ACTIONS.map((a) =>
  h("button", { class: "key", type: "button", title: a.title || null, onclick: () => { before(); a.run(); } }, a.label)));

// ------------------------------------------------------------ live draft
// The Ask box's unsent text is shared by every device with the same course open: type on the laptop, carry on
// on the phone, send from either. The hub keeps the one copy (drafts.py); this page listens to the course by long
// polling (/api/live: each request is answered as soon as there's news, then the next one goes; a stream wouldn't
// get through Cloudflare's quick tunnels) and saves what's typed (/api/draft), one save at a time, built on the
// version (`rev`) it last had. A save built on an older version is refused with the newer text: both edits are
// merged (drafts.js) and saved again. Another device's change goes into the box with the cursor left where it
// was, except while a word is being composed or a question dictated (it waits until that ends). A page in the
// background stops listening and catches up when it's back on screen (`since`: the last event it heard).
// Photos attached in the box are part of the draft too, but aren't merged: the page always shows the hub's newest
// list (photoRev), since they're only ever added or removed one at a time. Sending a question takes them along.
//   local: this page's text (the box's, when there is one); spoken: it was dictated (even in part)
//   base / rev / baseSpoken: the hub's copy that `local` was built on; remote: a newer copy waiting to be merged
const DRAFT = { client: Math.random().toString(36).slice(2, 12) + Date.now().toString(36), course: null, poll: null, since: null, epoch: "",
  local: "", spoken: false, base: "", rev: 0, baseSpoken: false, remote: null, inflight: false, sentAt: 0,
  timer: 0, due: 0, composing: false, applying: false, photos: [], photoRev: -1, uploading: 0, onPhotos: null };
const DRAFT_EVERY_MS = 150;      // at most one save this often while typing

// The course whose draft this page follows (null: none). Called on every route.
function draftFollow(course) {
  if (course === DRAFT.course) { if (course && !DRAFT.poll && !document.hidden) draftListen(); return; }
  if (DRAFT.course && DRAFT.local !== DRAFT.base)       // typed just before leaving the course: still saved
    api("/api/draft", { course: DRAFT.course, client: DRAFT.client, text: DRAFT.local, base: DRAFT.rev, spoken: DRAFT.spoken }).catch(() => {});
  draftUnlisten();
  clearTimeout(DRAFT.timer);
  Object.assign(DRAFT, { course, local: "", spoken: false, base: "", rev: 0, baseSpoken: false, remote: null, timer: 0, photos: [], photoRev: -1,
    since: null, epoch: "" });
  drawTray();
  if (course && !document.hidden) draftListen();
}

// Listen until stopped: one request at a time, each picking up after the last event heard. The hub away: try
// again, less often (up to every 10 s).
function draftListen() {
  draftUnlisten();
  const ctl = new AbortController(), course = DRAFT.course;
  DRAFT.poll = ctl;
  (async () => {
    let fails = 0;
    while (DRAFT.poll === ctl) {
      let r;
      try {
        const after = DRAFT.since == null ? "" : `&since=${DRAFT.since}&epoch=${DRAFT.epoch}`;
        const res = await fetch(`/api/live?course=${encodeURIComponent(course)}&client=${DRAFT.client}${after}`, { signal: ctl.signal, cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        r = await res.json();
      } catch {
        if (DRAFT.poll !== ctl) return;
        await new Promise((ok) => setTimeout(ok, Math.min(10000, 1000 * 2 ** fails++)));
        continue;
      }
      if (DRAFT.poll !== ctl) return;
      fails = 0;
      const resumed = DRAFT.since != null;
      Object.assign(DRAFT, { since: r.seq, epoch: r.epoch });
      if (r.snapshot) liveSnapshot(r.snapshot, resumed);
      for (const [kind, d] of r.events) liveEvent(kind, d);
    }
  })();
}
function draftUnlisten() { if (DRAFT.poll) DRAFT.poll.abort(); DRAFT.poll = null; }

// Everything as it is now: on first listening, or when this page fell too far behind (or the hub restarted).
function liveSnapshot(s, resumed) {
  const d = s.draft;
  if (d.rev < DRAFT.rev) {     // the hub lost its drafts (restarted without its file): this page's is the newest
    draftPhotos(d, true);
    Object.assign(DRAFT, { base: d.text, rev: d.rev, baseSpoken: d.spoken, remote: null });
    draftKick();
  } else draftRemote(d);
  for (const t of s.turns) liveTurn("turn_start", t);
  // Turns may have finished while this page wasn't listening: the course's chat as it is now.
  const deck = APP.deck;
  if (resumed && deck && deck.course === DRAFT.course) {
    if (s.chat) liveRefresh(s.chat, null);
    else if (deck.chat) liveChatSwitch({ chat: null });
  }
}

function liveEvent(kind, d) {
  if (kind === "draft") draftRemote(d);
  else if (kind === "chat") liveChatSwitch(d);
  else liveTurn(kind, d);
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) draftUnlisten();
  else if (DRAFT.course) draftListen();         // back on screen: what happened meanwhile comes in at once
});

// The box changed here (typing, dictation, a / command filled in, sending).
function draftTyped(ta) {
  if (DRAFT.applying || !DRAFT.course) return;
  DRAFT.local = ta.value;
  DRAFT.spoken = !!ta.value && DICT.spoken;
  draftKick(DRAFT.sentAt + DRAFT_EVERY_MS - Date.now());
}

// A newer copy from the hub: merged in by the next pump (not while a save is on its way: its answer comes first).
function draftRemote(d) {
  draftPhotos(d);
  if (d.rev <= DRAFT.rev || (DRAFT.remote && DRAFT.remote.rev >= d.rev)) return;
  DRAFT.remote = { text: String(d.text || ""), rev: d.rev, spoken: !!d.spoken };
  draftKick();
}

function draftKick(delay = 0) {
  const due = Date.now() + Math.max(0, delay);
  if (DRAFT.timer && DRAFT.due <= due) return;
  clearTimeout(DRAFT.timer);
  DRAFT.due = due;
  DRAFT.timer = setTimeout(draftPump, Math.max(0, delay));
}

// Merge in what came from the hub, then save what's new here: one request at a time, each built on the last.
async function draftPump() {
  DRAFT.timer = 0;
  const course = DRAFT.course;
  if (!course || DRAFT.inflight) return;
  const ta = $("#ask-input");
  if (ta && DICT.state === "idle") DRAFT.local = ta.value;
  if (DRAFT.remote) {
    if (DRAFT.composing || DICT.state !== "idle") return draftKick(300);
    const d = DRAFT.remote;
    DRAFT.remote = null;
    draftApply(d);
  }
  const text = DRAFT.local, spoken = DRAFT.spoken;
  if (text === DRAFT.base && spoken === DRAFT.baseSpoken) return;
  const wait = DRAFT.sentAt + DRAFT_EVERY_MS - Date.now();
  if (wait > 0) return draftKick(wait);
  DRAFT.inflight = true;
  DRAFT.sentAt = Date.now();
  let r = null;
  try { r = await api("/api/draft", { course, client: DRAFT.client, text, base: DRAFT.rev, spoken }); } catch { /* the hub didn't answer */ }
  DRAFT.inflight = false;
  if (DRAFT.course !== course) return draftKick();
  if (!r) return draftKick(2000);
  if (r.ok) { Object.assign(DRAFT, { base: text, rev: r.rev, baseSpoken: !!r.spoken }); draftPhotos(r); }
  else draftRemote(r);                                  // someone else's change got there first: merge, then save again
  draftKick();
}

function draftApply(d) {
  if (d.rev <= DRAFT.rev) return;
  const mine = DRAFT.local, edited = mine !== DRAFT.base;
  const text = draftMerge(DRAFT.base, mine, d.text);
  DRAFT.spoken = !!text && (d.spoken || (edited && DRAFT.spoken));
  Object.assign(DRAFT, { base: d.text, rev: d.rev, baseSpoken: d.spoken, local: text });
  if (DICT.state === "idle") DICT.spoken = DRAFT.spoken;
  const ta = $("#ask-input");
  if (!ta || ta.value === text) return;
  const before = ta.value, focused = document.activeElement === ta, a = ta.selectionStart, b = ta.selectionEnd;
  DRAFT.applying = true;
  ta.value = text;
  if (focused) ta.setSelectionRange(draftCaret(before, text, a), draftCaret(before, text, b));
  ta.dispatchEvent(new Event("input"));                // resize the box, light up Ask
  DRAFT.applying = false;
  if (!focused) { const m = $("#slash-menu"); if (m) m.hidden = true; }      // the / menu is for whoever's typing
}

// ---- photos in the Ask box
// Attached from the 📷 button (a file, the camera, or the phone by QR code), pasted or dropped into the box. Each is
// saved by the hub at once and shows on every device; it goes with the next question, whatever its mode.
const uploadUrl = (course, p) => `/api/upload?course=${encodeURIComponent(course)}&path=${encodeURIComponent(p)}`;
const photoThumbs = (course, photos) => h("span", { class: "msg-photos" }, photos.map((p) =>
  h("a", { href: uploadUrl(course, p), target: "_blank", rel: "noopener" }, h("img", { src: uploadUrl(course, p), alt: "Attached photo", loading: "lazy" }))));

// The hub's newest list of photos (in a draft, a save's answer, or a snapshot), unless an older one.
function draftPhotos(d, force = false) {
  if (!d || !Array.isArray(d.photos) || (!force && d.rev <= DRAFT.photoRev)) return;
  DRAFT.photoRev = d.rev;
  const more = d.photos.length > DRAFT.photos.length;
  if (DRAFT.photos.join("\n") === d.photos.join("\n")) return;
  DRAFT.photos = d.photos.slice();
  drawTray();
  if (more && DRAFT.onPhotos) DRAFT.onPhotos();
}

function drawTray() {
  const tray = $("#ask-photos");
  if (tray) {
    tray.hidden = !DRAFT.photos.length && !DRAFT.uploading;
    tray.replaceChildren(...DRAFT.photos.map((p) => h("span", { class: "thumb" },
      h("a", { href: uploadUrl(DRAFT.course, p), target: "_blank", rel: "noopener" }, h("img", { src: uploadUrl(DRAFT.course, p), alt: "Attached photo" })),
      h("button", { class: "x", type: "button", title: "Remove this photo", "aria-label": "Remove this photo", onclick: () => removePhoto(p) }, "×"))),
      DRAFT.uploading ? h("span", { class: "thumb adding" }, "Adding…") : null);
  }
  const ta = $("#ask-input"), send = $("#ask-send");
  if (ta && send) send.classList.toggle("ghost", !ta.value.trim() && !DRAFT.photos.length);
}

async function attachPhotos(files) {
  const course = DRAFT.course;
  if (!course) return;
  for (const f of files) {
    DRAFT.uploading++; drawTray();
    try {
      const r = await api("/api/draft/photo", { course, client: DRAFT.client, data: await shrinkImage(f) });
      if (DRAFT.course === course) draftPhotos(r);
    } catch (e) { toast(e.message); }
    finally { DRAFT.uploading--; drawTray(); }
  }
}

async function removePhoto(p) {
  const course = DRAFT.course;
  DRAFT.photos = DRAFT.photos.filter((x) => x !== p);
  drawTray();
  try {
    const r = await api("/api/draft/photo/remove", { course, client: DRAFT.client, path: p });
    if (DRAFT.course === course) draftPhotos(r);
  } catch (e) { toast(e.message); }
}

// The file picker: the camera straight away, or a choice of files (several at once).
function photoPicker(camera, onFiles) {
  const input = $("#photo-input");
  input.value = "";
  input.multiple = !camera;
  if (camera) input.setAttribute("capture", "environment"); else input.removeAttribute("capture");
  input.onchange = () => { const fs = [...input.files]; if (fs.length) onFiles(fs); };
  input.click();
}

// 📷 next to the mic: on a phone, the camera or a picture; on the laptop, a file, or the phone's camera by QR code.
function attachButton() {
  const items = isPhone() ? [["Take a photo", () => photoPicker(true, attachPhotos)], ["Choose a picture", () => photoPicker(false, attachPhotos)]]
    : [["Choose a file", () => photoPicker(false, attachPhotos)], APP.phoneUrl ? ["Take it with your phone", () => sendFromPhone({ ask: DRAFT.course })] : null].filter(Boolean);
  const menu = h("ul", { class: "attach-menu pop", role: "menu", hidden: true },
    items.map(([label, fn]) => h("li", { role: "menuitem", tabindex: "-1", onclick: () => { menu.hidden = true; fn(); } }, label)));
  const b = h("button", { class: "icon-btn attach", type: "button", title: "Attach a photo: it goes with your next question",
    "aria-label": "Attach a photo", "aria-haspopup": items.length > 1 ? "menu" : null, onclick: () => {
      if (items.length === 1) return items[0][1]();
      menu.hidden = !menu.hidden;
      if (!menu.hidden) setTimeout(() => document.addEventListener("click", () => { menu.hidden = true; }, { once: true }));
    } }, ico("camera"));
  return h("span", { class: "attach-wrap" }, menu, b);
}

// ---- the chat, live
// The same channel brings the course chat's turns from the other devices: the question as soon as it's sent, the
// answer as it's written (never read aloud here: the voice stays with the device that asked), then the chat as
// saved. This page's own turns carry an id it made (MY_TURNS): their events go to the turn being drawn here.
// A page that connects mid-answer gets the turn with its text so far.
const MY_TURNS = new Map();     // turn id -> (event, data) for this page's own turn
const REMOTE = new Map();       // turn id -> another device's turn being drawn here: { d, n, q, wait, ans, place }
const newTurnId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

function liveTurn(kind, t) {
  if (!t) return;
  const mine = MY_TURNS.get(t.turn);
  if (mine) return mine(kind, t);
  const deck = APP.deck;
  let r = REMOTE.get(t.turn);
  if (kind === "turn_start") {
    if (r || !deck || deck.course !== DRAFT.course) return;
    const where = t.whole || String(t.mode).endsWith("_deck") ? ` · ${t.tag}` : ` · ${t.tag !== deck.tag ? `${t.tag} ` : ""}s${t.n}`;
    r = { d: deck, n: t.n, tag: t.tag, pending: "", timer: 0, gen: chatGen(deck.course),
      q: qMeta(h("p", { class: "msg-q remote" }, (t.spoken || t.mode === "voice" ? "🎙 " : "") + askText(t.mode, t.question), h("span", { class: "where" }, where),
        t.photos && t.photos.length ? photoThumbs(deck.course, t.photos) : null), { deck: t.tag, slide: t.n, whole: t.whole, mode: t.mode }),
      wait: h("p", { class: "waiting" }, t.status ? `${t.status}…` : "Answering a question from another device…"),
      ans: answerView(deck.course) };
    r.place = (th) => { th.append(r.q, r.ans.root, r.wait); };
    REMOTE.set(t.turn, r);
    TURNS.add(r);
    const th = $("#thread");
    if (th) { $(".empty", th)?.remove(); $(".earlier", th)?.remove(); r.place(th); bottom(th); }
    if (t.text) liveFeed(r, t.text);
    return;
  }
  if (!r) {             // a turn this page didn't see start (its own, cut off; or from before it connected): the saved chat
    if (kind === "turn_done") liveRefresh(t.chat, null);
    return;
  }
  if (kind === "turn_status") r.wait.textContent = `${t.text}…`;
  else if (kind === "turn_text") liveFeed(r, t.text);
  else {
    clearTimeout(r.timer);
    if (r.pending) { r.ans.feed(r.pending); r.pending = ""; }       // (the last piece, still waiting to be painted)
    REMOTE.delete(t.turn);
    TURNS.delete(r);
    if (kind === "turn_done" && staleTurn(r.gen, r.d.course, t.chat)) {   // asked before a chat switch: not this chat's
      r.q.remove(); r.ans.root.remove(); r.wait.remove();
      return;
    }
    if (kind === "turn_done") liveRefresh(t.chat, r);
    else if (r.wait.isConnected) r.wait.replaceWith(h("p", { class: "err" }, t.error || "Something went wrong."));
  }
}

// The answer as it's written, painted a few times a second (not on every piece).
function liveFeed(r, text) {
  r.wait.textContent = "Writing…";
  r.wait.classList.add("still");
  r.pending += text;
  if (r.timer) return;
  r.timer = setTimeout(() => {
    r.timer = 0;
    const th = r.ans.root.closest(".thread"), follow = th && th.scrollHeight - th.scrollTop - th.clientHeight < 80;
    r.ans.feed(r.pending);
    r.pending = "";
    if (follow) th.scrollTop = th.scrollHeight;
  }, 80);
}

// Another device's turn is saved: fetch the chat and draw it. Messages already here keep their elements (an answer
// being read aloud carries on).
async function liveRefresh(chatId, r) {
  let deck = APP.deck;
  if (!chatId || !deck || deck.course !== DRAFT.course) return;
  let chat;
  try { chat = await api(`/api/chat?id=${encodeURIComponent(chatId)}`); } catch { return; }
  if (!APP.deck || APP.deck.course !== deck.course) return;          // gone to another course meanwhile
  deck = APP.deck;
  const old = deck.chat;
  if (!r && old && old.id !== chat.id) chatSwitched(deck.course);    // (caught up after a switch this page didn't hear)
  if (old && old.id === chat.id)
    chat.messages = chat.messages.map((m, i) => (old.messages[i] && old.messages[i].role === m.role && old.messages[i].text === m.text ? old.messages[i] : m));
  else if (old) deck.chats = [{ id: old.id, title: old.title, updated: old.updated }, ...(deck.chats || []).filter((c) => c.id !== chat.id)].slice(0, 5);
  deck.chat = chat;
  // (Its answer, written here as it streamed, keeps its drawings as drawn.)
  if ($("#thread")) drawThread(r && r.ans.root.isConnected ? { root: r.ans.root, text: r.ans.text() } : null);
  else updateComposeHint();
}

// Another device started a new chat, opened an older one, or deleted this one: follow it, so the next question here
// goes where the chat shown says.
async function liveChatSwitch(e) {
  const deck = APP.deck;
  if (!deck || deck.course !== DRAFT.course) return;
  chatSwitched(deck.course);        // (even with no change on screen: a turn being answered belongs to the chat before)
  if ((deck.chat ? deck.chat.id : null) === e.chat) return;
  if (e.chat) return liveRefresh(e.chat, null);
  if (deck.chat) deck.chats = [{ id: deck.chat.id, title: deck.chat.title, updated: deck.chat.updated }, ...(deck.chats || [])].slice(0, 5);
  deck.chat = null;
  if ($("#thread")) drawThread();
  else updateComposeHint();
}

// The Modes list of the open panel: the scope switch and the modes of the grid, opened above the Ask box by the
// "✦ Modes" key beside Text | Voice (key: the panel places it) or by the ✦ at the start of the box (btn, a mouse
// shortcut to the same list). Choosing one, Esc or a click elsewhere closes it; keys pressed in it stay in it.
function modesMenu(ta) {
  const btn = h("button", { class: "mark modes-btn", type: "button", tabindex: "-1", "aria-hidden": "true", title: "Modes (or type /)" }, "✦");
  const key = h("button", { class: "key small modes-key", type: "button", title: "Modes: This slide / Whole deck and every mode (or type /)",
    "aria-haspopup": "dialog", "aria-expanded": "false", "aria-controls": "modes-pop" },
    h("span", { class: "modes-key-mark", "aria-hidden": "true" }, "✦"), "Modes");
  const pop = h("div", { class: "modes-pop pop", id: "modes-pop", role: "dialog", "aria-label": "Modes", hidden: true },
    scopeSwitch(), modeKeys(() => close()));
  const triggers = [btn, key];
  const outside = (e) => {
    if (!pop.isConnected) return document.removeEventListener("pointerdown", outside, true);
    if (!pop.contains(e.target) && !triggers.some((t) => t.contains(e.target))) close();
  };
  const expanded = (on) => { key.setAttribute("aria-expanded", String(on)); btn.classList.toggle("on", on); key.classList.toggle("lit", on); };
  const open = () => {
    pop.hidden = false;
    expanded(true);
    document.addEventListener("pointerdown", outside, true);
  };
  function close(focus = false) {
    pop.hidden = true;
    expanded(false);
    document.removeEventListener("pointerdown", outside, true);
    if (focus) ta.focus();
  }
  for (const t of triggers) t.addEventListener("click", () => {
    if (!pop.hidden) return close(true);
    open();
    $(".scope-switch [aria-checked=true]", pop)?.focus();
  });
  pop.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Escape") { e.preventDefault(); close(true); }
  });
  if (MODES_REOPEN) {          // the scope was changed from this list: the panel was redrawn, the list stays open
    MODES_REOPEN = false;
    open();
    requestAnimationFrame(() => $(".scope-switch [aria-checked=true]", pop)?.focus());
  }
  return { btn, key, pop };
}

function composeBox(placeholder, onSend, { modes: withModes = false } = {}) {
  const ta = h("textarea", { id: "ask-input", rows: "1", placeholder, "aria-label": placeholder,
    "aria-autocomplete": "list", "aria-controls": "slash-menu" });
  // A new box starts with the course's live draft (empty if there's none); one drawn mid-dictation takes over the
  // text so far.
  if (DICT.state === "idle") { ta.value = DRAFT.local; DICT.spoken = DRAFT.spoken; } else ta.value = DICT.last;
  const send = h("button", { class: "key ghost", id: "ask-send", type: "submit" }, "Ask");
  const menu = h("ul", { class: "slash-menu pop", id: "slash-menu", role: "listbox", hidden: true });
  const tray = h("div", { class: "ask-photos", id: "ask-photos", hidden: true });
  const modes = withModes ? modesMenu(ta) : null;
  const empty = () => !ta.value.trim() && !DRAFT.photos.length;
  const form = h("form", { class: "compose", onsubmit: (e) => {
    e.preventDefault();
    let q = ta.value.trim();
    if (!q && !DRAFT.photos.length) return;
    if (!q) q = DRAFT.photos.length > 1 ? "See the photos." : "See the photo.";
    const slash = q.startsWith("/") ? slashCommand(q) : null;
    if (slash && slash.error) return toast(slash.error);
    const spoken = DICT.spoken;                     // dictated (even in part)
    cancelDictation();                              // sending while still listening drops the recording
    DICT.spoken = false;
    ta.value = ""; autosize(); slashMenu();
    draftTyped(ta);                                 // sent: the box empties on the other devices too
    if (slash) slash.run(spoken); else onSend(q, spoken);
    send.classList.toggle("ghost", empty());
  } }, menu, tray, h("div", { class: "opline" }, modes ? modes.btn : h("span", { class: "mark", "aria-hidden": "true" }, "✦"),
    ta, attachButton(), micOk() ? dictateButton(ta) : null, send));
  const images = (list) => [...(list || [])].filter((f) => f.type.startsWith("image/"));
  ta.addEventListener("paste", (e) => { const fs = images(e.clipboardData && e.clipboardData.files); if (fs.length) { e.preventDefault(); attachPhotos(fs); } });
  form.addEventListener("dragover", (e) => { if ([...e.dataTransfer.items].some((i) => i.type.startsWith("image/"))) e.preventDefault(); });
  form.addEventListener("drop", (e) => { const fs = images(e.dataTransfer.files); if (fs.length) { e.preventDefault(); attachPhotos(fs); } });
  const autosize = () => {
    ta.style.height = "auto";
    ta.style.height = ta.value ? `${Math.min(160, ta.scrollHeight + 2)}px` : "";      // (empty: its own height, not the placeholder's)
  };
  // Typing "/" at the start lists the modes; up/down pick, Tab (or Enter) fills one in, then add your own words.
  let pick = 0, shown = [];
  const fill = (c) => { ta.value = `/${c.cmd} `; ta.focus(); ta.dispatchEvent(new Event("input")); };
  const slashMenu = () => {
    const m = ta.value.match(/^\/(\w*)$/);
    shown = m ? slashList().filter((c) => c.cmd.startsWith(m[1].toLowerCase())) : [];
    pick = Math.min(pick, Math.max(0, shown.length - 1));
    menu.hidden = !shown.length;
    ta.setAttribute("aria-expanded", String(!!shown.length));
    menu.replaceChildren(...shown.map((c, i) => h("li", { role: "option", id: `slash-${c.cmd}`, "aria-selected": String(i === pick), class: i === pick ? "on" : "",
      onmousedown: (e) => { e.preventDefault(); fill(c); } }, h("b", {}, `/${c.cmd}`), h("span", {}, c.hint))));
    if (shown.length) { ta.setAttribute("aria-activedescendant", `slash-${shown[pick].cmd}`); menu.children[pick].scrollIntoView({ block: "nearest" }); }
    else ta.removeAttribute("aria-activedescendant");
  };
  ta.addEventListener("input", () => { autosize(); send.classList.toggle("ghost", empty()); pick = 0; slashMenu(); if (!ta.value.trim()) DICT.spoken = false; draftTyped(ta); });
  // A word being composed (phone keyboards, IMEs) isn't replaced under the keyboard: other devices' changes wait.
  ta.addEventListener("compositionstart", () => { DRAFT.composing = true; });
  ta.addEventListener("compositionend", () => { DRAFT.composing = false; draftKick(); });
  if (ta.value) requestAnimationFrame(() => { if (ta.isConnected) autosize(); });
  requestAnimationFrame(() => { if (tray.isConnected) drawTray(); });      // (once the box is in the page)
  ta.addEventListener("blur", () => { menu.hidden = true; ta.setAttribute("aria-expanded", "false"); if (DRAFT.composing) { DRAFT.composing = false; draftKick(); } });
  form.modes = modes;           // (the panel puts its key beside Text | Voice and its list above the Ask area)
  ta.addEventListener("keydown", (e) => {
    if (!menu.hidden && shown.length) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); pick = (pick + (e.key === "ArrowDown" ? 1 : shown.length - 1)) % shown.length; slashMenu(); return; }
      if (e.key === "Escape") { e.preventDefault(); menu.hidden = true; ta.setAttribute("aria-expanded", "false"); return; }
      // Tab fills the command in; so does Enter, unless it's already typed out in full (then Enter runs it).
      if (e.key === "Tab" || (e.key === "Enter" && !e.shiftKey && ta.value.trim() !== `/${shown[pick].cmd}`)) { e.preventDefault(); fill(shown[pick]); return; }
    }
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
  });
  return form;
}

// Slash commands: every tutor mode from the chat box, with your own words after it ("/explain using a bank
// queue", "/try something with worked numbers"). They follow the This slide / Whole deck switch like the buttons.
const SLASH = [
  { cmd: "explain", mode: "explain", hint: "Explain simply" },
  { cmd: "example", mode: "example", hint: "Worked example" },
  { cmd: "try", hint: "A practice problem (say what kind)" },
  { cmd: "quiz", mode: "quiz", hint: "Quiz prep" },
  { cmd: "grill", mode: "grill", hint: "Grill me: an oral exam" },
  { cmd: "end", mode: "grill_end", hint: "End the grill", when: () => grilling() },
  { cmd: "drill", hint: "Exam drill: exam-style questions from a range of decks", run: () => openDrillSetup() },
  { cmd: "hint", mode: "drill_hint", hint: "A hint on the drill's question", when: () => drilling() },
  { cmd: "answer", mode: "drill_reveal", hint: "Show the drill question's answer", when: () => drilling() },
  { cmd: "skip", mode: "drill_skip", hint: "Skip the drill's question", when: () => drilling() },
  { cmd: "enddrill", mode: "drill_end", hint: "End the drill: summary", when: () => drilling() },
  { cmd: "practice", mode: "practice", hint: "Practice by topic · whole deck" },
  { cmd: "before", mode: "before", hint: "Before you start: what to know first" },
  { cmd: "deeper", mode: "deeper", hint: "Go deeper on the last answer", when: () => !!(APP.deck && APP.deck.chat && APP.deck.chat.messages.length) },
  { cmd: "bigpicture", mode: "map_deck", hint: "Big picture · whole deck" },
  { cmd: "cheatsheet", mode: "cheatsheet_deck", hint: "Cheat sheet · whole deck" },
  { cmd: "brush", mode: "brush", hint: "Brush up a prerequisite (say which)", needs: "Say what to brush up on, e.g. /brush percentage change" },
];
const slashList = () => SLASH.filter((c) => !c.when || c.when());

function slashCommand(text) {
  const m = text.match(/^\/(\w+)\s*([\s\S]*)$/);
  const c = m && SLASH.find((x) => x.cmd === m[1].toLowerCase());
  if (!c) return { error: `No command ${text.split(/\s/)[0]}. Type / to see them.` };
  if (c.when && !c.when()) return { error: `/${c.cmd} isn't available right now.` };
  const extra = m[2].trim();
  if (c.needs && !extra) return { error: c.needs };
  if (c.run) return { run: c.run };
  if (!c.mode) return { run: () => startPracticeInPanel({ kind: tryKind(), focus: extra }) };
  return { run: (spoken) => tutorAsk(c.mode, extra, { spoken }) };
}

const MODE_LABEL = { explain: "Explain simply", example: "Worked example", deeper: "Go deeper", quiz: "Quiz prep",
  explain_deck: "Explain simply · whole deck", example_deck: "Worked example · whole deck", quiz_deck: "Quiz prep · whole deck",
  map_deck: "Big picture · whole deck", before: "Before you start", before_deck: "Before you start · whole deck",
  cheatsheet_deck: "Cheat sheet · whole deck", grill: "Grill me", grill_deck: "Grill me · whole deck", grill_end: "End the grill",
  drill: "Exam drill", drill_hint: "Hint", drill_reveal: "Show the answer", drill_skip: "Skip this question", drill_end: "End the drill",
  practice: "Practice by topic" };
const DECK_MODES = ["explain", "example", "quiz", "before", "grill"];
// The question line for a request: what the student typed, or the mode's label.
const askText = (mode, question) => (mode === "ask" || mode === "grill_reply" || mode === "drill_reply" || mode === "practice_reply" ? question
  : mode === "drill" ? question || MODE_LABEL.drill : mode === "brush" ? `Brush up: ${question}`
  : question ? `${MODE_LABEL[mode]}: ${question}` : MODE_LABEL[mode]);     // a slash command's own words follow the mode

// Grill me runs over several turns: while the chat's last answer is a grill question, what the student types is
// their answer (mode grill_reply), so it stays in the grill until the summary or another request ends it.
const GRILL_MODES = ["grill", "grill_deck", "grill_reply"];
function grilling() {
  const msgs = APP.deck && APP.deck.chat ? APP.deck.chat.messages : [];
  const last = msgs[msgs.length - 1];
  return !!last && last.role === "a" && GRILL_MODES.includes(last.mode);
}
// An exam drill runs the same way while the chat's last answer is one of the drill's (drill_end closes it).
const DRILL_MODES = ["drill", "drill_reply", "drill_hint", "drill_reveal", "drill_skip"];
function drilling() {
  const chat = APP.deck && APP.deck.chat, msgs = chat ? chat.messages : [];
  const last = msgs[msgs.length - 1];
  return !!chat && !!chat.drill && !!last && last.role === "a" && DRILL_MODES.includes(last.mode);
}
// Practice by topic runs the same way while the chat's last answer is one of its own and the deck isn't finished.
const TOPIC_PRACTICE_MODES = ["practice", "practice_reply"];
function topicPracticing() {
  const chat = APP.deck && APP.deck.chat, msgs = chat ? chat.messages : [];
  const last = msgs[msgs.length - 1];
  return !!chat && !!chat.practice && !chat.practice.finished && !!last && last.role === "a" && TOPIC_PRACTICE_MODES.includes(last.mode);
}
const replyMode = () => (drilling() ? "drill_reply" : grilling() ? "grill_reply" : topicPracticing() ? "practice_reply" : "ask");
const composeHint = () => (drilling() ? "Your answer or what you got on paper, a question, or \"give me the answer\""
  : topicPracticing() ? "done, or ask about this topic"
  : grilling() ? "Your answer, or \"stuck\" / \"stop\""
  : APP.tutor === "open" ? "Ask anything about this slide, or / for a mode"
  : `Ask about slide ${Math.min(APP.n, APP.deck ? APP.deck.slides : APP.n)}… or / for a mode`);
function updateComposeHint() {
  const ta = $("#ask-input");
  if (ta) { ta.placeholder = composeHint(); ta.setAttribute("aria-label", ta.placeholder); }
  if (DICT.state !== "idle") dictShow();          // still dictating: keep "Listening…" in the box
}

// carry: { root, text }, an answer written on the page (answerView) that the chat now has saved: the finished one takes
// its drawings as drawn (keepDrawings), so nothing moves.
function drawThread(carry = null) {
  const th = $("#thread");
  if (!th) return;
  th.replaceChildren();
  // Turns still being written go back at the end, in order (place); another deck's turns are gone. An answer still
  // being read aloud keeps its element (VOICE.view), so its voice, glow and pacing carry on.
  for (const t of TURNS) if (t.d.course !== APP.deck.course) TURNS.delete(t);
  const msgs = APP.deck.chat ? APP.deck.chat.messages : [];
  if (APP.deck.chat && msgs.length) th.append(chatBar(APP.deck.chat));
  if (!msgs.length && !TURNS.size) {
    th.append(h("p", { class: "empty" }, APP.view === "voice" ? "Ask anything about this slide, or type / for a mode. Voice: answers are read aloud as they appear."
      : "Ask anything about this slide, or type / for a mode."));
    const earlier = APP.deck.chats || [];
    if (earlier.length) th.append(h("div", { class: "earlier" }, h("p", { class: "empty" }, "Earlier chats in this course:"),
      ...earlier.map((c) => h("button", { class: "link", type: "button", onclick: () => openChat(c.id) }, c.starred ? `★ ${c.title}` : c.title))));
  }
  const spoken = VOICE.view && VOICE.view.msg;
  let carryAt = -1;        // (the newest answer with its text: an older one may say the same)
  if (carry) msgs.forEach((m, i) => { if (m.role !== "q" && m.text === carry.text) carryAt = i; });
  msgs.forEach((m, i) => {
    if (m.role === "q") th.append(qMeta(h("p", { class: "msg-q" }, m.spoken || m.mode === "voice" ? `🎙 ${m.text}` : m.text, h("span", { class: "where" }, msgWhere(m, APP.deck.chat, APP.deck.tag)),
      m.photos && m.photos.length ? photoThumbs(APP.deck.course, m.photos) : null), m));
    else if (m === spoken) th.append(VOICE.view.root);
    else {
      const el = answerEl(m, i === msgs.length - 1 && !TURNS.size);
      if (i === carryAt) keepDrawings(carry.root, el);
      th.append(el);
    }
  });
  for (const t of TURNS) t.place(th);
  if (VOICE.view && !VOICE.view.root.isConnected) stopSpeaking();      // (its answer went with another deck)
  th.scrollTop = th.scrollHeight;
  updateComposeHint();
}

// A question's bubble keeps where it was asked, so its label can follow the deck the panel is on (keepTutor).
const qMeta = (el, m) => { el.__m = { deck: typeof m.deck === "string" ? m.deck : (APP.deck && APP.deck.chat && APP.deck.chat.deck) || "", slide: m.slide, whole: !!m.whole || String(m.mode || "").endsWith("_deck") }; foldable(el, m); return el; };

// A question's ▾ folds its answer away (CSS hides the .ans / .waiting after a .folded bubble, so an answer still
// streaming in stays folded too). Kept on the message for this session, so a redraw of the thread keeps it.
const FOLDED = new WeakSet();
function foldable(q, m) {
  const btn = h("button", { class: "fold", type: "button", "aria-expanded": "true", title: "Hide the answer",
    onclick: () => set(!q.classList.contains("folded")) }, "▾");
  const set = (on) => {
    q.classList.toggle("folded", on);
    btn.setAttribute("aria-expanded", String(!on));
    btn.title = on ? "Show the answer" : "Hide the answer";
    if (on) FOLDED.add(m); else FOLDED.delete(m);
  };
  q.prepend(btn);
  if (FOLDED.has(m)) set(true);
}

// The deck a saved question is about: older ones carry none (the chat's own deck), and `deck: true` once meant Whole deck.
const msgDeck = (m, chat) => (typeof m.deck === "string" ? m.deck : chat.deck) || "";
// " · s14" on the open deck, " · S&D-2 s14" from another deck of the course, " · S&D-2" for a whole-deck question.
function msgWhere(m, chat, tag) {
  const deck = msgDeck(m, chat);
  if (m.whole || m.deck === true) return ` · ${deck || tag}`;
  return m.slide ? ` · ${deck && deck !== tag ? `${deck} ` : ""}s${m.slide}` : "";
}

// A finished answer: drawings in their place in the text, cues on their paragraphs, sentences marked for the glow.
function answerEl(m, isLast) {
  const body = cueMdCached(m.text, APP.deck.course);
  body.className = "msg-a";
  // (its drawings as live, cleaned SVG at once, as a streamed answer has them: they take the window's ink at night,
  // which an image can't)
  inlineDrawings(body);
  const root = h("div", { class: "ans" }, body, answerTools(m, isLast));
  body.addEventListener("click", (e) => tapCues(e, root));
  return root;
}

// Under an answer: Copy, ▶ Play, and what to do next (the last one).
function answerTools(m, isLast) {
  const out = [h("button", { class: "key small copy-one", type: "button", title: "Copy this answer", onclick: (e) => copyText(unmark(m.text), e.currentTarget) }, "Copy")];
  const play = h("button", { class: "key small play", type: "button", title: "Read this answer aloud", onclick: (e) => playAnswer(m, e.currentTarget) }, "▶ Play");
  play.msg = m;
  // Drawn again while it is read aloud: this one is its ■ Stop now.
  if (VOICE.playBtn && VOICE.playBtn.msg === m) { VOICE.playBtn = play; play.textContent = "■ Stop"; }
  out.push(play);
  if (isLast && DRILL_MODES.includes(m.mode) && APP.deck.chat && APP.deck.chat.drill) {
    out.push(drillFoot());
  } else if (isLast && TOPIC_PRACTICE_MODES.includes(m.mode) && APP.deck.chat && APP.deck.chat.practice) {
    const pr = APP.deck.chat.practice, lastTopic = (pr.topics || []).length && (pr.at || 0) + 1 >= pr.topics.length;
    if (!pr.finished)
      out.push(h("div", { class: "msg-foot" },
        h("button", { class: "key go", type: "button", title: "Move on (or type done)", onclick: () => tutorAsk("practice_reply", "done") }, lastTopic ? "Done › finish the deck" : "Done › next topic")));
  } else if (isLast && GRILL_MODES.includes(m.mode)) {
    out.push(h("div", { class: "msg-foot" },
      h("button", { class: "key go", type: "button", title: "Stop here: what held up and what's shaky", onclick: () => tutorAsk("grill_end") }, "End the grill: summary ›")));
  } else if (isLast) {
    const deckWide = (m.mode || "").endsWith("_deck");
    const next = (m.mode || "").startsWith("example")
      ? h("button", { class: "key go", type: "button", onclick: () => startPracticeInPanel({ kind: "yourturn", example_md: m.text }) }, "Your turn: finish from here ›")
      : h("button", { class: "key go", type: "button", onclick: () => startPracticeInPanel({ kind: deckWide ? "deck" : "try" }) }, deckWide ? "Try one on this deck ›" : "Try one on this ›");
    out.push(h("div", { class: "msg-foot" }, next,
      m.mode !== "deeper" ? h("button", { class: "link quiet", type: "button", onclick: () => tutorAsk("deeper") }, "Go deeper") : null));
  }
  return out;
}

// ---- Text | Voice
// One chat, two paces. Text: an answer appears as fast as it is written, silent unless ▶ Play. Voice: it is read
// aloud, appearing in the thread a sentence at a time as it is spoken. Both draw it with answerView. (A stored
// "board" is the old name of Voice.)
APP.view = store.get("view", "text") === "text" ? "text" : "voice";
// TURNS: the questions still being answered, oldest first (tutorAsk's handles: { d: its deck, place(thread) }),
// so a redraw of the thread puts them back.
const TURNS = new Set();
const voiceOn = () => APP.view === "voice";

function viewSwitch() {
  const mk = (v, label, title) => h("button", { type: "button", role: "radio", "aria-checked": String(APP.view === v), title,
    class: APP.view === v ? "on" : "", onclick: () => { if (APP.view !== v) { APP.view = v; store.set("view", v); stopSpeaking(); renderTutor(); } } }, label);
  return h("div", { class: "scope-switch selector view-switch", role: "radiogroup", "aria-label": "Answers" },
    mk("text", "Text", "Answers appear as they're written; ▶ Play reads one aloud"),
    mk("voice", [lampEl(APP.view === "voice"), "Voice"], "Answers are read aloud, appearing as they're spoken"));
}

// An answer as it is written. answerView(course, { paced }) returns { root, feed(chunk), end(text?), revealTo(i)
// (resolves once the drawings shown are drawn), glow(start, end), showAll(), settle, msg, text() (the raw text so
// far) }. The text goes in its .msg-a, finished blocks rendered once, and each drawing in its place in the text, at
// the size the finished answer gives it: an ```svg drawing element by element as it streams (svgStream), Mermaid and
// plots whole once their block closes. Once it is all shown and the stream has ended, settle() (set by the caller)
// swaps in the finished answer (answerEl), laid out the same.
// Unpaced (Text), the answer shows as it streams. Paced (Voice), only up to revealTo(i), an offset in the raw text
// (cues included): the text up to there, and a drawing once i reaches its fence; showAll() shows the rest.
// glow(start, end): the sentences of raw text [start, end) are being spoken (.spoken); glow(start, end, true): the
// block rendered from [start, end) glows whole; glow(null): none.
// Cues: a part named by a cue already seen in the stream when it is drawn waits, hidden, until that cue's text is
// revealed; a part drawn before any cue names it stays shown. The latest revealed cued sentence lights its parts.
const DRAWING = /^ {0,3}(```|~~~)\s*(mermaid|svg|plot|anim)\b/;
const ANIM_FENCE = /^ {0,3}(```|~~~)[ \t]*anim\b/, ANIM_FENCES = /^ {0,3}(```|~~~)[ \t]*anim\b/gm;
function answerView(course, { paced = false } = {}) {
  const done = h("div"), tail = h("div");      // (done: the text and drawings written; tail: the text after, still coming)
  const root = h("div", { class: "ans live" }, h("div", { class: "msg-a", onclick: (e) => tapCues(e, root) }, done, tail));
  const st = root.cue = { build: true, shown: new Set(), on: [], named: new Set() };
  // taken: the raw text already written or drawn; open: the svg drawing streaming in at `taken`; figs: drawings done;
  // live: drawn on as it goes up (streamed in, or paced: even an answer that arrived whole before its first paint);
  // said: the raw text being spoken, [start, end).
  let acc = "", taken = 0, upto = 0, ended = false, all = false, live = paced, open = null, figs = [], said = null;
  let fresh = [];         // svg parts drawn while streaming, not yet stroked on: each is, once it is first in view
  let drawn = Promise.resolve();      // the drawings put up so far are drawn (Mermaid renders later)
  const got = (n) => { if (live) fresh.push(n); };
  const pens = () => {
    if (!root.isConnected) return;
    let k = 0;
    fresh = fresh.filter((n) => { const r = penOn(n, k); if (r.did) k++; return r.left; });
  };
  const shownTo = () => (all || !paced ? acc.length : Math.min(upto, acc.length));
  const write = (md, at = taken) => { if (md.trim()) done.append(...fromMd(cueMd(md, course, at), md, at)); };
  const paint = () => {
    if (said) track = inThread(last) ?? track;       // (scrolled away from it: stay there; back on it: follow again)
    for (const m of acc.matchAll(CUE)) st.named.add(m[1]);      // first: a part drawn now must know it is named
    const lim = shownTo(), final = ended && lim >= acc.length;
    tail.replaceChildren();
    for (;;) {
      const rest = acc.slice(taken), f = rest.search(/^ {0,3}(```|~~~)/m);
      // (Paced, nothing goes up before the first reveal: a drawing the answer opens with waits for the first piece
      // said, so the cues streamed by then decide which of its parts wait for their sentence.)
      if (f < 0 || taken + f > lim || (paced && !all && !upto)) {    // text: everything before the last blank line that isn't inside $$…$$
        const txt = acc.slice(taken, lim);
        let cut = final ? txt.length : 0;
        for (let i = txt.lastIndexOf("\n\n"); !final && i > 0; i = txt.lastIndexOf("\n\n", i - 1)) {
          if ((txt.slice(0, i).split("$$").length - 1) % 2 === 0) { cut = i + 2; break; }
        }
        write(txt.slice(0, cut));
        taken += cut;
        const t = acc.slice(taken, lim);
        const md = halfCut(t, final);   // not half a cue or spoken line
        tail.replaceChildren(...fromMd(cueMd(md, course, taken), md, taken));
        break;
      }
      write(rest.slice(0, f));
      taken += f;
      const block = acc.slice(taken), nl = block.indexOf("\n"), isDraw = DRAWING.test(block), mark = block.trimStart().slice(0, 3);
      const close = block.slice(1).match(new RegExp(`\\n {0,3}${mark}[ \\t]*(?:\\n|$)`));
      // Still streaming in: an svg drawing goes up as its elements close, code shows as it comes. (Paced, a drawing
      // goes up whole once it is complete, every part decided then, with all the cues streamed so far.)
      if (!close) {
        if (!isDraw) { if (final) write(block); else tail.replaceChildren(...fromMd(cueMd(block, course, taken), block, taken)); }
        else if (/^\s*(```|~~~)\s*svg/.test(block) && (all || !paced)) {
          if (!open) open = svgStream();
          if (nl > 0 && open.feed(block.slice(nl + 1), got)) {
            open.el = done.appendChild(h("div", { class: "ans-fig" }, open.fig));
            drawn = liveDrawings(done).then(cues);
          }
        } else if (ANIM_FENCE.test(block) && (all || !paced)) {     // a running visualization: built as it is written
          if (!open) { open = { anim: animLive(got) }; open.el = done.appendChild(h("div", { class: "ans-fig" }, open.anim.box)); }
          if (nl > 0) open.anim.feed(block.slice(nl + 1));
        } else if (/mermaid/.test(block.slice(0, nl < 0 ? 20 : nl))) loadMermaid().catch(() => {});   // it loads meanwhile
        if (final) {           // never closed: what was drawn of it stays, otherwise its source is text
          if (isDraw && open && open.anim) { open.anim.finish(); figs.push({ el: open.el, end: acc.length }); }
          else if (isDraw && open && open.count) figs.push({ el: open.el, end: acc.length });
          else if (isDraw) { open?.el?.remove(); write(block); }
          open = null;
          taken = acc.length;
        }
        break;
      }
      const end = 1 + close.index + close[0].length, src = block.slice(0, end);
      if (!isDraw) { write(src); taken += end; continue; }       // a code block is text
      taken += end;
      if (open && open.anim) {        // the running visualization built so far gives way to its player, at the same step
        const at = open.anim.finish(), fig = h("div", { class: "ans-fig" }, ...renderMd(src, course).childNodes);
        fresh = fresh.filter((n) => !open.el.contains(n));
        open.el.replaceWith(fig);
        const a = animOf($(".anim-box", fig));
        if (a && stillMotion()) a.go(a.steps);
        else if (a) { a.go(Math.max(1, at)); if (at < a.steps) a.play(); }     // (plays on from there, not from the start)
        open = null;
        figs.push({ el: fig, end: taken });
        drawn = liveDrawings(done).then(cues);
        continue;
      }
      let el = open && open.el;
      if (el) open.feed(block.slice(nl + 1, 1 + close.index), got);
      // Nothing streamed (no viewBox, or it arrived whole), or a piece it couldn't read: drawn whole.
      if (!el || !open.count || !open.sound()) {
        const fig = h("div", { class: "ans-fig" }, ...renderMd(src, course).childNodes);
        if (el) { fresh = fresh.filter((n) => !el.contains(n)); el.replaceWith(fig); } else done.append(fig);
        el = fig;
        drawn = liveDrawings(done).then(cues);       // (inlines the svg at once; Mermaid draws later)
        $$(".cue-svg", fig).forEach((s) => [...s.children].forEach((n) => { if (n.localName !== "defs") got(n); }));
        // A running visualization: read aloud, the voice moves it (speaker); written, it plays once as it goes up.
        for (const box of $$(".anim-box", fig)) {
          const a = animOf(box);
          // (paced, once all shows: the reading is over or never reached it, so it keeps its last step)
          if (a && paced) { if (!all) a.go(1); } else if (a && live && !stillMotion()) a.play({ from0: true });
        }
      }
      open = null;
      figs.push({ el, end: taken });
    }
    cues();
    pens();       // after the cues, so a part waiting for its sentence is drawn on when it appears
    glowText(root, said);      // (the text was written again: the sentence being said glows again)
    keep();
  };
  // What is being said (the sentence, or the drawing it describes) stays in view while the student follows it.
  // last: what that was, last time, so a student who scrolled away from it isn't taken back.
  let track = true, last = [];     // (declared here, used by paint, revealTo and glow)
  const keep = () => {
    last = said && root.isConnected ? followed(root, acc.slice(said[0], said[1])) : [];
    if (track && last.length) keepInView(last);
  };
  // Which parts show and which are lit, from the text revealed so far (while this answer is building its drawing).
  const cues = () => {
    if (root.cue !== st || !root.isConnected) return;
    const lim = shownTo(), shown = acc.slice(0, lim);
    st.on = [];
    let lastCued = null;
    for (const p of cueSplit(shown)) if (p.cues.length) { p.cues.forEach((id) => st.shown.add(id)); st.on = p.cues; lastCued = p; }
    // As text, once two whole sentences have passed without naming a part, the description is over: the window's lamp
    // comes on and every part shows in its true colour. (Read aloud, the beam holds until the reading ends.)
    if (!paced && lastCued && sentences(lastCued.text).slice(1).filter((s) => s.trim() && /([.!?]["')\]]*\s+|\n+)$/.test(s)).length >= 2) st.on = [];
    // A drawing whose first two sentences after it name none of its parts was drawn without cues: it shows whole.
    for (const fg of figs) {
      if (fg.decided || fg.end > lim || $$(".mermaid-box", fg.el).some((m) => !$("svg, pre", m))) continue;   // (still drawing)
      const ids = [...cueParts(fg.el).parts.keys()];
      const after = sentences(shown.slice(fg.end).replace(/(```|~~~)[\s\S]*?(\1|$)/g, " ")).filter((s) => s.trim()).slice(0, 2);
      if (after.some((s) => [...s.matchAll(CUE)].some((m) => ids.includes(m[1])))) fg.decided = true;
      else if ((after.length === 2 && /([.!?]["')\]]*\s+|\n+)$/.test(after[1])) || (ended && lim >= acc.length)) {
        fg.decided = true;
        ids.forEach((id) => st.shown.add(id));
      }
    }
    if (paced) stepCues(root, st.on);       // (read aloud, a [#@k] puts the animation at step k as it is said)
    applyCues(root);
  };
  const view = {
    root, msg: null, settle: null, text: () => acc,
    following: () => paced && upto > 0 && track,       // (the student follows the voice: the end follows too)
    feed: (chunk) => { acc += chunk; live = true; paint(); },
    // The answer is complete (final: the saved text, in case it isn't what streamed).
    end: (final) => {
      if (final != null && final !== acc) {
        if (!final.startsWith(acc)) { done.replaceChildren(); taken = 0; open = null; figs = []; }      // (its drawings too)
        acc = final;
      }
      ended = true;
      if (paced && !all) paint(); else view.showAll();
    },
    // (Following the newest words down, unless the student scrolled up; what is being said stays in view while the
    // student follows it: decided before this scrolls.)
    revealTo: (i) => {
      track = inThread(last) ?? true;       // (the student is following it, or it's the first)
      if (i > upto) {
        const th = root.closest(".thread"), follow = th && th.scrollHeight - th.scrollTop - th.clientHeight < 80;
        upto = i;
        paint();
        if (follow) th.scrollTop = th.scrollHeight;
      }
      return drawn;
    },
    glow: (s, e, whole = false) => {
      said = s == null ? null : [s, e, whole];
      glowText(root, said);
      keep();
    },
    showAll: () => {
      all = true;
      said = null;
      paint();
      if (root.cue === st) endCues(root);
      pens();
      if (ended && view.settle) { const s = view.settle; view.settle = null; s(); }
    },
  };
  return view;
}

// ▶ Play on a finished answer: nothing is hidden or written again; the sentence being said glows and the drawing
// parts it names light up, in this answer only. Same shape as answerView's handle.
function playView(root, m) {
  root.__step = null;          // (a fresh reading: each step cue moves its animation again)
  const body = $(".msg-a", root);
  if (body) fromMd(body, m.text, 0);
  inlineDrawings(root);
  litOnly(root);
  const st = root.cue = { build: false, shown: new Set(), on: [] };
  let last = [];        // what was being said (a sentence, or the drawing it describes), as answerView keeps it
  return {
    root, msg: m,
    revealTo: (i) => {
      st.on = [];
      for (const p of cueSplit(m.text.slice(0, i))) if (p.cues.length) st.on = p.cues;
      stepCues(root, st.on);
      if (root.cue === st) applyCues(root);
      return Promise.resolve();
    },
    // What is being said stays in view while the student follows it (it was in view, or it's the first). (revealTo
    // has lit the parts this sentence names.)
    glow: (s, e, whole = false) => {
      const follow = inThread(last) ?? true;
      glowText(root, s == null ? null : [s, e, whole]);
      last = s == null ? [] : followed(root, m.text.slice(s, e));
      if (last.length && follow) keepInView(last);
    },
    showAll: () => { glowText(root, null); if (root.cue === st) endCues(root); },
  };
}

// The sentences of root covering raw text [span[0], span[1]) glow (.spoken); span null: none. A sentence is the
// .snt elements sharing a data-o (its offset in the raw text, from cueMd); the one the span starts inside counts too.
// span[2] (a block said as one line: its spoken line, or the line said for it): the block glows whole, every
// sentence in it too, even a block with none (a formula, code); a block it can't find, nothing.
function glowText(root, span) {
  const els = $$(".snt", root);
  $$(".spoken:not(.snt)", root).forEach((el) => el.classList.remove("spoken"));
  if (span && span[2]) {
    const lit = blockEls(root, span[0], span[1]);
    for (const el of els) el.classList.toggle("spoken", lit.some((b) => b.contains(el)));
    lit.forEach((b) => b.classList.add("spoken"));
    return;
  }
  let from = -1;
  if (span) for (const el of els) { const o = +el.dataset.o; if (o <= span[0] && o > from) from = o; }
  if (span && from < 0) from = span[0];
  for (const el of els) { const o = +el.dataset.o; el.classList.toggle("spoken", !!span && o >= from && o < span[1]); }
}
// An answer's top-level blocks as rendered from md (from offset `at` of the raw text): each keeps where it came from
// (rawMd), so blockEls can find a block among them. Returns the nodes.
function fromMd(box, md, at) {
  const src = [md, at];
  for (const el of box.children) el.rawMd = src;
  return [...box.childNodes];
}
// The top-level blocks of root rendered from raw text [s, e), found by their place among the blocks written with
// them: their text rendered with that range swapped for a marker paragraph puts the marker where they start. They
// must look as the range does rendered alone (same tags, same words), or it's none: never the wrong text. (No marks
// go into the maths or code: the rendering is untouched.)
const BLOCK_AT = new Map();
const blockWords = (el) => el.textContent.replace(/\s+/g, "");
function blockEls(root, s, e) {
  if (!(e > s)) return [];
  const tops = $$(".msg-a > *, .msg-a > div > *", root).filter((el) => el.rawMd);
  const src = tops.map((el) => el.rawMd).find(([md, at]) => at <= s && e <= at + md.length);
  if (!src) return [];
  const [md, at] = src, kids = tops.filter((el) => el.rawMd === src), key = `${at} ${s} ${e} ${md}`;
  let hit = BLOCK_AT.get(key);
  if (!hit) {
    const alone = [...renderMd(md.slice(s - at, e - at)).children].map((el) => [el.tagName, blockWords(el)]);
    const k = [...renderMd(`${md.slice(0, s - at)}\n\n\uE004\n\n${md.slice(e - at)}`).children].findIndex((el) => el.textContent.trim() === "\uE004");
    hit = { k, alone };
    BLOCK_AT.set(key, hit);
    if (BLOCK_AT.size > 50) BLOCK_AT.delete(BLOCK_AT.keys().next().value);
  }
  const { k, alone } = hit, els = k < 0 ? [] : kids.slice(k, k + alone.length);
  return alone.length && els.length === alone.length && els.every((el, i) => el.tagName === alone[i][0] && blockWords(el) === alone[i][1]) ? els : [];
}
// The part of the thread that shows its text: below the chat bar stuck at its top.
function threadView(th) {
  const t = th.getBoundingClientRect();
  let top = t.top;
  for (const el of $$(":scope > .chat-bar", th)) {
    const r = el.getBoundingClientRect();
    if (r.height && r.top <= top + 4 && r.bottom > top) top = r.bottom;
  }
  return { top, bottom: t.bottom };
}
// The box around els (those on the page with a box: a part not drawn has none), or null.
function rectOf(els) {
  const rs = els.filter((el) => el.isConnected).map((el) => el.getBoundingClientRect()).filter((r) => r.width || r.height);
  if (!rs.length) return null;
  return { top: Math.min(...rs.map((r) => r.top)), bottom: Math.max(...rs.map((r) => r.bottom)) };
}
// What a voice reading keeps in view, as a list of elements: the drawing the sentence being said (its raw text, said)
// describes, if one of its cues lit parts of it (the whole figure if it fits the thread, otherwise just the lit
// parts); otherwise that sentence.
function followed(root, said) {
  const lit = /\[#[A-Za-z]/.test(said) ? $$(".cue-on", root) : [];
  const figs = [...new Set(lit.map((el) => el.closest(".diagram")))], th = root.closest(".thread");
  if (th && rectOf(lit)) {       // (lit parts with no box: the sentence)
    const v = threadView(th);
    return figs.length === 1 && figs[0] && figs[0].getBoundingClientRect().height <= v.bottom - v.top - 16 ? figs : lit;
  }
  const sp = $(".spoken", root);
  return sp ? [sp] : [];
}
// Whether els (an element, or a list: see followed) are in the thread's view; null if none is on the page (with a box).
function inThread(els) {
  els = [els].flat();
  const r = rectOf(els), th = r && els.find((el) => el.isConnected).closest(".thread");
  if (!th) return r ? false : null;
  const v = threadView(th);
  return r.bottom > v.top && r.top < v.bottom;
}
function keepInView(els) {       // (scrolls only the thread, never the page; something tall shows from its start)
  els = [els].flat();
  const th = els.find((el) => el.isConnected)?.closest(".thread");
  if (!th) return;
  for (let k = 0; k < 2; k++) {      // (scrolling can stick or unstick the chat bar over the top: look again once)
    const r = rectOf(els), v = threadView(th), pad = 8;
    if (!r) return;
    if (r.top < v.top + pad) th.scrollTop -= v.top + pad - r.top;
    else if (r.bottom > v.bottom - pad) th.scrollTop += Math.min(r.bottom - v.bottom + pad, r.top - v.top - pad);
    else return;
  }
}

// An ```svg drawing as it streams in: a scanner over the block's body that tracks tag depth (skipping comments and
// quoted ">") puts up the root once its opening tag is complete, then each top-level element once it closes.
// Every piece goes through inlineSvg's allowlist; the root also gets the hub's arrowhead (unless the drawing defines
// its own, as in svgImage). A root without a viewBox is left to be drawn whole (off), and so is a drawing with a
// piece that wouldn't parse or whose tags didn't add up (!sound()). feed(body so far, got) calls got(element) for
// each element put up, and returns true when the root has just gone up.
function svgStream() {
  let pos = 0, depth = 0, start = -1, over = false, bad = false, hub = null, last = "";
  // Sound: the root closed with nothing after it (a lost count would end it early, or never), every piece read.
  const s = { fig: null, root: null, count: 0, off: false, sound: () => over && !bad && !last.slice(pos).includes("<") };
  const pre = svgPrefix();      // (the whole drawing's: its pieces' ids and references match)
  const piece = (src) => inlineSvg(svgFix(`<svg xmlns="${SVG_NS}" xmlns:xlink="${XLINK_NS}">${src}</svg>`), pre);
  s.feed = (src, got) => {
    let up = false;
    last = src;
    const add = (part) => {
      const w = piece(part);
      if (!w) { bad = true; return; }
      if (hub && w.querySelector(`[id="${pre}arrow"]`)) { hub.remove(); hub = null; }
      for (const n of [...w.children]) { s.root.append(n); s.count++; got(n); }
    };
    while (!s.off && !over) {
      const lt = src.indexOf("<", pos);
      if (lt < 0) { pos = src.length; break; }
      if (src.length - lt < 4) break;                // "<!-" or a name: wait for more
      if (src.startsWith("<!--", lt)) { const e = src.indexOf("-->", lt + 4); if (e < 0) break; pos = e + 3; continue; }
      if (src.startsWith("<![CDATA[", lt)) { const e = src.indexOf("]]>", lt + 9); if (e < 0) break; pos = e + 3; continue; }
      if (src[lt + 1] === "!" || src[lt + 1] === "?") { const e = src.indexOf(">", lt); if (e < 0) break; pos = e + 1; continue; }
      let q = "", e = -1;
      for (let i = lt + 1; i < src.length; i++) {
        const c = src[i];
        if (q) { if (c === q) q = ""; } else if (c === '"' || c === "'") q = c; else if (c === ">") { e = i; break; }
      }
      if (e < 0) break;                              // the tag is still streaming in
      pos = e + 1;
      const tag = src.slice(lt, pos), closing = tag[1] === "/", empty = /\/\s*>$/.test(tag);
      if (!s.root) {
        if (closing || !/^<svg[\s/>]/i.test(tag)) continue;
        const r = inlineSvg(svgFix(`${tag.replace(/\/\s*>$/, ">")}</svg>`), pre);
        if (!r || !r.hasAttribute("viewBox")) { s.off = true; break; }
        hub = piece(SVG_ARROW).firstElementChild;
        r.prepend(hub);
        s.root = r;
        s.fig = h("figure", { class: "diagram svg-box" }, r);
        up = true;
        if (empty) over = true; else depth = 1;
      } else if (closing) {
        if (--depth === 1 && start >= 0) { add(src.slice(start, pos)); start = -1; }
        if (depth < 1) over = true;                  // the root closed
      } else if (depth === 1) {
        if (empty) add(tag); else { start = lt; depth = 2; }
      } else if (!empty) depth++;
    }
    return up;
  };
  return s;
}

// Pen: a part is stroked on (stroke-dashoffset from its length, --len, to 0) as it comes into view; fills fade in,
// and so do text and dashed lines (which keep their dashes). Elements still hidden by a cue wait: { did: any drawn
// now, left: how many still wait }. k staggers the parts that go up together.
// Yellow Room: instead of a pen, the beam writes each part top to bottom as it goes up (world.js, YR.beam): 160 ms, linear,
// once per part; a part waiting hidden for its sentence is written when it appears; none of it under reduced motion.
function penOn(node, k = 0) {
  return YR.beam(node, k);
}

// An answer's text (md: from a line start, at offset `at` of the answer's raw text), rendered exactly as renderMd
// renders it, with its sentences marked for the spoken glow (.snt spans, data-o: the raw offset where each starts)
// and its cues kept as data-cues on the paragraph (or item) of the sentence that carried them, for a tap to light.
// The marks must never change the rendering: if the marked render differs from the plain one (apart from the marks),
// the marks inside lines are dropped, and failing that the whole text is one sentence.
function cueMd(md, course, at = 0) {
  md = String(md);
  const same = (a, b) => a.innerHTML.replace(SNT_MARKS, "").replace(/clip[0-9a-z]*/g, "clip") === b.innerHTML.replace(/clip[0-9a-z]*/g, "clip");
  const plain = renderMd(md, course);       // (a plot's clip id is random: not a difference)
  let box = renderMd(markSentences(md, at), course), start = null;
  if (!same(box, plain)) {
    box = renderMd(markSentences(md, at, true), course);
    if (!same(box, plain)) { box = plain; start = at; }
  }
  spanSentences(box, start);
  if (start != null) { cueBlocks(md, course, box); return box; }
  // A cue belongs to the sentence it is in: its paragraph (or item) carries it.
  const snts = $$(".snt", box).map((el) => [+el.dataset.o, el]);
  for (const m of md.matchAll(CUE)) {
    const c = at + m.index;
    let el = null, o = -1;
    for (const [k, e] of snts) if (k <= c && k > o) { o = k; el = e; }
    // (a cue a sentence opens with sits before its mark, on the same line: it is that sentence's)
    const next = snts.find(([k]) => k > c && CUE_ONLY.test(md.slice(c - at, k - at)));
    if (next) el = next[1];
    const blk = (el || box).closest("p, li, h1, h2, h3, h4, h5, h6, td, th, blockquote, dd") || $("p, li, h1, h2, h3, h4, h5, h6, td, th, blockquote, dd", box);
    if (blk && box.contains(blk)) blk.dataset.cues = `${blk.dataset.cues || ""} ${m[1]}`.trim();
  }
  return box;
}
// Cues on their paragraphs without sentence marks: rendered as markers, each marker's block (by its place among
// the blocks) carries its cue in box, the same text rendered plain.
const CUE_BLOCK = "p, li, h1, h2, h3, h4, h5, h6, td, th, blockquote, dd";
function cueBlocks(md, course, box) {
  const ids = [];
  const marked = renderMd(md.replace(new RegExp(`[ \\t]?\\[#(${CUE_ID})\\]`, "g"), (_, id) => `\uE000${ids.push(id) - 1}\uE001`), course);
  const from = $$(CUE_BLOCK, marked), to = $$(CUE_BLOCK, box);
  const walk = document.createTreeWalker(marked, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) for (const m of walk.currentNode.nodeValue.matchAll(/\uE000(\d+)\uE001/g)) {
    const blk = to[from.indexOf(walk.currentNode.parentElement.closest(CUE_BLOCK))] || to[0];
    if (blk) blk.dataset.cues = `${blk.dataset.cues || ""} ${ids[+m[1]]}`.trim();
  }
}
// Finished answers are rendered once and reused, like renderMdCached.
const CUE_CACHE = new Map();
function cueMdCached(text, course) {
  const key = `${course}\u0000${text}`, hit = CUE_CACHE.get(key), box = document.createElement("div");
  if (hit != null) { box.innerHTML = hit; return box; }
  const fresh = cueMd(text, course);
  CUE_CACHE.set(key, fresh.innerHTML);
  if (CUE_CACHE.size > 300) CUE_CACHE.delete(CUE_CACHE.keys().next().value);
  return fresh;
}

// The spoken glow needs to know which rendered words are which raw text. Before rendering, a mark carrying its raw
// offset goes in where each sentence starts: at each line's content (after any list, task box, heading, quote or
// table-cell marker) and after each ". " / "? " / "! " in it (linesOnly: line starts only). A mark goes inside an
// emphasis opener (**…), never between characters renderMd takes as code, a [[term]], maths, an HTML tag or a link
// target (mdProtected: its own regexes), never before an autolink, and not on lines a character could change
// (fences, table rules, rules and setext underlines, link definitions, HTML lines). spanSentences then wraps each
// run of text in a .snt span with the offset of the mark before it; maths, inline code and term buttons become .snt
// whole; code blocks (never read out) don't glow. A sentence missing a mark joins the one before: it glows with it.
const SNT_OPEN = "", SNT_CLOSE = "", SNT_MARKS = /\d+/g;
function mdProtected(md) {      // an id per character: 0, or the code / term / maths / tag range it is in
  const id = new Int32Array(md.length + 1);
  let t = md, n = 0;
  // Like renderMd's replacements in order, each match taken out of what the later ones see (as x's).
  const pass = (re, fill = true) => {
    let out = "", last = 0;
    for (const m of t.matchAll(re)) {
      const a = m.index + (m.groups?.pre?.length || 0), b = m.index + m[0].length;
      n++;
      for (let i = a; i < b; i++) if (!id[i]) id[i] = n;       // (inside an earlier range: it stays that range)
      if (!fill) continue;
      out += t.slice(last, a) + (m.groups?.keep != null ? `xx${m.groups.keep}xx` : "x".repeat(b - a));
      last = b;
    }
    if (fill) t = out + t.slice(last);
  };
  pass(/```[\s\S]*?```|`[^`\n]+`/g);
  pass(/\[\[(?<keep>[^[\]\n]{1,120}?)\]\]/g);         // (a term's words stay: its maths is still maths)
  pass(/\$\$([\s\S]+?)\$\$/g);
  pass(/(?<pre>^|[^\\$])\$([^\s$](?:[^$\n]*?[^\s$])?)\$(?!\d)/g);
  pass(/<\/?[A-Za-z][^>\n]*>|\]\([^)\n]*\)|\]\[[^\]\n]*\]/g, false);
  return id;
}
function markSentences(md, at, linesOnly = false) {
  const prot = mdProtected(md), out = [];
  let pos = 0, fence = "";
  for (const line of md.split("\n")) {
    const f = line.match(/^\s*(?:(?:[-*+]|\d{1,9}[.)])\s+|>\s?)*(`{3,}|~{3,})/);
    let s = line;
    if (fence) { if (f && f[1][0] === fence[0] && f[1].length >= fence.length) fence = ""; }
    else if (f) fence = f[1];
    else if (!/^\s*\[say:/.test(line) && !/^\s*(<|([-*_=]\s*){3,}$|\|?[\s:|]*-[\s:|-]*$)|^\s{0,3}(=+|-+)\s*$|^\s{0,3}\[[^\]]+\]:/.test(line)) {
      const pre = line.match(/^\s*(?:(?:[-*+]|\d{1,9}[.)])\s+(?:\[[ xX]\]\s+)?|#{1,6}\s+|>\s?|\|\s*)*/)[0].length;
      const spots = [];
      const add = (i) => {
        i += line.slice(i).match(CUE_LEAD)[0].length;   // after a cue (it goes with the space before it)
        i += line.slice(i).match(/^[*_~]*/)[0].length;          // inside an emphasis opener, not before it
        const g = pos + i;
        if (i >= line.length || /\s/.test(line[i]) || (prot[g] && prot[g] === prot[g - 1])
          || /^(www\.|https?:|[\w.+-]+@)/i.test(line.slice(i))) return;
        if (spots[spots.length - 1] !== i) spots.push(i);
      };
      if (pre < line.length && (pre === 0 || /\s/.test(line[pre - 1]))) add(pre);
      if (!linesOnly) for (const m of line.matchAll(/[.!?]["')\]]*[ \t]+(?=\S)/g)) if (m.index + m[0].length > pre) add(m.index + m[0].length);
      let k = 0;
      s = "";
      for (const i of spots) { s += line.slice(k, i) + SNT_OPEN + (at + pos + i) + SNT_CLOSE; k = i; }
      s += line.slice(k);
    }
    out.push(s);
    pos += line.length + 1;
  }
  return out.join("\n");
}
const BLOCK = "p, ul, ol, li, table, thead, tbody, tfoot, tr, td, th, caption, pre, div, blockquote, h1, h2, h3, h4, h5, h6, figure, details, summary, hr, dl, dd, dt, .katex-display";
function spanSentences(box, start = null) {
  let cur = start;
  const inline = (n) => n && (n.nodeType === 3 || (n.nodeType === 1 && !n.matches(BLOCK)));
  const walk = (el) => {
    for (const n of [...el.childNodes]) {
      if (n.nodeType === 1) {
        if (n.matches(".katex, .katex-display, pre, code, button.term, svg, .diagram, summary")) {      // whole: no spans inside
          const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
          while (w.nextNode()) if (w.currentNode.nodeValue.includes(SNT_OPEN)) w.currentNode.nodeValue = w.currentNode.nodeValue.replace(SNT_MARKS, "");
          if (cur != null && !n.matches("pre, svg, .diagram, summary")) { n.classList.add("snt"); n.dataset.o = cur; }
        } else walk(n);
      } else if (n.nodeType === 3 && (cur != null || n.nodeValue.includes(SNT_OPEN))) {
        const bits = n.nodeValue.split(/(\d+)/);
        // (the space between blocks stays as it is; between words and inline elements it glows too)
        if (bits.length === 1 && !/\S/.test(bits[0]) && !(inline(n.previousSibling) && inline(n.nextSibling))) continue;
        const out = [];
        bits.forEach((b, i) => {
          if (i % 2) cur = +b;
          else if (b) out.push(cur == null || (!/\S/.test(b) && bits.length > 1) ? b : h("span", { class: "snt", "data-o": cur }, b));
        });
        n.replaceWith(...out);
      }
    }
  };
  walk(box);
  for (const el of box.querySelectorAll("*")) for (const a of el.attributes) {      // (an image's words, a term, a link)
    if (a.value.includes(SNT_OPEN)) a.value = a.value.replace(SNT_MARKS, "");
  }
}

// A tap on a paragraph of an answer lights the parts of its drawing that the paragraph's cues name.
function tapCues(e, root) {
  if (e.target.closest("a, button, .spoiler") || !getSelection().isCollapsed) return;
  const ids = (e.target.closest("[data-cues]")?.dataset.cues || "").split(" ").filter(Boolean);
  if (ids.length && showCues(ids, root)) $(".cue-on", root)?.scrollIntoView({ block: "nearest" });
  else if (root.cue && !root.cue.build) endCues(root);
}

// SVG drawings go in as live (cleaned) SVG, so cues can reach their parts (at the size their image had: inlineSvg).
function inlineDrawings(c) {
  $$(".svg-box[data-src]", c).forEach((fig) => {
    const img = $("img", fig), svg = img && inlineSvg(fig.dataset.src);
    if (svg) img.replaceWith(svg);
  });
}
// The finished answer (to) takes the drawings of the one written (from) as they are, drawn and sized, so nothing
// moves while an image loads or Mermaid draws again; only if they are the same drawings in the same order. Returns to.
function keepDrawings(from, to) {
  const was = $$(".diagram", from), now = $$(".diagram", to);
  if (was.length !== now.length || was.some((d, i) => d.className !== now[i].className)) return to;
  endCues(from);         // (an answer from another device never ended its cues: none hidden or lit stays so)
  for (const el of $$(".pen, .pen-fade", from)) el.classList.remove("pen", "pen-fade");    // (moved, they'd start again)
  now.forEach((d, i) => d.replaceWith(was[i]));
  return to;
}
// An answer's drawings, while it is written: live SVG, with the cues so far. Resolves once any Mermaid diagram is
// drawn (and cued).
function liveDrawings(c) {
  const root = c.closest(".ans") || c;
  inlineDrawings(c);
  applyCues(root);
  return drawMermaid().then(() => applyCues(root));
}

function inlineMd(t, courseId) {
  const box = renderMd(t, courseId);
  const p = box.firstElementChild;
  return p && p.tagName === "P" && box.children.length === 1 ? [...p.childNodes] : [...box.childNodes];
}

// ---- copy and print a chat

// A small paper tag rising above the bottom, with a lamp: amber for information, red for a failure.
const FAILURE = /blocked|couldn't|can't|failed|isn't available|isn't responding|no command|isn't an image|went wrong|not available|too long/i;
function toast(msg) {
  const t = h("div", { class: "toast" + (FAILURE.test(String(msg)) ? " fail" : ""), role: "status" }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), 2400);
}

// navigator.clipboard needs a secure page; over the Wi-Fi address (http) the old copy command is the fallback.
async function copyText(text, btn) {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch {
    const ta = h("textarea", { style: "position:fixed;opacity:0" });
    ta.value = text; document.body.append(ta); ta.select();
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    ta.remove();
  }
  if (btn) { const old = btn.textContent; btn.textContent = ok ? "Copied" : "Couldn't copy"; setTimeout(() => { btn.textContent = old; }, 1500); }
  else toast(ok ? "Copied" : "Couldn't copy");
}

// Describes the chat, not the deck open now: its one deck (with the title if that's the open one), or every deck it covers.
function chatMeta(chat, deck) {
  const code = chat.code || (deck && deck.code) || "";
  const decks = [...new Set((chat.messages || []).map((m) => msgDeck(m, chat)).filter(Boolean))];
  const one = decks.length > 1 ? "" : decks[0] || chat.deck || "";
  const where = decks.length > 1 ? decks.join(", ") : deck && deck.tag === one ? `${deck.tag} · ${deck.title}` : one;
  return [code, where, chat.updated || chat.created || ""].filter(Boolean).join(" · ");
}

// Copied Markdown shows terms as plain words, without the [[…]] that makes them buttons (or any cues).
const unmark = (t) => uncue(unsay(t)).replace(/\[\[([^[\]\n]{1,120}?)\]\]/g, "$1");

function chatMarkdown(chat, deck) {
  const out = [`# ${chat.title || "Tutor chat"}`, "", `_${chatMeta(chat, deck)}_`, ""];
  for (const m of chat.messages || []) {
    if (m.role === "q") out.push(`**You**${m.slide ? ` (${[msgDeck(m, chat), `slide ${m.slide}`].filter(Boolean).join(" ")})` : ""}: ${m.text}`, "");
    else out.push(unmark(m.text).trim(), "", "---", "");
  }
  return out.join("\n");
}

function copyChat(chat, deck) {
  if (!chat || !(chat.messages || []).length) return toast("Nothing to copy yet");
  copyText(chatMarkdown(chat, deck));
}

// Print only the chat (questions, answers with rendered maths); the browser's dialog offers "Save as PDF".
function printChat(chat, deck) {
  if (!chat || !(chat.messages || []).length) return toast("Nothing to print yet");
  const courseId = chat.course || (deck && deck.course);
  const code = chat.code || (deck && deck.code) || "";
  const root = h("article", { id: "print-root" },
    h("div", { class: "print-head" }, h("span", {}, ["Tutr", code, deck && deck.tag].filter(Boolean).join(" · ")),
      h("span", {}, new Date().toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" }))),
    h("h1", {}, chat.title || "Tutor chat"), h("p", { class: "print-meta" }, chatMeta(chat, deck)));
  for (const m of chat.messages) {
    if (m.role === "q") root.append(h("p", { class: "print-q" }, h("b", {}, "You"), m.slide ? ` (${[msgDeck(m, chat), `slide ${m.slide}`].filter(Boolean).join(" ")})` : "", ": ", m.text));
    else { const b = renderMd(m.text, courseId); b.className = "print-a"; $$("details", b).forEach((x) => { x.open = true; }); root.append(b); }
  }
  // A running visualization prints as each scene's last step, with its captions (anim.js).
  const anims = $$(".anim-box", root).map((box) => { const r = animPrint(box.dataset.src || ""); box.replaceWith(r.el); return r.ready; });
  $("#print-root")?.remove();
  document.body.append(root);
  document.body.classList.add("printing");
  const done = () => { document.body.classList.remove("printing"); root.remove(); };
  window.addEventListener("afterprint", done, { once: true });
  // Diagrams are drawn asynchronously; wait for them so they appear in the PDF.
  setTimeout(() => Promise.all([drawMermaid(), ...anims]).finally(() => setTimeout(() => window.print(), 80)), 80);
}

function metaText(m) {
  const who = APP.models.find((x) => x.id === m.model);
  const name = who ? (who.iq !== undefined ? `${who.label} · ${who.iq}` : who.label) : "";
  return [name, m.ms ? `${(m.ms / 1000).toFixed(0)} s` : "", m.cost != null ? `$${(+m.cost).toFixed(2)}` : ""].filter(Boolean).join(" · ");
}

// Scroll to the end now and again once a new answer is laid out (off-screen answers skip layout, content-visibility:
// a new one counts as 240px until its first frame).
const bottom = (th) => { th.scrollTop = th.scrollHeight; requestAnimationFrame(() => requestAnimationFrame(() => { th.scrollTop = th.scrollHeight; })); };
let askSeq = 0;     // the newest question: only its answer gets the "what next" links
async function tutorAsk(mode, question = "", { spoken = false, drill = null } = {}) {
  if (APP.scope === "deck" && DECK_MODES.includes(mode)) mode += "_deck";
  if (mode === "drill" || mode === "practice") {          // a drill and Practice by topic always start their own chat
    const d0 = APP.deck;
    if (d0.chat) d0.chats = [{ id: d0.chat.id, title: d0.chat.title, updated: d0.chat.updated }, ...(d0.chats || [])].slice(0, 5);
    d0.chat = null;
    chatSwitched(d0.course);
    if ($("#thread")) drawThread();
  }
  if (APP.tutor !== "open" || !$("#thread")) { APP.tutor = "open"; renderTutor(); }
  let th = $("#thread");
  const d = APP.deck;
  const n = Math.min(APP.n, d.slides);
  const seq = ++askSeq;
  const turn = newTurnId();
  MY_TURNS.set(turn, () => {});
  // The photos attached in the Ask box go with it (the hub takes them off the box on every device, and puts them
  // back if the question fails).
  const photos = d.course === DRAFT.course ? DRAFT.photos.slice() : [];
  if (photos.length) { DRAFT.photos = []; drawTray(); }
  stopSpeaking();
  $(".empty", th)?.remove();
  $(".earlier", th)?.remove();
  const q = th.appendChild(qMeta(h("p", { class: "msg-q" }, (spoken ? "🎙 " : "") + askText(mode, question), h("span", { class: "where" }, mode.endsWith("_deck") ? ` · ${d.tag}` : ` · s${n}`),
    photos.length ? photoThumbs(d.course, photos) : null), { deck: d.tag, slide: n, mode }));
  // Voice: read aloud, the answer keeps pace with the voice; without it (models still loading, or failed), it shows
  // as it streams.
  const voiced = voiceOn() && VOICE.tts === "ready";
  if (voiceOn() && !voiced) {
    if (VOICE.tts === "off") { if (!VOICE.warned) toast(VOICE_OFF); VOICE.warned = true; }
    else { if (!VOICE.loadWarned) toast("The voice is still loading; showing the answer without it."); VOICE.loadWarned = true; }
  }
  const ans = answerView(d.course, { paced: voiced });
  const sp = voiced && readAloud(null, ans), spoke = VOICE.gen;     // (unlocks the audio in this tap)
  const speaking = () => sp && VOICE.gen === spoke;
  const wait = h("p", { class: "waiting" }, mode.startsWith("example") ? "Writing a worked example…" : mode.endsWith("_deck") ? "Reading the whole deck…" : "Thinking…");
  th.append(wait);
  th.scrollTop = th.scrollHeight;
  $$("#thread .msg-foot").forEach((f) => f.remove());
  let sc = null;                    // what scrolls as the answer is written
  let acc = "", fed = 0, queued = false, cost = 0, follow = true, over = false;
  const onScroll = () => { follow = sc.scrollHeight - sc.scrollTop - sc.clientHeight < 80; };
  const scrollOn = (el) => { sc?.removeEventListener("scroll", onScroll); sc = el; sc?.addEventListener("scroll", onScroll, { passive: true }); };
  scrollOn(th);
  const paint = () => {
    queued = false;
    if (over) return;
    const t0 = performance.now();
    const t = acc.slice(fed);
    ans.feed(t);
    if (sp) sp.feed(t);
    fed = acc.length;
    cost = performance.now() - t0;
    if (follow && !speaking()) sc.scrollTop = sc.scrollHeight;
  };
  // The thread was drawn again (scope switch, Read, the panel reopened…): the question and its answer so far go
  // back at its end (the same element, so its voice and glow carry on).
  const me = { d, gen: chatGen(d.course),
    place: (into) => {
      th = into;
      th.append(q, ans.root, wait);
      scrollOn(th);
    } };
  TURNS.add(me);
  // The answer comes two ways, the same text on both: this request's own stream, and the live channel. Whichever
  // is further on is shown (on a Cloudflare quick tunnel the stream only arrives at the end; the channel is live).
  const grow = (full) => {
    if (over || full.length <= acc.length) return;
    if (!acc) { wait.before(ans.root); wait.textContent = "Writing…"; wait.classList.add("still"); }   // (the scan line stops with the first text)
    acc = full;
    if (!queued) { queued = true; setTimeout(() => requestAnimationFrame(paint), Math.max(50, cost * 4)); }
  };
  const status = (t) => { if (!over) wait.textContent = `${t}…`; };
  let streamed = "", heard = "";
  MY_TURNS.set(turn, (kind, t) => {
    if (kind === "turn_start") { if (t.status) status(t.status); if (t.text) grow(heard = t.text); }
    else if (kind === "turn_status") status(t.text);
    else if (kind === "turn_text") grow(heard += t.text);
  });
  try {
    const r = await apiStream("/api/tutor", { course: d.course, tag: d.tag, n, mode, question, spoken, drill, model: APP.model, slides_only: slidesOnly(d.course),
      turn, client: DRAFT.client, photos, voiced }, {      // (voiced: read aloud as written, so the tutor keeps to the voice's limits)
      status,
      text: (t) => grow(streamed += t),
    });
    over = true;
    MY_TURNS.set(turn, () => {});          // (its end comes on the channel too: nothing to do, it's drawn)
    TURNS.delete(me);
    // Asked before a switch to another chat (New chat meanwhile): saved in its own chat, which isn't the one on screen.
    if (staleTurn(me.gen, d.course, r.chat)) {
      scrollOn(null);
      q.remove(); ans.root.remove(); wait.remove();
      return;
    }
    ans.msg = r.message;
    // The voice goes on to the end of the saved text; if that isn't what streamed, the pacing is off: all shows.
    if (sp) { if (r.message.text.startsWith(acc.slice(0, fed))) sp.feed(r.message.text.slice(fed)); else ans.showAll(); sp.end(); }
    const chat = d.chat || { id: r.chat, title: mode === "practice" ? `${MODE_LABEL.practice} · ${d.tag}` : askText(mode, question), updated: "", messages: [] };
    if (r.drill) chat.drill = r.drill;
    if (r.practice) chat.practice = r.practice;
    // (Unless the chat was fetched again meanwhile, after another device's turn, with this answer already in it.)
    if (!chat.messages.some((m) => m.role === "a" && m.text === r.message.text && m.ms === r.message.ms))
      chat.messages.push({ role: "q", mode, deck: d.tag, slide: n, text: askText(mode, question), ...(spoken ? { spoken } : {}), ...(photos.length ? { photos } : {}) }, r.message);
    chat.updated = new Date().toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
    d.chat = chat;            // (the course's: another deck of it open now has it too, the panel still on screen)
    scrollOn(null);
    if (!APP.deck || APP.deck.course !== d.course) { ans.end(r.message.text); return; }     // (another course: its voice was stopped on leaving)
    // Not in the panel any more (New chat, practice): the newest question draws the panel from the chat; an older
    // one never redraws over it (its answer is in the chat for the next redraw).
    if (!wait.isConnected) { if (seq === askSeq) drawThread(); return; }
    // Swap in just the finished answer; the rest of the thread stays as it is.
    if (!$(".chat-bar", th)) th.prepend(chatBar(chat));      // the chat's first answer
    else if (chat.drill || chat.practice) $(".chat-bar", th).replaceWith(chatBar(chat));     // the drill's tally or the topic moved on
    wait.remove();
    // Once all of it shows (now, or when the voice is done), the finished answer takes its place, keeping its drawings.
    ans.settle = () => {
      const t = ans.root.closest(".thread"), f = t && (t.scrollHeight - t.scrollTop - t.clientHeight < 80 || ans.following());
      if (ans.root.isConnected) ans.root.replaceWith(keepDrawings(ans.root, answerEl(r.message, seq === askSeq)));
      if (f) bottom(t);
    };
    if (speaking()) {        // still being read: only ■ Stop under it meanwhile (the rest comes when it settles)
      VOICE.playBtn = answerTools(r.message, false).find((x) => x.classList?.contains("play"));
      VOICE.playBtn.textContent = "■ Stop";
      ans.root.append(VOICE.playBtn);
    }
    ans.end(r.message.text);
    if (!speaking() && follow) bottom(th);
    updateComposeHint();
  } catch (e) {
    over = true;
    TURNS.delete(me);
    MY_TURNS.delete(turn);          // (if the hub answers it anyway, the live channel brings the answer in)
    if (speaking()) stopSpeaking();
    scrollOn(null);
    ans.root.remove();
    const err = h("p", { class: "err" }, e.message);
    if (wait.isConnected) wait.replaceWith(err);
    // A typed question that failed goes back in the Ask box (if it's still empty), so it can be sent again; the box's
    // input event saves it as the draft for the other devices too.
    const ta = $("#ask-input");
    if (ta && !ta.readOnly && !ta.value.trim() && question && TYPED_MODES.includes(mode)) {
      ta.value = question;
      DICT.spoken = spoken;
      ta.dispatchEvent(new Event("input"));
    }
  }
}
const TYPED_MODES = ["ask", "grill_reply", "drill_reply", "practice_reply", "voice"];

// ------------------------------------------------------------ voice
// Answers read aloud a sentence at a time (Kokoro, local, on the hub): every answer in Voice, any answer on ▶ Play.
// The sentence being said glows, and cues ([#id]) light up parts of the answer's drawing. Speech is transcribed on
// the hub too (faster-whisper), for dictation.
//   state: the voice row's (idle: hidden, waiting: to be read aloud, nothing playing yet, speaking, blocked: the
//   browser wouldn't play without a tap)
//   tts: the speech models (undefined: not asked yet, loading, ready, off); done: what ends the speech in progress
//   (the answer it paces shows whole, its glow goes); view: the answer being read (answerView / playView, its .msg
//   once known, so a redraw keeps its element); warned / loadWarned: "Voice isn't available" / "still loading" was
//   said once already (until the voice is ready); playBtn: the ▶ Play reading ■ Stop (its .msg: the answer);
//   lit: the answer whose drawing a tap or ▶ Play lit last.

const VOICE = { state: "idle", gen: 0, ctrl: null, el: null, voices: null, tts: undefined, poll: 0, playBtn: null, done: null, view: null, lit: null,
  warned: false, loadWarned: false };
const talking = () => VOICE.state === "waiting" || VOICE.state === "speaking";
const micOk = () => window.isSecureContext && !!navigator.mediaDevices?.getUserMedia && !!window.AudioWorkletNode;
const VOICE_LINE = { waiting: "Getting the voice ready…", speaking: "Speaking…",
  blocked: "The browser blocked the voice: tap ▶ Play under the answer (once it's written) to hear it." };
const VOICE_OFF = "Voice isn't available; showing the answer without it.";
const MAX_RECORDING_MS = 120000;

// Under the compose box, while an answer is read aloud (or couldn't be): what's happening, ■ Stop, voice and speed.
function voiceRow() {
  const voice = h("select", { id: "voice-pick", "aria-label": "Voice", onchange: (e) => store.set("voice", e.target.value) });
  const speed = h("select", { "aria-label": "Speed", onchange: (e) => store.set("voiceSpeed", +e.target.value) },
    ...[0.85, 1, 1.1, 1.2, 1.35].map((s) => h("option", { value: s }, `${s}×`)));
  speed.value = store.get("voiceSpeed", 1);
  return h("div", { class: "voice-row", id: "voice-row", hidden: true },
    h("span", { class: "voice-state", id: "voice-state", role: "status" }),
    h("button", { class: "key small", id: "voice-stop", type: "button", onclick: () => stopSpeaking() }, "■ Stop"), voice, speed);
}

function voiceSet(state) {
  VOICE.state = state;
  if (!talking() && VOICE.playBtn) { VOICE.playBtn.textContent = "▶ Play"; VOICE.playBtn = null; }
  const row = $("#voice-row");
  if (!row) return;
  row.hidden = state === "idle";
  row.classList.toggle("speaking", state === "speaking");     // (its pilot lamp: lit while a voice plays)
  row.classList.toggle("blocked", state === "blocked");
  $("#voice-state").textContent = VOICE_LINE[state] || "";
  $("#voice-stop").hidden = !talking();
}

function fillVoices() {
  const sel = $("#voice-pick");
  if (!sel) return;
  sel.hidden = !VOICE.voices;
  if (!VOICE.voices) return;
  sel.replaceChildren(...Object.entries(VOICE.voices.voices).map(([id, label]) => h("option", { value: id }, label)));
  sel.value = store.get("voice", VOICE.voices.default_voice);
}

// Load the speech models quietly (polling until they're up).
async function warmVoice() {
  clearTimeout(VOICE.poll);
  VOICE.tts = "loading";
  let st;
  // With the deck, the hub also opens the course's conversation now, so the first answer skips that step.
  try { st = await api("/api/voice/warm", APP.deck ? { course: APP.deck.course, tag: APP.deck.tag, model: APP.model, slides_only: slidesOnly(APP.deck.course) } : {}); } catch { VOICE.tts = "off"; return; }
  if (st.error) { VOICE.tts = "off"; return; }
  if (!st.ready) { VOICE.poll = setTimeout(warmVoice, 2000); return; }
  Object.assign(VOICE, { tts: "ready", warned: false, loadWarned: false, voices: st });
  fillVoices();
}
const warmOnce = () => { if (VOICE.tts !== "ready" && VOICE.tts !== "loading") warmVoice(); };

// ▶ Play under an answer (■ Stop while it plays): its sentences glow and its drawing lights up as it is read.
function playAnswer(m, btn) {
  if (VOICE.playBtn === btn) return stopSpeaking();
  stopSpeaking();
  warmOnce();                 // (fills the voice list)
  const root = btn.closest(".ans");
  speakAll(m.text, btn, root ? playView(root, m) : null);
}

// The tutor's SVG as live markup, rebuilt from an allowlist: SVG shapes and text with drawing attributes only, so
// nothing in it can run, fetch or navigate (a blocklist missed html:meta refresh, html:img, image-set() in style).
// Ids get their drawing's own prefix, tsvgN- (and references with them), so a part called "thread" can't take over
// the page's #thread and one drawing's gradient or marker "g" can't paint another's; class is dropped so page CSS
// (.on, .empty…) can't reach in. null if it isn't clean SVG.
const SVG_NS = "http://www.w3.org/2000/svg", XLINK_NS = "http://www.w3.org/1999/xlink";
const SVG_TAGS = new Set(("svg g defs title desc rect circle ellipse line polyline polygon path text tspan marker linearGradient "
  + "radialGradient stop clipPath mask pattern symbol use").split(" "));
const SVG_PAINT = new Set(("fill fill-opacity fill-rule stroke stroke-width stroke-dasharray stroke-dashoffset stroke-linecap "
  + "stroke-linejoin stroke-miterlimit stroke-opacity opacity font-size font-family font-weight font-style text-anchor "
  + "dominant-baseline alignment-baseline baseline-shift letter-spacing word-spacing text-decoration stop-color stop-opacity "
  + "visibility display paint-order vector-effect").split(" "));
const SVG_ATTRS = new Set([...SVG_PAINT, ...("x y x1 y1 x2 y2 cx cy r rx ry fx fy width height d points pathLength transform viewBox "
  + "preserveAspectRatio dx dy rotate textLength lengthAdjust marker-start marker-mid marker-end markerWidth markerHeight refX refY "
  + "orient markerUnits offset gradientUnits gradientTransform spreadMethod clip-path clip-rule clipPathUnits mask maskUnits "
  + "maskContentUnits patternUnits patternContentUnits patternTransform").split(" ")]);
const SVG_ID = /^[A-Za-z][\w.-]*$/;
let svgSeq = 0;
const svgPrefix = () => `tsvg${++svgSeq}-`;      // one per drawing (a streamed one's pieces share it)
// An attribute value with its url(#id) references re-pointed at prefixed ids; null if it could fetch or escape.
function svgValue(v, pre) {
  if (/\\|image-set|javascript:|expression\(|@import/i.test(v)) return null;
  v = v.replace(/url\(\s*(['"]?)#([A-Za-z][\w.-]*)\1\s*\)/g, `url(#${pre}$2)`);
  return /url\(/i.test(v.replace(/url\(#tsvg\d+-[\w.-]+\)/g, "")) ? null : v;
}
function inlineSvg(src, pre = svgPrefix()) {
  const doc = new DOMParser().parseFromString(src, "image/svg+xml");
  const root = doc.documentElement;
  if (!root || root.localName !== "svg" || root.namespaceURI !== SVG_NS || doc.getElementsByTagName("parsererror").length) return null;
  const copy = (from, to) => {
    for (const n of from.childNodes) {
      if (n.nodeType === 3 || n.nodeType === 4) { to.append(n.nodeValue); continue; }
      if (n.nodeType !== 1 || n.namespaceURI !== SVG_NS) continue;            // html:*, comments, …: gone with their subtree
      if (n.localName === "a") { copy(n, to); continue; }                       // a link: keep what it wraps, not the link
      if (!SVG_TAGS.has(n.localName)) continue;
      to.append(copy(n, cleanSvgEl(n, pre)));
    }
    return to;
  };
  const svg = copy(root, cleanSvgEl(root, pre));
  // Without a viewBox, dropping width/height would leave it drawn at 300×150 user units, cropped.
  const num = (v) => /^\d+(\.\d+)?(px)?$/.test((v || "").trim()) ? parseFloat(v) : 0;
  const w = num(root.getAttribute("width")), ht = num(root.getAttribute("height"));
  if (!svg.hasAttribute("viewBox") && w && ht) svg.setAttribute("viewBox", `0 0 ${w} ${ht}`);
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  // Sized as its image is: the column's width, no wider than its own (its width, or its height at the viewBox's
  // shape; neither: the column's).
  const vb = (svg.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number);
  const own = w || (ht && vb[2] > 0 && vb[3] > 0 ? (ht * vb[2]) / vb[3] : 0);
  svg.style.width = "100%";
  if (own) svg.style.maxWidth = `${own}px`;
  svg.setAttribute("class", "cue-svg");
  return svg;
}
// A fresh SVG element with only the allowed attributes of el (simple style declarations become attributes).
function cleanSvgEl(el, pre) {
  const out = document.createElementNS(SVG_NS, el.localName);
  for (const a of el.attributes) {
    if (a.namespaceURI && a.namespaceURI !== XLINK_NS) continue;
    const n = a.localName, v = a.value.trim();
    if (n === "id") { if (SVG_ID.test(v)) out.setAttribute("id", `${pre}${v}`); continue; }
    if (n === "href") { if (/^#[A-Za-z][\w.-]*$/.test(v)) out.setAttribute("href", `#${pre}${v.slice(1)}`); continue; }
    if (a.namespaceURI || !SVG_ATTRS.has(n)) continue;
    const ok = svgValue(v, pre);
    if (ok != null) out.setAttribute(n, ok);
  }
  for (const decl of (el.getAttribute("style") || "").split(";")) {      // style beats attributes, so it goes last
    const m = decl.match(/^\s*([a-z-]+)\s*:\s*([#\w\s.,%()-]+?)\s*$/i);
    if (m && SVG_PAINT.has(m[1].toLowerCase()) && !/url\(|image-set/i.test(m[2])) out.setAttribute(m[1].toLowerCase(), m[2]);
  }
  return out;
}

// Cues ([#id] in the answer's text) and the answer's drawing. While an answer is written over a new drawing, its
// named parts start hidden and appear when the sentence that names them is reached (answerView); the part being
// talked about is lit and the rest fade back. Everything shows once the answer ends or is cut short, so a missed
// cue never hides a part. A tap on a paragraph lights its parts (showCues), and so does ▶ Play as it reads (playView).
//   root.cue (on the answer's .ans) = { build: parts start hidden, shown: Set of ids, on: ids lit now, named?:
//   (answerView) only parts a cue named start hidden, and a part once shown stays } (none: all shown, none lit)
function cueParts(c) {
  const parts = new Map();     // id → its elements; mermaid edges (and their labels) come with both ends
  const add = (id, el) => {     // only a name a cue can carry ([#id]) is a part
    if (!/^[A-Za-z][\w-]{0,40}$/.test(id)) return;
    if (!parts.has(id)) parts.set(id, []);
    parts.get(id).push(el);
  };
  $$(".cue-svg", c).forEach((svg) => svg.querySelectorAll(":is(g, rect, circle, ellipse, line, polyline, polygon, path, text, use)[id]").forEach((el) => {
    if (!el.closest("defs, marker, symbol, clipPath, mask, pattern")) add(el.id.replace(/^tsvg\d+-/, ""), el);
  }));
  const edges = [];
  $$(".mermaid-box svg", c).filter((mm) => !mm.closest(".anim-box")).forEach((mm) => {     // (an animation's parts are its own)
    mm.querySelectorAll("g.node[id]").forEach((el) => { const m = el.id.match(/^flowchart-(.+)-\d+$/); if (m) add(m[1], el); });
    mm.querySelectorAll("g.cluster[id]").forEach((el) => add(el.id, el));
    const labels = $$(".edgeLabels > .edgeLabel", mm);
    $$(".edgePaths > path", mm).forEach((p, i) => {
      const from = [...p.classList].find((k) => k.startsWith("LS-"))?.slice(3), to = [...p.classList].find((k) => k.startsWith("LE-"))?.slice(3);
      if (from && to) edges.push({ from, to, els: [p, labels[i]].filter(Boolean) });
    });
  });
  return { parts, edges };
}

function applyCues(root) {
  if (!root) return;
  const { parts, edges } = cueParts(root), st = root.cue;
  const on = new Set(st ? st.on.filter((id) => parts.has(id)) : []);
  const shows = (id) => !st || !st.build || st.shown.has(id) || (st.named && !st.named.has(id));
  if (st && st.named) for (const id of parts.keys()) if (shows(id)) st.shown.add(id);
  // A part once under the beam keeps a spill of its colour (.cue-seen) while the description goes on.
  if (st && on.size) { st.seen = st.seen || new Set(); on.forEach((id) => st.seen.add(id)); }
  for (const [id, els] of parts) for (const el of els) {
    el.classList.add("cue-part");
    el.classList.toggle("cue-hide", !shows(id));
    el.classList.toggle("cue-on", on.has(id));
    el.classList.toggle("cue-seen", !!(st && st.seen && st.seen.has(id)));
  }
  for (const e of edges) for (const el of e.els) {
    el.classList.toggle("cue-hide", !(shows(e.from) && shows(e.to)));
    el.classList.toggle("cue-dim", on.size > 0 && !on.has(e.from) && !on.has(e.to));   // fades back with the nodes
  }
  // A part drawn inside another named part: showing it shows the group around it too.
  for (const [id, els] of parts) if (shows(id)) for (const el of els) {
    for (let up = el.parentElement; up && up !== root; up = up.parentElement) up.classList.remove("cue-hide");
  }
  root.classList.toggle("cueing", on.size > 0);
  // The drawing's window is unlit while it is described (.cueing, CSS); hairline brackets close round the lit parts.
  // They are measured again only when what is lit changes. (No class goes on the drawing's .diagram: keepDrawings
  // matches drawings by class.)
  const key = on.size ? [...on].sort().join(" ") : "";
  if (root.__bk !== key || (key && !root.querySelector("g.cue-brackets"))) { root.__bk = key; YR.bracketCues(root); }
}

// One answer's drawing is lit at a time (one still building keeps its state).
function litOnly(root) {
  const was = VOICE.lit;
  VOICE.lit = root;
  if (was && was !== root && was.cue && !was.cue.build) endCues(was);
}

// A paragraph was tapped: the parts its cues name appear (if hidden) and light up. Cues naming no part of this
// answer's drawing are ignored; returns how many did name one.
function showCues(ids, root) {
  const stepped = stepCues(root, ids, true);
  if (!root.cue || !root.cue.build) inlineDrawings(root);
  const parts = cueParts(root).parts;
  ids = ids.filter((id) => parts.has(id));
  if (!ids.length) return stepped ? 1 : 0;
  litOnly(root);
  const st = root.cue || (root.cue = { build: false, shown: new Set(), on: [] });
  ids.forEach((id) => st.shown.add(id));
  st.on = ids;
  applyCues(root);
  return ids.length;
}
function endCues(root) { if (root && root.cue) { root.cue = null; applyCues(root); } }

// The running visualization an answer's [#@k] points at: the answer's own last one, or else the nearest one above it
// in the thread (a follow-up about an animation already on screen).
function animFor(root) {
  if (!root) return null;
  const own = $$(".anim-box", root);
  if (own.length) return animOf(own[own.length - 1]);
  const above = $$(".anim-box", root.closest(".thread") || document).filter((b) => root.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING);
  return above.length ? animOf(above[above.length - 1]) : null;
}
// Step cues among ids ([#@k]): the animation goes to step k. As a sentence is said, only when the step named changes
// (so a student who moved it meanwhile isn't pulled back by the same sentence); on a tap (force), always, scrolled
// into view. Returns whether there was one.
function stepCues(root, ids, force = false) {
  const s = ids.filter((id) => id[0] === "@").pop();
  if (!s) return false;
  if (!force) {            // (a tap isn't remembered: a later reading's same cue must still move it)
    if (root.__step === s) return true;
    root.__step = s;
  }
  const a = animFor(root);
  if (a) { a.pause(); a.go(+s.slice(1)); if (force) a.box.scrollIntoView({ block: "nearest" }); }
  return true;
}

// ------------------------------------------------------------ dictation
// 🎙 next to Ask: speak a question, and what the hub heard is typed into the box to check and edit before sending.
// Nothing is sent until Ask. While you talk, the recording streams to the hub as 16 kHz PCM (pcm-worklet.js) in small
// POSTs, one at a time; the hub writes each piece down at a pause (dictation.py), so Stop only waits for the last few
// seconds. The whole recording is kept too: if streaming fails anywhere, Stop sends it to /api/voice/transcribe in one
// pass, as before. `before`/`after` are the text either side of the cursor when dictation began, so they stay
// untouched. `spoken` marks the question as dictated when it is sent.
//   ctx/node/stream: the mic's audio graph; id: the hub's session (null until `started` resolves); all: every block
//   recorded; queue: blocks not sent yet, sent in `seq` order; sending: the request in flight; failed: streaming gave
//   up (the fallback runs at Stop); text: the words written down so far.
const DICT = { ctx: null, node: null, stream: null, id: null, started: null, all: [], queue: [], seq: 0, sending: null,
  failed: false, text: "", gen: 0, timer: 0, state: "idle", before: "", after: "", last: "", spoken: false, spaceHeld: false };
const DICT_TITLE = { idle: "Dictate: speak your question, then edit it before sending (hold Space, or Ctrl+Space)", listening: "Stop and type out what you said (Ctrl+Space)",
  hearing: "Writing down what you said…" };
const DICT_SEND_MAX = 150;                          // blocks per request: 15 s of audio, well under the hub's 1 MB
const DICT_WAIT_MS = 8000;                          // a start or a chunk not answered by then: the tunnel stalled, fall back
const dictPreview = () => !!store.get("dictPreview", false);

function dictateButton(ta) {
  const b = h("button", { class: "icon-btn dictate", id: "dict-mic", type: "button", onclick: dictTap });
  dictShow(b, ta);                                  // the new box isn't in the page yet (re-render mid-dictation)
  return b;
}
function dictShow(b = $("#dict-mic"), ta = $("#ask-input")) {
  if (!b) return;
  const st = DICT.state;
  // Idle: the mic. Listening: a red tally lamp on a dark key. Writing: "…". (The key's own text stays 🎙 / ■ / …)
  const glyph = st === "listening" ? "■" : st === "hearing" ? "…" : "🎙";
  b.replaceChildren(st === "idle" ? ico("mic") : st === "listening" ? h("span", { class: "tally", "aria-hidden": "true" }) : null,
    h("span", { class: st === "hearing" ? "glyph" : "glyph vh" }, glyph));
  b.title = DICT_TITLE[st];
  b.setAttribute("aria-label", "Dictate");
  b.setAttribute("aria-pressed", String(st === "listening"));
  b.classList.toggle("on", st === "listening");
  b.disabled = st === "hearing";
  if (ta) ta.readOnly = st !== "idle";              // what you said goes in at the cursor: typing meanwhile would be lost
  if (ta) ta.placeholder = st === "listening" ? DICT.spaceHeld ? "Listening… let go of Space to stop" : "Listening… tap ■ or Ctrl+Space to stop" : st === "hearing" ? "Writing down what you said…" : composeHint();
  if (ta && st !== "idle") dictLive(ta);            // a box drawn mid-dictation keeps the preview
}
function dictSet(state) { DICT.state = state; dictShow(); }

async function dictTap() {
  if (DICT.state === "listening") return dictFinish();
  if (DICT.state !== "idle") return;
  stopSpeaking();                                   // so the mic doesn't hear the tutor
  const tok = ++DICT.gen, d = APP.deck;
  DICT.last = $("#ask-input")?.value || "";         // a redraw before the mic starts keeps what's in the box
  Object.assign(DICT, { id: null, started: null, all: [], queue: [], seq: 0, sending: null, failed: false, text: "", before: "", after: "" });
  dictSet("listening");
  // The hub opens the session (and loads the speech models, the first time ~10 s) while the mic starts.
  const started = DICT.started = !d ? Promise.resolve(null) : api("/api/voice/dictate/start",
    { course: d.course, tag: d.tag, n: Math.min(APP.n, d.slides), scope: APP.scope }, DICT_WAIT_MS).then((r) => {
    if (tok !== DICT.gen) { dictCancelId(r.id); return null; }     // cancelled meanwhile
    DICT.id = r.id;
    dictPump();
    return r.id;
  }, () => null);
  started.then((id) => { if (!id && tok === DICT.gen) DICT.failed = true; });
  let ctx, loaded;
  try {
    ctx = DICT.ctx = new AudioContext();            // made in the tap itself, so Safari lets it run
    ctx.resume().catch(() => {});
    loaded = ctx.audioWorklet.addModule("/pcm-worklet.js");
    loaded.catch(() => {});                         // (awaited below)
  } catch {
    cancelDictation();
    return toast("This browser couldn't start recording. Try Chrome or Edge.");
  }
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
  } catch {
    if (tok === DICT.gen) { cancelDictation(); toast("The microphone is blocked: allow it from the site settings."); }
    return;
  }
  if (tok !== DICT.gen) { stream.getTracks().forEach((t) => t.stop()); return; }   // cancelled meanwhile
  DICT.stream = stream;
  try {
    await loaded;
    if (tok !== DICT.gen) return;                   // cancelDictation closed the mic and the context
    const node = new AudioWorkletNode(ctx, "pcm16k");
    node.port.onmessage = (e) => dictBlock(tok, e.data);
    ctx.createMediaStreamSource(stream).connect(node);
    node.connect(ctx.destination);                  // it writes silence; some browsers don't run a node that goes nowhere
    ctx.resume().catch(() => {});                   // again: iOS Safari can suspend it when capture starts
    // Where the words go: at the cursor, replacing a selection (it keeps its place after tapping 🎙 takes the focus).
    const ta = $("#ask-input"), at = ta ? ta.selectionStart ?? ta.value.length : 0;
    Object.assign(DICT, { node,
      last: ta ? ta.value : "", before: ta ? ta.value.slice(0, at) : "", after: ta ? ta.value.slice(ta.selectionEnd ?? at) : "" });
    const track = stream.getAudioTracks()[0];
    if (track) track.onended = () => { if (DICT.node === node) dictFinish(); };   // mic unplugged or blocked: as Stop
    DICT.timer = setTimeout(() => { if (DICT.node === node) dictFinish(); }, MAX_RECORDING_MS);
  } catch {
    if (tok !== DICT.gen) return;
    cancelDictation();
    toast("This browser couldn't start recording. Try Chrome or Edge.");
  }
}

// A block of 16 kHz samples from the worklet: kept for the fallback, and queued for the hub.
function dictBlock(tok, data) {
  if (tok !== DICT.gen || !(data instanceof Float32Array)) return;
  DICT.all.push(data);
  DICT.queue.push(data);
  dictPump();
}

// One request at a time; what piled up meanwhile (a phone over the tunnel) goes in the next one. A failure stops the
// streaming but not the recording: Stop falls back to the whole clip. Returns the request in flight, if any.
function dictPump() {
  if (DICT.sending || !DICT.id || DICT.failed || !DICT.queue.length) return DICT.sending;
  const tok = DICT.gen;
  DICT.sending = dictSend(tok, DICT.queue.splice(0, DICT_SEND_MAX)).then(() => {
    if (tok !== DICT.gen) return;
    DICT.sending = null;
    dictPump();
  });
  return DICT.sending;
}
async function dictSend(tok, blocks) {
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), DICT_WAIT_MS);
  try {
    const r = await fetch(`/api/voice/dictate/chunk?id=${encodeURIComponent(DICT.id)}&seq=${DICT.seq}`,
      { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: pcm16(blocks), signal: ctl.signal });
    const data = await r.json();
    if (!r.ok || data.error) throw new Error(data.error);
    if (tok !== DICT.gen) return;
    DICT.seq++;
    if (data.text !== DICT.text) { DICT.text = data.text || ""; dictLive(); }   // shown only with the preview on
  } catch {
    if (tok === DICT.gen) DICT.failed = true;
  } finally {
    clearTimeout(timer);
  }
}

// Live preview (☰ "Show words while dictating", off by default): the words so far, between `before` and `after`. The
// box stays read-only and the focus stays where it is; DICT.last isn't touched, so a cancel puts the box back.
function dictLive(ta = $("#ask-input")) {
  if (!ta || !DICT.text || !dictPreview() || DICT.state !== "listening") return;
  const { before, after } = DICT;
  dictBox(ta, before + (before && !/\s$/.test(before) ? " " : "") + DICT.text + (after && !/^\s/.test(after) ? " " : "") + after);
}
// Set the box's text and its height, without the input event (that would send a draft to the other devices).
function dictBox(ta, value) {
  if (ta.value === value) return;
  ta.value = value;
  ta.style.height = "auto";
  ta.style.height = ta.value ? `${Math.min(160, ta.scrollHeight + 2)}px` : "";
}

async function dictFinish() {
  const { node, ctx, stream, gen: tok } = DICT;
  if (!node) return cancelDictation();              // tapped again before the mic had started: don't start it
  clearTimeout(DICT.timer);
  DICT.node = null;
  dictSet("hearing");
  const d = APP.deck;
  let text = "", msg = "Didn't catch that. Tap 🎙 and try again.";
  try {
    // The last samples still in the worklet (never stuck on "…"), then the mic goes.
    await new Promise((res) => {
      node.port.onmessage = (e) => { if (e.data === "done") res(); else dictBlock(tok, e.data); };
      node.port.postMessage("flush");
      setTimeout(res, 500);
    });
    dictStop(node, ctx, stream);
    if (tok !== DICT.gen) return;
    await DICT.started;                             // Stop before the session id came back: wait for it (or the fallback)
    if (tok !== DICT.gen) return;
    text = (await dictText(tok, d)).trim();
  } catch (e) { if (e && e.message && !(e instanceof DOMException)) msg = e.message; } finally {
    dictStop(node, ctx, stream);
  }
  if (tok !== DICT.gen) return;
  Object.assign(DICT, { id: null, text: "" });      // done: nothing for a cancel to send, nothing for the next preview
  dictSet("idle");
  const ta = $("#ask-input");
  if (!text) { if (ta) dictBox(ta, DICT.last); return toast(msg); }   // (a preview shown meanwhile goes)
  if (ta && APP.deck === d) dictInsert(text);       // into the box to check; nothing is sent
  else if (ta) dictBox(ta, DICT.last);
}

// What you said: the hub's session, once the last blocks are sent; if streaming failed, the whole clip in one pass.
async function dictText(tok, d) {
  if (DICT.id && !DICT.failed) {
    dictPump();
    while (tok === DICT.gen && DICT.sending) await DICT.sending;
    if (tok !== DICT.gen) return "";
    if (!DICT.failed) {
      // The hub may still be writing down what queued before Stop: normally one call (~3 s), at worst the whole
      // recording in one pass (~0.22x its length). 15 s + 0.1 s per second recorded covers that (27 s at 120 s);
      // past it the tunnel has stalled and the whole clip goes by the old route.
      const ms = 15000 + 100 * DICT.all.reduce((n, b) => n + b.length, 0) / 16000;
      try {
        const text = (await api("/api/voice/dictate/finish", { id: DICT.id }, ms)).text || "";
        DICT.id = null;                             // the hub dropped the session
        return text;
      } catch { /* the fallback below */ }
      if (tok !== DICT.gen) return "";
    }
  }
  dictCancelId(DICT.id);                            // a session that's no use any more (it would expire anyway)
  DICT.id = null;
  const all = new Float32Array(DICT.all.reduce((n, b) => n + b.length, 0));
  DICT.all.reduce((o, b) => { all.set(b, o); return o + b.length; }, 0);
  return dictTranscribe(d, new Blob([pcmWav(all, 16000)], { type: "audio/wav" }));
}

const dictTranscribe = async (d, wav) => (await api("/api/voice/transcribe",
  { course: d.course, tag: d.tag, n: Math.min(APP.n, d.slides), scope: APP.scope, audio: await blobBase64(wav) })).text;

const dictCancelId = (id) => { if (id) api("/api/voice/dictate/cancel", { id }).catch(() => {}); };   // not waited for

function dictStop(node, ctx, stream) {
  if (node) { node.port.onmessage = null; try { node.disconnect(); } catch { /* not connected */ } }
  stream?.getTracks().forEach((t) => t.stop());
  if (ctx && ctx.state !== "closed") ctx.close().catch(() => {});
}

// Blocks of float samples -> one buffer of 16-bit samples (little-endian, as every browser's platform is).
function pcm16(blocks) {
  const out = new Int16Array(blocks.reduce((n, b) => n + b.length, 0));
  let o = 0;
  for (const b of blocks) for (let i = 0; i < b.length; i++) out[o++] = Math.max(-1, Math.min(1, b[i])) * 32767;
  return out;
}

// Put `text` in the box between `before` and `after`, with the cursor after it and the focus in the box.
function dictInsert(text) {
  const ta = $("#ask-input");
  if (!ta) return;
  const { before, after } = DICT;
  const ins = (before && !/\s$/.test(before) ? " " : "") + text + (after && !/^\s/.test(after) ? " " : "");
  DICT.spoken = true;
  ta.value = DICT.last = before + ins + after;
  ta.focus();
  ta.setSelectionRange(before.length + ins.length, before.length + ins.length);
  ta.dispatchEvent(new Event("input"));            // resize the box and light up Ask
}

// Leaving the deck, closing the panel, starting practice: stop listening and drop what was recorded.
function cancelDictation() {
  DICT.gen++;
  DICT.spaceHeld = false;
  clearTimeout(DICT.timer);
  dictStop(DICT.node, DICT.ctx, DICT.stream);
  dictCancelId(DICT.id);                            // nothing more is written down (a start still on its way cancels itself)
  const ta = $("#ask-input"), was = DICT.state;
  Object.assign(DICT, { ctx: null, node: null, stream: null, id: null, started: null, all: [], queue: [], sending: null, text: "" });
  if (was !== "idle") { if (ta) dictBox(ta, DICT.last); dictSet("idle"); }   // a preview shown meanwhile goes
}

// Float samples -> a mono 16-bit WAV (the fallback's whole recording, and SILENT_WAV).
function pcmWav(pcm, rate) {
  const v = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const str = (o, s) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  str(0, "RIFF"); v.setUint32(4, 36 + pcm.length * 2, true); str(8, "WAVE"); str(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, pcm.length * 2, true);
  pcm.forEach((x, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true));
  return v.buffer;
}
const blobBase64 = (b) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });

// Read text aloud: speakAll(text) at once, readAloud() for an answer still streaming in (feed, end). With its view
// (answerView, playView), the speech paces it and makes it glow (speaker); it shows whole, unlit, when the speech ends
// however it ends.
function speakAll(text, btn = null, view = null) {
  const sp = readAloud(btn, view);
  sp.feed(text);
  sp.end();
}
function readAloud(btn = null, view = null) {
  stopSpeaking();
  unlockAudio();
  const ctrl = VOICE.ctrl = new AbortController();
  VOICE.view = view;
  VOICE.done = view && (() => view.showAll());
  voiceSet("waiting");                              // "Speaking…" once the first piece plays
  if (btn) { VOICE.playBtn = btn; btn.textContent = "■ Stop"; }
  return speaker(VOICE.gen, ctrl.signal, view, !!btn);
}

// The blocks of an answer's raw text, for the voice: from i (where a line's text starts) to `end` (where its last
// line ends). A fence (to its closing fence), $$…$$, a table (lines starting with |), with work: two or more lines
// of working; otherwise a paragraph or list run, to a blank line or a spoken line. done: nothing streamed later can
// change it (open: more may stream in; otherwise the text is whole).
const SAY_LINE = new RegExp(SAY.source);
const lineEnd = (t, j) => { const k = t.indexOf("\n", j); return k < 0 ? t.length : k; };
// A line of working (8 + 8 = 16, = 24): a digit and hardly anything but digits and operators, once a list marker
// and a leading label (Week 3:) are set aside. A run of them is working only if a line has a real operator
// (workOp): =, <, >, or one between spaces; a - or / between digits is a date or a mark (2030-01-15, 4/5).
const workLine = (l) => l.replace(/^\s*(?:[-*+]|\d{1,9}[.)])\s+/, "").replace(/^[A-Za-z][\w ()'-]{0,30}:\s+/, "");
const isWork = (l) => {
  const x = workLine(l).replace(/\s/g, "");
  return /\d/.test(x) && !/^[|$]/.test(x) && x.replace(/[\d=+*/×÷^<>≤≥−().,·-]/g, "").length * 10 <= x.length * 3;
};
const workOp = (l) => /[=<>≤≥]|\s[+*/×÷−·-]\s|^[+*/×÷−-]\s/.test(workLine(l).trim());
function mdBlock(t, i, work = false, open = false) {
  const le = lineEnd(t, i), first = t.slice(i, le);
  const run = (ok) => {        // the lines after the first while ok(line, whole) (null: can't tell until it's whole)
    let end = le, n = 1;
    for (let j = le; j < t.length; n++) {
      const k = lineEnd(t, j + 1), r = ok(t.slice(j + 1, k), k < t.length || !open);
      if (!r) return { end, n, done: r === false };
      end = j = k;
    }
    return { end, n, done: !open };
  };
  const f = first.match(/^(`{3,}|~{3,})/);
  if (f) {
    const close = new RegExp(`\\n {0,3}${f[1][0]}{${f[1].length},}[ \\t]*(?=\\n|$)`, "g");
    close.lastIndex = le;
    const c = close.exec(t);
    return { kind: "fence", end: c ? c.index + c[0].length : t.length, done: !!c || !open };
  }
  if (first.startsWith("$$")) {
    const c = t.indexOf("$$", i + 2), end = c < 0 ? t.length : lineEnd(t, c + 2);
    return { kind: "math", end, done: end < t.length || !open };
  }
  if (first.startsWith("|")) return { kind: "table", ...run((l, whole) => (/^\s*\|/.test(l) ? true : whole || /\S/.test(l) ? false : null)) };
  if (work && isWork(first)) {
    if (le === t.length && open) return { kind: "work", end: le, done: false };
    const r = run((l, whole) => (whole ? isWork(l) : null));
    if (!r.done || (r.n >= 2 && t.slice(i, r.end).split("\n").some(workOp))) return { kind: "work", ...r };
  }
  const opens = /^ {0,3}(```|~~~|\$\$|\|)/;       // (a paragraph running straight into one of these stops before it)
  return { kind: "text", ...run((l, whole) => (!/\S/.test(l) ? (whole ? false : null) : !whole && /^\s*[`~$|]/.test(l) ? null
    : !(whole && SAY_LINE.test(l)) && !opens.test(l))) };
}
// What a spoken line ending at `at` covers, up to the returned offset: the block on the next non-blank line; nothing
// (at) when that's another spoken line or there's none. open: still streaming in, -1 until the block is whole.
function sayCover(raw, at, open = false) {
  const i = at + raw.slice(at).search(/\S|$/);
  if (i >= raw.length) return open ? -1 : at;
  const le = lineEnd(raw, i);
  if (SAY_LINE.test(raw.slice(i, le))) return le < raw.length || !open ? at : -1;
  const b = mdBlock(raw, i, false, open);
  return b.done ? b.end : -1;
}
// A half-written spoken line at the end of the text (it's a spoken line once its ] comes).
const HALF_SAY = /^\[(?:s(?:a(?:y(?::[^\]\n]*)?)?)?)?$/;

// Speaks streamed Markdown a few sentences at a time, in order: each piece is synthesised while the previous
// one plays. A ``` drawing block isn't read out. A spoken line is said in place of the block it covers, which goes
// up whole and glows as it is said; a table, formula, code or working without one is a line of its own
// (visualFallback), glowing whole. With a view, each piece reveals it up to the piece's end (an offset
// in the raw text both were fed) and makes the piece's sentences glow as it starts playing; a drawing goes up when
// the speech reaches it, a Mermaid diagram getting up to 2 s to be drawn before the next piece. stopSpeaking() (a new
// question, Stop, closing the panel) makes every queued piece drop out. The voice failing stops it, with a toast.
const ABBREV = /(?:^|[\s(])(?:e\.g|i\.e|vs|etc|dr|fig)\.$/i;
function speaker(gen, signal, view = null, asked = false) {     // asked: by ▶ Play
  let acc = "", taken = 0, first = true, ended = false, pending = 0;
  let synth = Promise.resolve(), play = Promise.resolve();
  const live = () => gen === VOICE.gen;
  const reveal = (i) => view.revealTo(i);
  const queue = (step) => {
    pending++;
    play = play.then(step).catch((e) => console.error(e)).then(() => { if (--pending === 0 && ended && live()) stopSpeaking(); });
  };
  const failed = () => {
    if (!live() || signal.aborted) return;
    VOICE.tts = "off";
    stopSpeaking();
    if (asked || !view) toast("Voice isn't available right now.");      // ▶ Play always says so
    else { if (!VOICE.warned) toast(VOICE_OFF); VOICE.warned = true; }
  };
  // (draws: [start, end) is a drawing, given up to 2 s to be drawn before its line plays)
  // (before: run just as its audio starts: a running visualization goes to the step being said)
  const sayOne = (text, start, end, whole = false, draws = false, before = null) => {      // the raw text [start, end), said as `text`
    const audio = synth = synth.then(() => (live() && text ? fetchSpeech(text, signal) : null)).catch(() => { failed(); return null; });
    queue(async () => {
      const url = await audio;
      if (!live()) { if (url) URL.revokeObjectURL(url); return; }
      if (view && draws) await Promise.race([reveal(end), new Promise((res) => setTimeout(res, 2000))]);
      else if (view) reveal(end);
      if (!url || !live()) return;
      if (view) view.glow(start, end, whole);
      if (before) before();
      if (VOICE.state === "waiting") voiceSet("speaking");
      if (!(await playUrl(url)) && live()) { stopSpeaking(); voiceSet("blocked"); }   // the browser refused (no tap)
    });
  };
  const drawAt = (end) => queue(() => live() && Promise.race([reveal(end), new Promise((res) => setTimeout(res, 2000))]));
  // A running visualization (an ```anim block, raw text [start, end)): each step's caption is a piece of its own, the
  // animation put at that step as the piece starts; a step without a caption holds a moment, silent. Its player is the
  // answer's n-th (n: the anim blocks before it), found when needed (it goes up as the reading reaches it).
  const animGo = (start, k) => () => {
    const n = (acc.slice(0, start).match(ANIM_FENCES) || []).length, a = view && animOf($$(".anim-box", view.root)[n]);
    if (a) { a.pause(); a.go(k); }
  };
  const sayAnim = (start, end) => {
    const body = acc.slice(start, end).replace(/^[^\n]*\n/, "").replace(/\n[ \t]*(```|~~~)[ \t]*$/, "");
    animSteps(parseAnim(body)).forEach((s, i) => {
      const text = speakable(s.caption), go = animGo(start, i + 1);
      if (text) sayOne(text, start, end, true, false, go);
      else queue(async () => { if (!live()) return; if (view) await reveal(end); go(); await new Promise((res) => setTimeout(res, 900)); });
    });
  };
  const say = (chunk, at) => {      // a piece per cued sentence (so a cue lands as it is said); none over 1000 characters
    for (const { text: part } of cueSplit(chunk)) {
      const end = at + part.length, full = speakable(part);
      let text = full;
      let from = at;
      while (text.length > 1000) {
        const sp = text.lastIndexOf(" ", 1000);
        const k = sp > 200 ? sp : 1000, to = end - Math.round((part.length * (text.length - k)) / full.length);
        sayOne(text.slice(0, k), from, to);
        from = to;
        text = text.slice(k).trim();
      }
      sayOne(text, from, end);
      at = end;
    }
  };
  const take = (final) => {
    for (;;) {
      const rest = acc.slice(taken);
      if (!rest.trim()) return;
      const ws = rest.search(/\S/);
      if (ws > 0) { taken += ws; continue; }      // (a blank isn't a piece: it shows with the next one)
      const line = rest.slice(0, lineEnd(rest, 0)), whole = line.length < rest.length || final;
      if (!acc.slice(acc.lastIndexOf("\n", taken - 1) + 1, taken).trim()) {      // at a line's start
        if (!whole && HALF_SAY.test(line)) return;
        const said = SAY_LINE.exec(line);
        if (said) {           // a spoken line: said in place of its block, once the block is whole (or the stream ended)
          if (!whole) return;
          const at = Math.min(acc.length, taken + line.length + 1), end = sayCover(acc, at, !final);
          if (end < 0) return;
          const start = end > at ? at + acc.slice(at).search(/\S/) : at;
          const draws = DRAWING.test(acc.slice(start, end));
          // (a drawing the answer opens with waits, as before, for the text after it to begin: the cues streamed by
          // then decide which of its parts wait for their sentence)
          if (draws && first && !final && !/\S[\s\S]*?(?:[.!?](?=["')\]]*\s)|\n)/.test(acc.slice(end))) return;
          const anim = ANIM_FENCE.test(acc.slice(start, end));      // (a running visualization: its line introduces it)
          sayOne(speakable(said[1]), start, end, true, draws, anim ? animGo(start, 1) : null);
          if (anim) sayAnim(start, end);
          taken = end;
          first = false;
          continue;
        }
        if (final && HALF_SAY.test(line)) { taken += line.length; continue; }     // (never shown either)
        const b = mdBlock(acc, taken, true, !final);
        if (b.kind !== "text" && !DRAWING.test(line)) {     // a table, formula, code or working: one line for it
          if (!b.done) return;
          sayOne(FALLBACK[b.kind === "fence" ? "code" : b.kind], taken, b.end, true);
          taken = b.end;
          first = false;
          continue;
        }
      }
      const fence = rest.search(/```|~~~/);
      if (fence === 0) {          // a drawing: wait until it is complete, then show it
        const mark = rest.slice(0, 3), close = rest.indexOf(mark, 3);
        if (close < 0) {
          if (/^...\s*mermaid\b/.test(rest)) loadMermaid().catch(() => {});   // the library loads while the diagram streams in
          if (final) taken = acc.length;
          return;
        }
        const from = taken;
        taken += close + 3;
        if (view && !first) drawAt(taken);     // (one the answer opens with goes up with the first piece said)
        if (ANIM_FENCE.test(rest)) { sayAnim(from, taken); first = false; }
        continue;
      }
      // (a piece ends where a drawing, a spoken line or a block said as one line starts)
      let stop = fence > 0 ? fence : rest.length;
      for (const m of rest.matchAll(/\n[ \t]*(?=\S)/g)) {
        const j = m.index + m[0].length, l = rest.slice(j, lineEnd(rest, j));
        if (j >= stop) break;
        if (SAY_LINE.test(l) || (j + l.length === rest.length && HALF_SAY.test(l)) || /^(\$\$|\|)/.test(l)
          || (isWork(l) && mdBlock(acc, taken + j, true, !final).kind === "work")) { stop = j; break; }
      }
      const scan = rest.slice(0, stop);
      // Cut after a sentence or a line; the first piece as early as possible, then pieces of 140+ characters.
      const re = /[.!?](?=["')\]]*\s)|\n/g;
      let cut = -1, soft = -1, m;
      while ((m = re.exec(scan))) {
        const end = m.index + m[0].length;
        if (m[0] === "." && ABBREV.test(scan.slice(0, end))) continue;
        if (first || end >= 140) { cut = end; break; }
        soft = end;
      }
      if (cut < 0 && scan.length > 350) {       // a long run with no sentence end: break at a pause, or a space
        const head = scan.slice(0, 350);
        const p = Math.max(head.lastIndexOf(","), head.lastIndexOf(";"), head.lastIndexOf(":"));
        cut = soft > 0 ? soft : p > 0 ? p + 1 : head.lastIndexOf(" ") > 0 ? head.lastIndexOf(" ") + 1 : 350;
      }
      if (cut < 0) {
        if (stop < rest.length) cut = stop;      // speak what comes before the drawing or block
        else if (final) cut = rest.length;
        else return;
      }
      say(rest.slice(0, cut), taken);
      taken += cut;
      first = false;
    }
  };
  return { feed: (t) => { acc += t; take(false); }, end: () => { take(true); ended = true; if (!pending && live()) stopSpeaking(); } };
}

// A piece of speech → parts, a new one at each sentence carrying a cue, with the cues it carries (its words keep them;
// speakable() drops them).
function cueSplit(text) {
  const out = [];
  for (const sent of sentences(text)) {
    const cues = [...sent.matchAll(CUE)].map((m) => m[1]);
    if (!out.length || (cues.length && out[out.length - 1].text.trim())) out.push({ text: sent, cues });
    else { const last = out[out.length - 1]; last.text += sent; last.cues.push(...cues); }
  }
  return out;
}

// Sentences with the space after each (no lookbehind: older iPhone Safari can't even parse one); the last may be
// unfinished.
function sentences(text) {
  const out = [], re = /[.!?]["')\]]*\s+|\n+/g;
  let last = 0;
  for (let m; (m = re.exec(text));) { out.push(text.slice(last, re.lastIndex)); last = re.lastIndex; }
  if (last < text.length || !out.length) out.push(text.slice(last));
  return out;
}

// Markdown → words to say. The voice prompt asks for plain sentences; this catches whatever slips through.
const TEX_WORDS = { cdot: "times", times: "times", le: "at most", leq: "at most", ge: "at least", geq: "at least",
  neq: "not equal to", approx: "about", to: "to", rightarrow: "to", infty: "infinity", sqrt: "root of", pm: "plus or minus" };
const TEX_DROP = /^(left|right|text|textbf|mathrm|mathbf|mathit|mathcal|operatorname|displaystyle|quad|qquad|big|Big|bigg|Bigg)$/;
// A table, formula, code block or working with no spoken line: one line said for it, never its cells, TeX, code or
// sums; long inline maths (over 12 characters) is "the formula on screen" in its sentence. A drawing says nothing:
// its cues narrate it.
const FALLBACK = { table: "Have a look at the table.", math: "The formula's on screen.", code: "The code's on screen.", work: "The working's on screen." };
function visualFallback(md) {
  const line = (k) => `\n${FALLBACK[k]}\n`;
  const lines = String(md)
    .replace(/(```|~~~)[ \t]*(\w*)[\s\S]*?(?:\1|$)/g, (_, f, lang) => (/^(mermaid|svg|plot|anim)$/.test(lang) ? " " : line("code")))
    .replace(/(?:^[ \t]*\|[^\n]*(?:\n|(?![\s\S])))+/gm, line("table"))      // (before $$: a cell may hold one)
    .replace(/\$\$[\s\S]+?\$\$/g, line("math"))
    .split("\n"), out = [];
  for (let i = 0; i < lines.length; i++) {      // two or more lines of working in a row
    let j = i;
    while (j < lines.length && isWork(lines[j])) j++;
    if (j - i >= 2 && lines.slice(i, j).some(workOp)) { out.push(FALLBACK.work); i = j - 1; } else out.push(lines[i]);
  }
  return out.join("\n").replace(/(^|[^\\$])\$([^\s$](?:[^$\n]*?[^\s$])?)\$(?!\d)/g, (m, pre, t) => (t.length > 12 ? `${pre}the formula on screen` : m));
}
function speakable(md) {
  return visualFallback(unsay(md))
    .replace(/<!--[\s\S]*?(?:-->|$)/g, " ")                        // hidden lines for the hub (drill, practice plan)
    .replace(/<details>[\s\S]*?(?:<\/details>|$)/g, " ")            // a hidden answer stays hidden when read aloud
    .replace(CUE, " ")
    .replace(/<\/?[a-zA-Z][^>]*>/g, " ")
    .replace(/\|\|[\s\S]*?\|\|/g, " ")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/\[[A-Za-z&0-9-]+ s\d+(?:\s*[–-]\s*s?\d+)?\]/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\$+([^$]*)\$+/g, "$1")
    .replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, " $1 over $2 ")
    .replace(/\^\{?2\}?(?![\d}])/g, " squared ")
    .replace(/\^/g, " to the ")
    .replace(/\\([a-zA-Z]+)/g, (_, c) => (TEX_DROP.test(c) ? " " : ` ${TEX_WORDS[c] || c} `))
    .replace(/\\[,;:! ]/g, " ")
    .replace(/[{}]/g, " ")
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/[*_`#|\\]/g, "")
    .replace(/\s+/g, " ").replace(/ ([,.;:!?])/g, "$1").trim();     // "half [#L], four" → "half, four"
}

async function fetchSpeech(text, signal) {
  const r = await fetch("/api/voice/speak", { method: "POST", headers: { "Content-Type": "application/json" }, signal,
    body: JSON.stringify({ text, voice: store.get("voice", ""), speed: store.get("voiceSpeed", 1) }) });
  if (!r.ok) throw new Error("no voice");
  return URL.createObjectURL(await r.blob());
}

// One <audio> for every answer, unlocked by playing a moment of silence inside a tap: iOS Safari (and autoplay
// rules elsewhere) only let an element play later if it first played during a user gesture.
const SILENT_WAV = URL.createObjectURL(new Blob([pcmWav(new Float32Array(800), 8000)], { type: "audio/wav" }));
function unlockAudio() {
  if (!VOICE.el) VOICE.el = new Audio();
  const a = VOICE.el;
  if (!a.paused) return;
  a.src = SILENT_WAV;
  a.play().catch(() => { /* a later play() reports it */ });
}

// Resolves true when the piece played to the end (or was stopped), false when the browser refused to play it.
function playUrl(url) {
  if (!VOICE.el) VOICE.el = new Audio();
  const a = VOICE.el;
  return new Promise((res) => {
    let over = false;
    const done = (ok) => {
      if (over) return;
      over = true;
      a.onended = a.onerror = a.onpause = null;
      if (!ok) { a.removeAttribute("src"); a.load(); }       // (it would go on loading the revoked url)
      URL.revokeObjectURL(url);
      res(ok);
    };
    a.src = url;
    a.onended = () => done(true); a.onerror = () => done(true); a.onpause = () => done(true);
    a.play().catch((e) => done(!(e && e.name === "NotAllowedError")));
  });
}

// The speech has ended, or Stop / a new question / leaving cut it short: queued pieces drop out, and the answer it
// was reading shows whole, with nothing glowing.
// The student takes hold of a running visualization being read: the reading stops and leaves it to them.
window.onAnimTouch = (box) => {
  if (!VOICE.view || !VOICE.view.root || !VOICE.view.root.contains(box)) return;
  box.__keep = true;
  stopSpeaking();
};
function stopSpeaking() {
  VOICE.ctrl?.abort();
  VOICE.ctrl = null;
  VOICE.gen++;
  if (VOICE.el && !VOICE.el.paused) VOICE.el.pause();
  const done = VOICE.done, root = VOICE.view && VOICE.view.root;
  // (found first: done() may hand the answer's drawings over to the finished answer)
  const anims = root ? $$(".anim-box", root) : [];
  VOICE.done = null;
  VOICE.view = null;
  done?.();
  // Its running visualizations show their last step (one the student just took hold of stays where they put it).
  if (root) root.__step = null;
  for (const b of anims) { if (b.__keep) delete b.__keep; else animOf(b)?.end(); }
  $$(".spoken").forEach((el) => el.classList.remove("spoken"));
  voiceSet("idle");
}

// Hold Space to dictate into the Ask box, from anywhere a deck is open (into the ask bar while the tutor is closed), like
// Ctrl+Space; let go and what you said is written down. Outside a text field the mic starts once Space has been held
// SPACE_HOLD_MS, and a quick tap still does what Space did (press the focused button, scroll the chat). In the Ask box
// the first press types its space as usual; when the key starts repeating (it's being held) that space is taken back
// and the mic starts. Other text fields keep Space for typing. A press while listening (🎙 tapped) stops it.
const SPACE_HOLD_MS = 300;
const SPACE = { timer: 0, target: null, typed: null };
function spaceDictate() {
  if (DICT.state !== "idle") return;
  DICT.spaceHeld = true;
  if (!$("#dict-mic")) { APP.tutor = "open"; renderTutor(); }   // the ask bar (tutor closed) has its own mic
  dictTap();
}
// A tap that wasn't a hold: what Space would have done there.
function spaceTap(el, up) {
  const hit = el.closest?.("button, a[href], summary, [role=button], [role=radio], [role=tab], .spoiler");
  if (hit) return hit.click();
  let s = el instanceof Element ? el : null;
  while (s && !(s.scrollHeight > s.clientHeight && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement;
  s = s || ($(".viewer.reading") && $("#thread")) || document.scrollingElement;
  s.scrollBy({ top: (up ? -0.85 : 0.85) * s.clientHeight, behavior: "smooth" });
}
document.addEventListener("keydown", (e) => {
  if (e.key !== " " || e.ctrlKey || e.metaKey || e.altKey || !APP.deck || !micOk()) return;
  const ask = e.target.id === "ask-input";
  if (!ask && e.target.closest("input, textarea, select, [contenteditable]")) return;
  if (!$("#dict-mic") && APP.tutor === "focus") return;
  if (DICT.state === "listening" && !DICT.spaceHeld) { e.preventDefault(); if (!e.repeat) dictFinish(); return; }
  if (DICT.spaceHeld || SPACE.timer || DICT.state !== "idle") { e.preventDefault(); return; }   // still held, or writing down
  if (ask) {
    const ta = e.target;
    if (!e.repeat) { SPACE.typed = { value: ta.value, start: ta.selectionStart, end: ta.selectionEnd }; return; }   // types its space
    e.preventDefault();
    const t = SPACE.typed;
    SPACE.typed = null;
    if (!t) return;
    ta.value = t.value;                             // take back the space the first press typed
    ta.setSelectionRange(t.start, t.end);
    ta.dispatchEvent(new Event("input"));
    return spaceDictate();
  }
  e.preventDefault();
  if (e.repeat) return;
  SPACE.target = e.target;
  SPACE.timer = setTimeout(() => { SPACE.timer = 0; spaceDictate(); }, SPACE_HOLD_MS);
});
document.addEventListener("keyup", (e) => {
  if (e.key !== " ") return;
  SPACE.typed = null;
  if (SPACE.timer) {
    clearTimeout(SPACE.timer);
    SPACE.timer = 0;
    e.preventDefault();                             // (a button would also click itself on this keyup)
    return spaceTap(SPACE.target, e.shiftKey);
  }
  if (!DICT.spaceHeld) return;
  e.preventDefault();
  DICT.spaceHeld = false;
  if (DICT.state === "listening") dictFinish();      // let go before the mic started: dictFinish cancels the start
});

// Ctrl+Space dictates from anywhere, the Ask box included (into the ask bar while the tutor is closed): press to start and
// again to stop, or hold it and let go.
let ctrlSpaceAt = 0;
document.addEventListener("keydown", (e) => {
  if (e.key !== " " || !e.ctrlKey || e.metaKey || e.altKey || !APP.deck || !micOk()) return;
  e.preventDefault();
  if (e.repeat) return;
  if (DICT.state === "listening") return dictFinish();
  if (DICT.state !== "idle") return;
  if (!$("#dict-mic")) { APP.tutor = "open"; renderTutor(); }   // the ask bar (tutor closed) has its own mic
  ctrlSpaceAt = Date.now();
  dictTap();
});
document.addEventListener("keyup", (e) => {
  if (e.key !== " " || !ctrlSpaceAt) return;
  const held = Date.now() - ctrlSpaceAt > 400;      // a quick press toggles; a hold stops on release
  ctrlSpaceAt = 0;
  if (held && DICT.state === "listening") dictFinish();
});

function showAskedMark() { /* deliberately no marker on the slide */ }

// ------------------------------------------------------------ exam drill
// Exam-style questions from a range of decks the student picks, in the format of the practice papers they pick (or
// of the course's assessments), one at a time, worked on paper. The server keeps the range and a log of the questions
// on the chat (chat.drill); this file only sets it up, shows the tally and offers the drill's buttons.

async function openDrillSetup(viewing = true) {      // viewing: a practice paper open now is the default format
  const d = APP.deck;
  if (!d) return;
  let st;
  try { st = await api(`/api/drill/setup?course=${encodeURIComponent(d.course)}`); } catch (e) { alert(e.message); return; }
  const lecture = st.topics.flatMap((t) => t.decks);
  const chosen = new Set(st.default.decks);
  const papers = new Set(viewing && st.papers.some((p) => p.tag === d.tag) ? [d.tag] : st.default.papers);     // the paper being viewed
  const deckBoxes = [], paperBoxes = [];
  const option = (tag, label, set, list) => {
    const i = h("input", { type: "checkbox", value: tag });
    i.checked = set.has(tag);
    list.push(i);
    return h("label", { class: "drill-opt" }, i, h("span", {}, label));
  };
  const setRange = (tags) => deckBoxes.forEach((i) => { i.checked = tags.includes(i.value); });
  const upto = h("select", { "aria-label": "From the first deck up to a deck" }, h("option", { value: "" }, "From the start up to…"),
    ...lecture.map((x) => h("option", { value: x.tag }, x.tag)));
  upto.onchange = () => { if (upto.value) setRange(lecture.slice(0, lecture.findIndex((x) => x.tag === upto.value) + 1).map((x) => x.tag)); };
  const nx = st.next;
  const focus = h("textarea", { class: "drill-focus", rows: 4, "aria-label": "Focus",
    placeholder: "Optional: e.g. calculations only, harder questions — or paste the test's study guide" });
  focus.value = st.default.focus || "";
  const err = h("p", { class: "err", hidden: true });
  // The range on a wafer (desktop): the ticked decks inside a bracket, updated as the boxes change.
  const course = APP.courses[d.course];
  const rangeWafer = h("div", { class: "drill-wafer", "aria-hidden": "true" });
  const drawRange = () => {
    if (!course) return;
    const ticked = new Set(deckBoxes.filter((i) => i.checked).map((i) => i.value));
    const dies = courseDies(course).map((x) => ({ ...x, quiz: ticked.has(x.tag), due: 0 }));
    rangeWafer.replaceChildren(YR.chuck(dies, { size: 200, course: d.course, bracket: "Drill", link: false, subs: false, bare: true }),
      h("span", { class: "cap" }, `${ticked.size} deck${ticked.size === 1 ? "" : "s"} in range`));
  };
  const dlg = h("dialog", { class: "dlg drill-dlg", onchange: drawRange, onclick: (e) => { if (e.target.closest(".drill-quick button")) drawRange(); } },
    h("div", { class: "dlg-head" }, h("h2", {}, "Exam drill"),
      h("form", { method: "dialog" }, h("button", { class: "icon-btn x-close", "aria-label": "Close" }))),
    h("div", { class: "dlg-body" }, rangeWafer,
    h("p", { class: "muted small" }, "Questions like the real paper, one at a time, from the decks you pick. Work on paper, then send what you got (typed, spoken or a photo). Hints when you ask; the answer only when you ask for it, then the written solution, a shortcut and the method for variants."),
    h("h3", {}, "Decks in range"),
    h("div", { class: "drill-quick" }, upto,
      nx ? h("button", { class: "link", type: "button", onclick: () => setRange(lecture.filter((x) => x.week >= nx.weeks[0] && x.week <= nx.weeks[1]).map((x) => x.tag)) },
        `${nx.name} (W${nx.weeks[0]}–${nx.weeks[1]}${nx.assumed ? ", assumed" : ""})`) : null,
      h("button", { class: "link", type: "button", onclick: () => setRange(lecture.map((x) => x.tag)) }, "All"),
      h("button", { class: "link", type: "button", onclick: () => setRange([]) }, "None")),
    h("div", { class: "drill-decks" }, ...st.topics.map((t) => h("div", { class: "drill-topic" }, h("b", {}, t.name),
      ...t.decks.map((x) => option(x.tag, `${x.tag} · W${x.week} · ${x.title}`, chosen, deckBoxes))))),
    h("h3", {}, "Format from"),
    st.papers.length
      ? h("div", { class: "drill-decks" }, ...st.papers.map((p) => option(p.tag, `${p.tag} · ${p.title}`, papers, paperBoxes)),
        h("p", { class: "muted small" }, "None ticked: the format of the course's assessments."))
      : h("p", { class: "muted small" }, "No practice papers in this course yet: the drill follows the assessment format in the course notes."),
    h("h3", {}, "Focus"), focus, err,
    h("div", { class: "drill-go" }, h("button", { class: "btn go", type: "button", onclick: () => {
      const decks = deckBoxes.filter((i) => i.checked).map((i) => i.value);
      if (!decks.length) { err.hidden = false; err.textContent = "Pick at least one deck."; return; }
      dlg.close();
      tutorAsk("drill", "", { drill: { decks, papers: paperBoxes.filter((i) => i.checked).map((i) => i.value), focus: focus.value.trim() } });
    } }, "Start the drill"))));
  dlg.addEventListener("close", () => dlg.remove());
  document.body.append(dlg);
  drawRange();
  dlg.showModal();
}

// On the chat bar: the range, questions done, marks so far, decks covered, what's coming back.
function drillStatus(dr) {
  const log = dr.log || [];
  const asked = new Set(log.map((e) => e.deck));
  let got = 0, set = 0;
  for (const e of log) {
    const m = /^\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/.exec(e.marks || "");
    if (m) { got += +m[1]; set += +m[2]; }
  }
  const redo = log.filter((e) => ["hinted", "revealed", "skipped"].includes(e.outcome) || (e.mistake && e.mistake !== "none")).length;
  const range = dr.decks.length > 1 ? `${dr.decks[0]} → ${dr.decks[dr.decks.length - 1]}` : dr.decks[0];
  return h("span", { class: "drill-status", title: `Range: ${dr.decks.join(", ")}${dr.papers.length ? ` · format of ${dr.papers.join(", ")}` : ""}` },
    `Drill · ${range} · ${log.length} done` + (set ? ` · ${got}/${set} marks` : "") +
    ` · ${dr.decks.filter((t) => asked.has(t)).length}/${dr.decks.length} decks` + (redo ? ` · ${redo} to revisit` : ""));
}

// On the chat bar of Practice by topic: the deck and which topic it's on.
function topicPracticeStatus(pr) {
  const n = (pr.topics || []).length;
  return h("span", { class: "drill-status", title: (pr.topics || []).map((t, i) => `${i + 1}. ${t.name} (${t.slides})`).join("\n") },
    `Practice · ${pr.deck}` + (n ? (pr.finished ? ` · all ${n} topics done` : ` · ${pr.topics[pr.at || 0].name} (${(pr.at || 0) + 1}/${n})`) : ""));
}

// Under the drill's last answer: what the student can do besides typing an answer.
// (A photo of the page is attached with 📷 in the Ask box, like any question's.)
function drillFoot() {
  return h("div", { class: "msg-foot drill-foot" },
    h("button", { class: "key go small", type: "button", title: "The next hint, never the answer (/hint)", onclick: () => tutorAsk("drill_hint") }, "Hint"),
    h("button", { class: "key small", type: "button", title: "The written solution for full marks, a shortcut and the method for variants (/answer)", onclick: () => tutorAsk("drill_reveal") }, "Show the answer"),
    h("button", { class: "key small", type: "button", title: "Move on; it comes back later in the drill (/skip)", onclick: () => tutorAsk("drill_skip") }, "Skip"),
    h("button", { class: "link quiet", type: "button", title: "Stop: marks per topic, what held up, what's shaky (/enddrill)", onclick: () => tutorAsk("drill_end") }, "End the drill ›"));
}

// ------------------------------------------------------------ practice

function openPractice(courseId, p) {
  APP.pending = p;
  const c = APP.courses[courseId];
  const res = c && c.resume;
  if (!res) { APP.pending = null; return; }
  if (APP.deck && APP.deck.course === courseId && $(".viewer")) { APP.pending = null; startPracticeInPanel(p); return; }
  go({ c: courseId, d: res.deck, s: res.slide });
}

function mixedTopics(courseId) {
  const c = APP.courses[courseId];
  if (!c) return null;
  if (c.next && c.next.topics.length) return c.next.topics;
  const touched = c.topics.filter((t) => t.decks.some((d) => d.state !== "new")).map((t) => t.name);
  return touched.length ? touched : null;
}

function restoreStage() {
  const sm = $("#stage-main");
  if (sm && $(".thumb", sm)) { sm.replaceChildren(); showSlide(); }
}

function startPracticeInPanel(p) {
  const d = APP.deck;
  if (!d) return;
  cancelDictation();
  stopSpeaking();
  if (APP.session && APP.session.course === d.course && APP.session.step === 1 && ["try", "deck", "yourturn"].includes(p.kind)) {
    setSessionStep(2);
  }
  setTutor("focus");
  const sm = $("#stage-main");
  const n = Math.min(APP.n, d.slides);
  sm.classList.remove("portrait", "zoomed");
  // The stage keeps a small framed copy of the slide being practised, its marks at the corners.
  const thumb = h("div", { class: "thumb-ret" }, h("img", { class: "thumb", src: slideUrl(n), alt: `Slide ${n}`, onclick: () => closePractice() }));
  thumb.insertAdjacentHTML("afterbegin", YR.marks());
  sm.replaceChildren(thumb,
    h("span", { class: "thumb-cap" }, `${d.tag} s${n}`),
    h("button", { class: "link", type: "button", onclick: () => closePractice() }, "‹ Back to slide"));
  const t = $("#tutor");
  const head = h("div", { class: "panel-head" }, h("h2", {}, p.kind === "mixed" ? "Mixed problem" : "Practise"),
    h("span", { class: "head-gap" }),
    h("button", { class: "icon-btn", type: "button", "aria-label": "Back to the slide", onclick: () => closePractice() }, ico("close")));
  const area = h("div", { class: "practice" });
  t.replaceChildren(h("div", { class: "panel" }, head, area));
  const req = { course: d.course, kind: p.kind, tag: d.tag, n, example_md: p.example_md || "",
    topics: p.kind === "mixed" ? mixedTopics(d.course) : null, focus: p.focus || "" };
  if (req.focus) head.after(h("p", { class: "muted small practice-focus" }, `You asked for: ${req.focus}`));
  runPractice(area, req, practiceNext(p.kind, req.focus));
}

function closePractice() {
  APP.tutor = "open";
  renderTutor();
}

// What the one button after marking does.
function practiceNext(kind, focus = "") {     // focus: /try's own words, kept for "Try another" 
  return (result) => {
    const s = APP.session;
    const d = APP.deck;
    if (s && d && s.course === d.course) {
      if (s.step === 2 && kind !== "mixed") {
        s.practised = (s.practised || 0) + 1; saveSession();
        if (s.practised < 3) return { label: "Try another", run: () => startPracticeInPanel({ kind: kind === "yourturn" ? "try" : kind, focus }) };
        return { label: "Next: one mixed problem", run: () => { setSessionStep(3); startPracticeInPanel({ kind: "mixed" }); } };
      }
      if (s.step === 3 || kind === "mixed") {
        if (s.step === 3) return { label: "Next: one line to remember", run: () => { setSessionStep(4); go({ step: "note" }); } };
      }
    }
    return { label: "Try another", run: () => startPracticeInPanel({ kind: kind === "yourturn" ? "try" : kind, focus }) };
  };
}

// The practice flow: write a problem → the student works (text and/or photos, hints on request) → mark.
async function runPractice(area, req, nextFor, opts = {}) {
  const waitEl = h("p", { class: "waiting" }, opts.waitText || (req.kind === "yourturn" ? "Setting up your turn…" : "Writing a problem for you…"));
  area.replaceChildren(waitEl);
  let prob;
  try {
    prob = await apiStream("/api/practice/new", { ...req, model: APP.model, slides_only: slidesOnly(req.course) },
      { status: (t) => { waitEl.textContent = `${t}…`; } });
  } catch (e) {
    area.replaceChildren(h("p", { class: "err" }, e.message), h("button", { class: "link", type: "button", onclick: () => runPractice(area, req, nextFor, opts) }, "Try again"));
    return;
  }
  if (opts.onProblem) opts.onProblem(prob);
  const from = prob.slides ? `From ${prob.slides}` : "";
  const answer = h("textarea", { class: "answer", placeholder: "Your working… (or add a photo of it)", "aria-label": "Your working" });
  const photoCount = h("span", { class: "count" });
  const hints = h("div", {});
  let hintsUsed = 0;
  const hintBtn = h("button", { class: "link quiet", type: "button" }, "Hint");
  const check = h("button", { class: "btn go", type: "button" }, "Check");
  const result = h("div", {});
  const setPhotos = (k) => { photoCount.textContent = k ? `${k} photo${k === 1 ? "" : "s"} added` : ""; };
  hintBtn.onclick = async () => {
    hintBtn.disabled = true;
    try {
      const r = await api("/api/practice/hint", { id: prob.id });
      hintsUsed = r.n;
      if (r.hint) {
        hints.append(h("div", { class: "hint-box" }, h("b", {}, `Hint ${r.n}`), renderMd(r.hint, req.course)));
        hintBtn.textContent = r.more && r.n < prob.hints_total ? "Another hint" : "Show worked example";
      } else {
        hints.append(h("div", { class: "hint-box" }, h("b", {}, "Worked solution"), renderMd(r.solution_md, req.course)));
        hintBtn.hidden = true;
      }
    } catch (e) { hints.append(h("p", { class: "err" }, e.message)); }
    hintBtn.disabled = false;
  };
  const phoneLink = APP.phoneUrl && !isPhone()
    ? h("button", { class: "link", type: "button", onclick: () => sendFromPhone(prob, setPhotos) }, "Send from phone") : null;
  check.onclick = async () => {
    check.disabled = true;
    // Marking: the probe pads come down on the work and light one after another.
    const markTxt = h("span", {}, "Marking your work…");
    const markEl = h("p", { class: "waiting probe" }, h("span", { class: "pads", "aria-hidden": "true" }, ...Array.from({ length: 8 }, () => h("i"))), markTxt);
    result.replaceChildren(markEl);
    try {
      const s = APP.session;
      const r = await apiStream("/api/practice/check", { id: prob.id, answer: answer.value, model: APP.model,
        slides_only: slidesOnly(req.course), prefetch: ["try", "deck", "mixed"].includes(req.kind) && !req.focus, topics: req.topics },
        { status: (t) => { markTxt.textContent = t === "Writing it up" ? "Writing your feedback…" : `${t}…`; } });
      if (s && r.saved && r.review_id) { s.lastMistake = r.review_id; saveSession(); }
      result.replaceChildren(resultEl(r, prob, req, nextFor, opts));
      check.hidden = true; hintBtn.hidden = true;
      const sc = result.closest(".practice, main");
      if (sc) sc.scrollTo({ top: Math.max(0, result.offsetTop - sc.offsetTop - 16), behavior: "smooth" });
      if (APP.deck) refreshDeckState();
    } catch (e) {
      result.replaceChildren(h("p", { class: "err" }, e.message));
      check.disabled = false;
    }
  };
  area.replaceChildren(
    from ? h("p", { class: "from" }, from) : null,
    h("div", { class: "problem" }, renderMd(prob.problem_md, req.course)),
    answer,
    h("div", { class: "photo-row" },
      h("button", { class: "link", type: "button", onclick: () => pickPhoto(prob, setPhotos) }, ico("camera"), h("span", { class: "vh" }, "📷 "), "Add photo"),
      phoneLink, photoCount),
    hints,
    h("div", { class: "check-row" }, hintBtn, check),
    result);
  if (!isPhone()) answer.focus({ preventScroll: true });
}

function resultEl(r, prob, req, nextFor, opts) {
  const box = h("div", { class: "result" });
  if (r.unreadable) {
    box.append(h("p", { class: "verdict" }, r.verdict || "I couldn't read that photo."),
      h("p", { class: "muted" }, "Try a clearer photo (flat, good light), or type the key steps."));
    const again = h("button", { class: "btn go", type: "button", onclick: () => { box.remove(); $$(".check-row .btn").forEach((b) => { b.hidden = false; b.disabled = false; }); } }, "Check again");
    box.append(again);
    return box;
  }
  // Right: the result is under white light, ✓ in true green. Wrong: an ink mark drops onto the verdict.
  if (r.correct) box.classList.add("pass");
  const ink = !r.correct ? h("span", { class: "inkdot", "aria-hidden": "true" }) : null;
  box.append(h("p", { class: "verdict" }, r.correct ? h("span", { class: "ok" }, "✓ ") : ink, h("span", {}, ...inlineMd(r.verdict, req.course))));
  if (ink && !stillMotion()) ink.animate([{ transform: "translateY(-10px) scale(.4)", opacity: 0 }, { transform: "translateY(0) scale(1)", opacity: 1, offset: 0.67 },
    { transform: "scale(1.12)", opacity: 1, offset: 0.83 }, { transform: "scale(1)", opacity: 1 }], { duration: 240, easing: "cubic-bezier(.4,0,1,1)" });
  if (r.mistake) box.append(h("span", { class: "chip mistake" }, r.mistake));
  if (r.feedback_md) box.append(h("div", { class: "msg-a", style: "margin-top:8px" }, renderMd(r.feedback_md, req.course)));
  if (r.saved) box.append(h("p", { class: "saved" }, prob.review_id ? "It'll come back tomorrow." : r.hinted && r.correct ? "Solved with a hint · saved to review · back tomorrow" : "Saved to review · back tomorrow"));
  if (r.solution_md) box.append(h("details", {}, h("summary", {}, "See the full solution"), h("div", { class: "msg-a" }, renderMd(r.solution_md, req.course))));
  if (opts.afterResult) opts.afterResult(box, r);
  const nx = nextFor(r);
  if (nx) box.append(h("div", { class: "next-row" }, h("button", { class: "btn go", type: "button", onclick: nx.run }, nx.label),
    nx.alt ? h("button", { class: "link quiet", type: "button", onclick: nx.alt.run }, nx.alt.label) : null));
  return box;
}

async function refreshDeckState() {
  const d = APP.deck;
  try {
    const fresh = await api(`/api/deck?course=${encodeURIComponent(d.course)}&tag=${encodeURIComponent(d.tag)}`);
    d.state = fresh.state;
    APP.courses[d.course] = await api(`/api/course?id=${encodeURIComponent(d.course)}`);
  } catch { /* keep the old state */ }
}

// ---------- photos

function pickPhoto(prob, setPhotos) {
  photoPicker(true, async ([f]) => {
    setPhotos(0);
    try {
      const r = await api("/api/practice/photo", { id: prob.id, data: await shrinkImage(f) });
      setPhotos(r.photos);
    } catch (e) { alert(e.message); }
  });
}

// Phones take 12-megapixel photos; 2000 px on the long side is plenty to read handwriting.
function shrinkImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
      const cv = document.createElement("canvas");
      cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(img.src);
      resolve(cv.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => reject(new Error("That file isn't an image the browser can open."));
    img.src = URL.createObjectURL(file);
  });
}

// prob: a practice problem, or { ask: course } for the Ask box (the photo then arrives over the live draft).
function sendFromPhone(prob, setPhotos) {
  const url = `${APP.phoneUrl}#upload=${prob.ask ? `ask-${encodeURIComponent(prob.ask)}` : prob.id}`;
  const qr = qrcode(0, "M"); qr.addData(url); qr.make();
  $("#qr-title").textContent = "Send a photo from your phone";
  $("#qr-text").textContent = prob.ask ? "Scan this with your phone's camera and take a photo: it goes into the Ask box here, with your next question."
    : "Scan this with your phone's camera, take a photo of your working, and it appears here.";
  $("#qr").innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  $("#qr-url").textContent = "";
  $("#qr-wait").hidden = false;
  const dlg = $("#qr-dlg");
  dlg.showModal();
  if (prob.ask) {
    DRAFT.onPhotos = () => dlg.close();
    dlg.addEventListener("close", () => { DRAFT.onPhotos = null; }, { once: true });
    return;
  }
  const sent = prob.photos || 0;        // the count before this phone's photo
  const timer = setInterval(async () => {
    try {
      const r = await api(`/api/practice?id=${prob.id}`);
      if (r.photos !== sent) { setPhotos(r.photos); dlg.close(); }
    } catch { /* keep polling */ }
  }, 2500);
  dlg.addEventListener("close", () => clearInterval(timer), { once: true });
}

async function showUpload(pid) {
  setCrumbs({ label: "Send a photo" });
  $("#session-bar").hidden = true;
  const main = $("#main");
  let prob;
  const ask = pid.startsWith("ask-") ? pid.slice(4) : null;         // the Ask box of this course
  try {
    prob = ask ? { slides: ask.replace(/_/g, " "), problem_md: "Take a photo of your page. It goes into the Ask box on your laptop, and with your next question.", photos: 0 }
      : await api(`/api/practice?id=${encodeURIComponent(pid)}`);
  }
  catch (e) { main.replaceChildren(h("div", { class: "upload-page" }, h("p", { class: "err" }, e.message))); return; }
  const status = h("p", { class: "status", role: "status" }, prob.photos ? `${prob.photos} photo${prob.photos === 1 ? "" : "s"} sent so far.` : "No photos sent yet.");
  const btn = h("button", { class: "btn go big", type: "button" }, ico("camera"), "Take a photo of your working");
  btn.onclick = () => photoPicker(true, async ([f]) => {
    status.textContent = "Sending…";
    try {
      const data = await shrinkImage(f);
      const r = ask ? await api("/api/draft/photo", { course: ask, client: DRAFT.client, data }) : await api("/api/practice/photo", { id: pid, data });
      const k = ask ? r.photos.length : r.photos;
      status.textContent = `Sent ✓ (${k} photo${k === 1 ? "" : "s"}${ask ? " in the Ask box" : ""}). Check your laptop, or add another.`;
      btn.replaceChildren(ico("camera"), "Add another photo");
    } catch (e) { status.textContent = e.message; }
  });
  // The handheld: the problem, a viewfinder plate, one amber key.
  main.replaceChildren(h("div", { class: "upload-page" }, h("p", { class: "from" }, prob.slides || ""),
    h("div", { class: "problem msg-a" }, renderMd(prob.problem_md)),
    h("div", { class: "viewfinder", "aria-hidden": "true" }, "Your page goes here: flat, in good light"), btn, status));
}

// Chats from the earlier Ask panel (before decks) open as a read-only page.
async function showOldChat(id, token) {
  const c = await api(`/api/chat?id=${encodeURIComponent(id)}`);
  if (token !== routeToken) return;
  setCrumbs({ label: "Home", href: "#" }, { label: "Earlier chat" });
  const art = h("article", { class: "prose" }, h("h1", {}, c.title),
    h("p", { class: "chat-actions" }, h("button", { class: "key small", type: "button", onclick: () => copyChat(c) }, "Copy chat"), " ",
      h("button", { class: "key small", type: "button", onclick: () => printChat(c) }, "Save as PDF")));
  for (const m of c.messages || []) {
    if (m.role === "q") art.append(h("p", { class: "msg-q" }, m.text));
    else { const b = renderMd(m.text, c.course); b.className = "msg-a"; art.append(b); }
  }
  $("#main").replaceChildren(art);
}

// ------------------------------------------------------------ reviews

async function showReview(courseId, token) {
  const c = await loadCourse(courseId, true);
  setCrumbs({ label: "Home", href: "#" }, { label: c.code, href: `#c=${encodeURIComponent(courseId)}` }, { label: "Reviews" });
  const items = await api(`/api/reviews?course=${encodeURIComponent(courseId)}`);
  if (token !== routeToken) return;
  const main = $("#main");
  const page = h("div", { class: "review" + (items.length ? "" : " solo") });
  main.replaceChildren(page);
  let i = 0, cur = null;
  const total = items.length;
  // Left: the course's wafer, today's due decks inked, the deck under re-test bracketed. Right: the queue, then the card.
  const left = {};                     // reviews still due by deck (a clean answer lifts one)
  for (const it of items) if (it.deck) left[it.deck] = (left[it.deck] || 0) + 1;
  const outcome = new Map();           // item id -> "cleared" | "back" (this page's lifetime only)
  const rmap = h("div", { class: "rmap" });
  const rbody = h("div", { class: "rbody" });
  const size = isPhone() ? Math.min(340, (main.clientWidth || innerWidth) - 32 - 46) : 340;
  const drawMap = () => {
    const dies = courseDies(APP.courses[courseId] || c, left).map((d) => ({ ...d, quiz: false, lit: !!cur && d.tag === cur.deck }));
    const chuck = YR.chuck(dies, { size, course: courseId, link: false, bare: true });
    const old = $(".chuck", rmap);
    if (old) old.replaceWith(chuck); else rmap.prepend(chuck);
    return chuck;
  };
  const queue = h("div", { class: "queue" });
  const drawQueue = () => queue.replaceChildren(...items.map((it) => {
    const o = outcome.get(it.id);
    return h("div", { class: "item" + (it === cur && !o ? " cur" : "") },
      o === "cleared" ? h("span", { class: "ok", "aria-hidden": "true" }, "✓") : o === "back" ? h("span", { class: "ring", "aria-hidden": "true" }) : h("span", { class: "inkdot", "aria-hidden": "true" }),
      h("span", {}, it.deck ? h("b", {}, it.deck) : null, it.deck ? " " : null, it.concept || ""));
  }));
  // A clean re-test: the ink lifts off its die and the pass mark is scribed (the deck is solved now: REV-014).
  const repair = async (tag) => {
    const die = $(`.rmap .wafer-svg [data-tag="${CSS.escape(tag)}"]`);
    const inks = die ? $$(".ink", die) : [];
    const lift = inks.length && !stillMotion()
      ? inks[inks.length - 1].animate([{ transform: "none", opacity: 1 }, { transform: "translateY(-4px) scale(.6)", opacity: 0 }],
        { duration: 160, easing: "cubic-bezier(.3,0,0,1)", fill: "forwards" }).finished.catch(() => {}) : null;
    left[tag] = Math.max(0, (left[tag] || 1) - 1);
    await Promise.all([lift, loadCourse(courseId, true).catch(() => null)]);
    if (!rmap.isConnected) return;
    const chuck = drawMap();
    const pass = $(`.wafer-svg [data-tag="${CSS.escape(tag)}"] .pass path`, chuck);
    if (pass && !stillMotion()) {
      const len = 22;
      pass.animate([{ strokeDasharray: `${len}`, strokeDashoffset: `${len}` }, { strokeDasharray: `${len}`, strokeDashoffset: "0" }],
        { duration: 200, easing: "cubic-bezier(.3,0,0,1)" });
    }
  };
  const finish = () => {
    const s = APP.session;
    const res = c.resume;
    cur = null;
    if (total) { drawMap(); drawQueue(); }
    rbody.replaceChildren(h("div", { class: "done-card" }, h("h1", {}, total ? "Reviews done" : "Nothing due"),
      h("p", {}, total ? `${total} item${total === 1 ? "" : "s"} reviewed.` : "Nothing to review today."),
      total ? h("div", { class: "tags", "aria-hidden": "true" }, ...items.map((it) => h("span", { class: "chip" },
        outcome.get(it.id) === "cleared" ? h("span", { class: "ok" }, "✓") : h("span", { class: "ring" }), it.deck || it.concept || "Review"))) : null,
      s && s.course === courseId
        ? h("button", { class: "btn go", type: "button", onclick: () => { setSessionStep(1); go({ c: courseId, d: res.deck, s: res.slide }); } }, "Continue: new slides")
        : res ? h("a", { class: "btn go", href: `#c=${encodeURIComponent(courseId)}&d=${encodeURIComponent(res.deck)}&s=${res.slide}` }, `Back to ${res.deck} · slide ${res.slide}`) : null));
  };
  const next = () => {
    if (i >= items.length) return finish();
    const it = cur = items[i];
    const area = h("div", { class: "practice card" });
    rbody.replaceChildren(h("p", { class: "count" }, `${i + 1} of ${total}`), queue, area);
    drawQueue();
    drawMap();
    i += 1;
    runPractice(area, { course: courseId, kind: "review", review_id: it.id }, () =>
      ({ label: i < items.length ? "Next review" : "Finish", run: next }), {
      waitText: "Writing a fresh variation…",
      afterResult: (box, r) => {
        if (it.note) box.append(h("p", { class: "hint-box" }, h("b", {}, "Your note from last time"), it.note));
        const clean = !!r.correct && !r.saved;
        outcome.set(it.id, clean ? "cleared" : "back");
        drawQueue();
        if (clean) {
          box.append(h("p", { class: "repair" }, YR.ico("check"), it.deck ? `The mark is lifted from ${it.deck}: cleared for today.` : "Cleared for today."));
          if (it.deck) repair(it.deck);
        }
      },
    });
  };
  if (total) {
    rmap.append(h("div", { class: "legend", "aria-hidden": "true" },
      h("span", {}, h("span", { class: "inkdot" }), "A review due today. A clean answer lifts the mark and solves its deck."),
      h("span", {}, h("span", { class: "ring" }), "Answered today, not cleanly: it comes back tomorrow.")));
    page.append(rmap);
    drawMap();
    // (each die's colour: the share of its slides seen)
    waferData(c, token).then((got) => { if (got && rmap.isConnected) drawMap(); });
  }
  page.append(rbody);
  next();
}

// ------------------------------------------------------------ study session

function saveSession() { store.set("session", APP.session); }
function endSession() { APP.session = null; saveSession(); renderSessionBar(); go({}); }

function startSession(courseId) {
  APP.session = { course: courseId, step: 0, practised: 0, lastMistake: null, started: Date.now() };
  saveSession();
  runStep(0);
}

async function runStep(i) {
  const s = APP.session;
  if (!s) return;
  setSessionStep(i);
  const c = await loadCourse(s.course, true);
  const res = c.resume;
  if (i === 0) {
    if (c.reviews.count) return go({ review: s.course });
    return runStep(1);
  }
  if (i === 1) return go({ c: s.course, d: res.deck, s: res.slide });
  if (i === 2) return openPractice(s.course, { kind: "try" });
  if (i === 3) return openPractice(s.course, { kind: "mixed" });
  if (i === 4) return go({ step: "note" });
}

function setSessionStep(i) {
  if (!APP.session) return;
  APP.session.step = i;
  saveSession();
  renderSessionBar();
}

function renderSessionBar() {
  const bar = $("#session-bar");
  const s = APP.session;
  const on = !!s && !params().upload;
  bar.hidden = !on;
  document.body.classList.toggle("session-on", on);
  if (!on) return;
  // The route of five stations, joined by a rail: done ones carry a lit amber lamp, the current one stands in white light.
  bar.replaceChildren(...STEPS.map(([, label], i) => h("button", {
    type: "button", class: i < s.step ? "done" : i === s.step ? "current" : "", "aria-current": i === s.step ? "step" : null,
    "aria-label": `Session step ${i + 1}: ${label}`, onclick: () => runStep(i),
  }, lampEl(i < s.step, "seg"), h("span", { class: "lbl" }, label))));
}

function showNoteStep() {
  const s = APP.session;
  setCrumbs({ label: "Home", href: "#" }, { label: "Session" });
  const main = $("#main");
  if (!s) return go({});
  const input = h("input", { type: "text", placeholder: "The clue I missed was…", "aria-label": "The clue I missed was", maxlength: "300" });
  // The route so far: four stations lit (five once it's done), each with what was done there.
  const c = APP.courses[s.course];
  const what = { review: c && c.reviews.count ? `${c.reviews.count} re-tested` : "nothing due", new: c && c.resume ? `${c.resume.deck} read` : "read",
    practise: `${s.practised || 0} problem${s.practised === 1 ? "" : "s"}`, mix: "1 problem", note: "a line" };
  const route = (n) => h("ol", { class: "route", "aria-hidden": "true" }, ...STEPS.slice(0, n).map(([key, label]) =>
    h("li", {}, lampEl(true), h("span", {}, label, h("span", { class: "what" }, ` · ${what[key]}`)))));
  const finish = async () => {
    const note = input.value.trim();
    if (note && s.lastMistake) {
      try { await api("/api/review/note", { course: s.course, id: s.lastMistake, note }); } catch { /* not critical */ }
    }
    APP.session = null; saveSession(); renderSessionBar();
    main.replaceChildren(h("div", { class: "page" }, h("div", { class: "done-card" }, h("h1", {}, "Session done"),
      h("p", {}, note ? "Your note will show up next time this comes back." : "Nice work."), h("a", { class: "btn go", href: "#" }, "Home"), route(5))));
  };
  main.replaceChildren(h("div", { class: "page notestep" },
    h("h1", { class: "page-title" }, "One line to remember"),
    h("p", { class: "page-sub" }, s.lastMistake ? "Shown next time this comes back." : "Nothing was missed today; a line still helps."),
    h("form", { class: "clue", onsubmit: (e) => { e.preventDefault(); finish(); } }, input, h("button", { class: "btn go", type: "submit" }, "Finish")),
    h("button", { class: "link quiet", type: "button", onclick: () => { input.value = ""; finish(); } }, "Skip"),
    route(4)));
  input.focus();
}

// ------------------------------------------------------------ menu, search, history, settings

function slidesOnly(courseId) { return !!store.get(`slidesOnly:${courseId}`, false); }

function currentCourseId() {
  const p = params();
  return p.c || p.review || (APP.session && APP.session.course) || (APP.home && APP.home.suggested) || null;
}

// ---------- collapsible top chrome (auto-hidden in Read Mode, opt-in in slide viewer)

let topPeekTimer = 0;

function setTopPeek(on) {
  clearTimeout(topPeekTimer);
  if (!document.body.classList.contains("top-hidden")) {
    document.body.classList.remove("top-peek");
    return;
  }
  document.body.classList.toggle("top-peek", !!on);
}

function scheduleTopHide() {
  clearTimeout(topPeekTimer);
  topPeekTimer = setTimeout(() => {
    const ct = $("#chrome-top");
    if (!$("#menu").hidden) return;
    if (ct && (ct.matches(":hover") || ct.contains(document.activeElement))) return;
    if ($("#chrome-hover")?.matches(":hover")) return;
    setTopPeek(false);
  }, 240);
}

function applyTopChrome() {
  const inViewer = !!$(".viewer");
  const reading = !!$(".viewer.reading");
  const pin = $("#top-pin-btn");
  if (pin) pin.hidden = !inViewer;
  const hidden = inViewer && (reading ? !store.get("readTopPinned", false) : store.get("topHidden", false));
  const wasHidden = document.body.classList.contains("top-hidden");
  document.body.classList.toggle("top-hidden", hidden);
  if (!hidden) setTopPeek(false);
  if (pin) {
    const lbl = hidden ? "Pin top bar open" : "Auto-hide top bar";
    pin.title = lbl;
    pin.setAttribute("aria-label", lbl);
    pin.setAttribute("aria-pressed", String(hidden));
  }
  if (wasHidden !== hidden && inViewer && !reading) requestAnimationFrame(fitSlide);
}

function toggleTopChrome() {
  if ($(".viewer.reading")) store.set("readTopPinned", !store.get("readTopPinned", false));
  else if ($(".viewer")) store.set("topHidden", !store.get("topHidden", false));
  applyTopChrome();
}

$("#top-pin-btn")?.addEventListener("click", toggleTopChrome);
$("#chrome-tab")?.addEventListener("click", (e) => { e.stopPropagation(); setTopPeek(!document.body.classList.contains("top-peek")); });
$("#chrome-hover")?.addEventListener("mouseenter", () => setTopPeek(true));
$("#chrome-top")?.addEventListener("mouseenter", () => setTopPeek(true));
$("#chrome-top")?.addEventListener("mouseleave", scheduleTopHide);
$("#chrome-top")?.addEventListener("focusin", () => setTopPeek(true));
$("#chrome-top")?.addEventListener("focusout", scheduleTopHide);
document.addEventListener("click", (e) => {
  if (document.body.classList.contains("top-peek") && !e.target.closest("#chrome-top, #chrome-tab, #menu")) setTopPeek(false);
});

function openMenu() {
  if (document.body.classList.contains("top-hidden")) setTopPeek(true);
  const m = $("#menu");
  const cid = currentCourseId();
  const c = cid && APP.courses[cid];
  $("#slides-only-row").hidden = !c;
  if (c) { $("#slides-only").checked = slidesOnly(cid); $("#slides-only-course").textContent = c.code; }
  $("#dict-preview").checked = dictPreview();
  $("#theme-name").textContent = themeName();
  api("/api/usage").then((u) => { $("#usage-sum").textContent = usageSum(u.this); }).catch(() => {});
  m.style.top = `${Math.round($("#menu-btn").getBoundingClientRect().bottom + 2)}px`;
  m.hidden = false;
  $("#menu-btn").setAttribute("aria-expanded", "true");
}
function closeMenu() { $("#menu").hidden = true; $("#menu-btn").setAttribute("aria-expanded", "false"); if (document.body.classList.contains("top-hidden")) scheduleTopHide(); }
$("#menu-btn").addEventListener("click", (e) => { e.stopPropagation(); $("#menu").hidden ? openMenu() : closeMenu(); });
document.addEventListener("click", (e) => { if (!$("#menu").hidden && !e.target.closest("#menu")) closeMenu(); });
$("#slides-only").addEventListener("change", (e) => { const cid = currentCourseId(); if (cid) store.set(`slidesOnly:${cid}`, e.target.checked); });
$("#dict-preview").addEventListener("change", (e) => store.set("dictPreview", e.target.checked));   // from the next words written down
$("#model-pick").addEventListener("change", (e) => { APP.model = e.target.value; store.set("model", APP.model); });
$("#menu").addEventListener("click", (e) => {
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (act === "history") { closeMenu(); showHistory(); }
  if (act === "phone") { closeMenu(); showPhoneQr(); }
  if (act === "usage") { closeMenu(); showUsage(); }
  if (act === "theme") { closeMenu(); showThemes(); }
});

// ---------- theme (the ⋯ menu): the same room in other lights (theme.js). Named themes, or the student's own made from
// four choices (light or dark, room colour, lamp colour, contrast). A choice applies at once and is kept in this
// browser; the dialog stays open so the lights can be compared.

function themeName() { return (TutrTheme.THEMES.find((t) => t.id === TutrTheme.get()) || TutrTheme.THEMES[0]).name; }

// A small piece of the room in a theme's own colours (computed by theme.js and set on the swatch): the bay, a lit
// slide, two lines of ink, a lamp and the primary key. Auto shows Day and Night side by side.
function themePiece(p) {
  const look = TutrTheme.look(p);
  return h("span", { class: "tsw-light", "data-mode": look.mode, style: look.style },
    h("span", { class: "tsw-slide" }, h("i"), h("i", { class: "short" })), h("span", { class: "lamp on" }), h("span", { class: "tsw-go" }));
}
function themeSwatch(t) {
  const pieces = t.id === "auto" ? [themePiece(TutrTheme.params("day")), themePiece(TutrTheme.params("night"))] : [themePiece(TutrTheme.params(t.id))];
  return h("span", { class: `tsw${pieces.length > 1 ? " split" : ""}`, "aria-hidden": "true" }, pieces);
}

function themeOption(t, now, autoNow) {
  const input = h("input", { type: "radio", name: "theme", value: t.id, class: "lamp-radio" });
  input.checked = t.id === now;
  input.addEventListener("change", () => { if (input.checked) TutrTheme.set(t.id); });
  const note = t.id === "auto" ? `${t.note}: now ${autoNow.name}` : t.note;
  return h("label", { class: `theme-opt${t.id === now ? " on" : ""}` }, input, themeSwatch(t),
    h("span", { class: "theme-text" }, h("b", {}, t.name), h("span", { class: "muted small" }, note)));
}

// One choice of the student's own theme: a labelled radio group. chip(item) styles a colour chip; without it, keys.
function customGroup(label, name, items, current, chip) {
  return h("div", { class: "custom-row" }, h("span", { class: "custom-label", id: `custom-${name}` }, label),
    h("div", { class: `custom-choices${chip ? " chips" : ""}`, role: "radiogroup", "aria-labelledby": `custom-${name}` },
      items.map((it) => {
        const input = h("input", { type: "radio", name: `custom-${name}`, value: it.id, "aria-label": it.name,
          class: chip ? "chip-radio" : "seg-input", title: chip ? it.name : null, style: chip ? chip(it) : null });
        input.checked = it.id === current;
        input.addEventListener("change", () => { if (input.checked) TutrTheme.setCustom({ [name]: it.id }); });
        return chip ? input : h("label", { class: `seg${it.id === current ? " on" : ""}` }, input, it.name);
      })));
}

function drawThemes() {
  const now = TutrTheme.get();
  const autoNow = TutrTheme.resolve("auto");
  const T = TutrTheme.THEMES;
  const opt = (t) => themeOption(t, now, autoNow);
  const mine = TutrTheme.custom();
  const chipStyle = (change) => (it) => TutrTheme.look({ ...mine, [change]: it.id }).style;
  $("#theme-list").replaceChildren(
    opt(T.find((t) => t.id === "auto")),
    h("p", { class: "theme-group" }, "Light"),
    h("div", { class: "theme-grid" }, T.filter((t) => t.p && t.p.mode === "light").map(opt)),
    h("p", { class: "theme-group" }, "Dark"),
    h("div", { class: "theme-grid" }, T.filter((t) => t.p && t.p.mode === "dark").map(opt)),
    h("p", { class: "theme-group" }, "Make your own"),
    opt(T.find((t) => t.id === "custom")));
  $("#theme-custom").replaceChildren(
    customGroup("Mode", "mode", [{ id: "light", name: "Light" }, { id: "dark", name: "Dark" }], mine.mode),
    customGroup("Room", "room", TutrTheme.HUES, mine.room, chipStyle("room")),
    customGroup("Lamps", "lamp", TutrTheme.HUES.filter((x) => x.id !== "neutral"), mine.lamp, chipStyle("lamp")),
    customGroup("Contrast", "contrast", TutrTheme.CONTRASTS, mine.contrast));
}
function showThemes() {
  drawThemes();
  $("#theme-dlg").showModal();
  $("#theme-list input:checked")?.focus();
}
window.addEventListener("themechange", () => {
  $("#theme-name").textContent = themeName();
  if ($("#theme-dlg").open) {
    const a = document.activeElement;
    const was = a && a.name && { name: a.name, value: a.value };
    drawThemes();
    if (was) $(`#theme-dlg input[name="${was.name}"][value="${was.value}"]`)?.focus();
  }
});

// ---------- history (the ⋯ menu): every tutor chat of the course (of every course on home), to open, star, rename or delete

const MON_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function shortDay(s) {
  const d = new Date(String(s || "").replace(" ", "T"));
  return isNaN(d) ? String(s || "").slice(0, 10) : `${d.getDate()} ${MON_SHORT[d.getMonth()]}`;
}
async function showHistory() {
  const cid = routeCourseId();
  const c = cid && APP.courses[cid];
  const code = c ? c.code : cid;
  $("#history-title").textContent = cid ? `History · ${code}` : "History";
  const list = $("#history-list");
  list.replaceChildren(h("p", { class: "waiting" }, "Loading…"));
  const dlg = $("#history-dlg");
  if (!dlg.open) dlg.showModal();
  let chats;
  try { chats = await api("/api/chats"); } catch (e) { list.replaceChildren(h("p", { class: "err" }, e.message)); return; }
  if (cid) chats = chats.filter((x) => x.course === cid);
  if (!chats.length) { list.replaceChildren(h("p", { class: "hist-empty" }, cid ? `No tutor chats in ${code} yet.` : "No tutor chats yet.")); return; }
  const current = () => (APP.deck && APP.deck.chat ? APP.deck.chat.id : null);
  // A change to the chat open beside the slide shows in its chat bar too.
  const mirror = (x) => {
    const on = APP.deck && APP.deck.chat && APP.deck.chat.id === x.id ? APP.deck.chat : null;
    if (!on) return;
    on.title = x.title; on.starred = x.starred;
    const bar = $("#thread .chat-bar");
    if (bar) bar.replaceWith(chatBar(on));
  };
  list.replaceChildren(...chats.map((x) => {
    const n = x.count || 0;
    const row = h("div", { class: "hist-row" + (x.id === current() ? " cur" : "") });
    const del = h("button", { class: "key small del", type: "button", title: "Delete this chat", onclick: async () => {
      if (!confirm("Delete this chat?")) return;
      try { await api("/api/chat/delete", { id: x.id, client: DRAFT.client }); } catch (e) { return toast(e.message); }
      row.remove();
      if (!$(".hist-row", list)) list.replaceChildren(h("p", { class: "hist-empty" }, cid ? `No tutor chats in ${code} yet.` : "No tutor chats yet."));
      const d = APP.deck;
      if (d && d.course === x.course) {
        d.chats = (d.chats || []).filter((e) => e.id !== x.id);
        if (d.chat && d.chat.id === x.id) { chatSwitched(d.course); d.chat = null; if ($("#thread")) drawThread(); else updateComposeHint(); }
        else if ($("#thread .earlier")) drawThread();
      }
    } }, "Delete");
    row.append(starButton(x, () => mirror(x)), renamable(x, "hist-title", () => mirror(x)),
      h("button", { class: "hist-meta", type: "button", onclick: () => { dlg.close(); openChat(x.id); } },
        [x.code, x.deck, `${n} question${n === 1 ? "" : "s"}`, x.updated ? shortDay(x.updated) : "", "Open ›"].filter(Boolean).join(" · ")),
      del);
    return row;
  }));
}

// Tokens and cost of every model call, kept by the server across runs (a run: from the hub starting to it stopping).
const kTok = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : `${n}`);
const tokTotal = (t) => t.in + t.cache_read + t.cache_write + t.out;
const usd = (c) => `$${(+c || 0).toFixed(c && c < 0.01 ? 4 : 2)}`;
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
function usageSum(t) { return t.calls || t.failed ? `${kTok(tokTotal(t))} · ${usd(t.cost)}` : ""; }
const tokParts = (t) => `${kTok(t.in)} new · ${kTok(t.cache_read)} cache read · ${kTok(t.cache_write)} cache write · ${kTok(t.out)} out`;
const runWhen = (run) => run.slice(0, 16);

function usageTotal(title, t, toggle) {
  const counts = [plural(t.calls, "answer"), t.failed ? `${t.failed} failed` : "", t.unknown ? `${t.unknown} not fully known` : ""];
  return h(toggle ? "button" : "div", { class: "usage-total", ...(toggle || {}) },
    h("span", { class: "usage-label" }, title),
    h("b", {}, `${kTok(tokTotal(t))} tokens · ${usd(t.cost)}`),
    h("span", {}, counts.filter(Boolean).join(" · ")),
    h("span", {}, tokParts(t)));
}

function usageRow(c) {
  const who = APP.models.find((x) => x.id === c.model);
  const head = c.tokens ? `${kTok(tokTotal(c.tokens))} tokens` : "Tokens unknown";
  const cost = c.cost == null ? "cost unknown" : usd(c.cost);
  return h("div", { class: "usage-row" + (c.error ? " failed" : "") },
    h("b", {}, `${c.error ? "Failed · " : ""}${head} · ${cost}`),
    h("span", {}, [c.at.slice(11), c.kind, c.course, who ? who.label : c.model, c.ms ? `${Math.round(c.ms / 1000)} s` : ""].filter(Boolean).join(" · ")),
    c.tokens ? h("span", {}, tokParts(c.tokens)) : null,
    c.error ? h("span", {}, c.error) : null);
}

async function showUsage() {
  const body = $("#usage-body");
  body.replaceChildren(h("p", { class: "waiting" }, "Loading…"));
  $("#usage-dlg").showModal();
  const u = await api("/api/usage").catch(() => null);
  if (!u) return body.replaceChildren(h("p", { class: "muted" }, "Couldn't load usage."));
  body.replaceChildren();
  if (u.runs.length > 1) body.append(usageTotal(`All runs · ${plural(u.runs.length, "run")}`, u.all));
  const earlier = u.runs.filter((r) => r.run !== u.run);
  if (earlier.length) {
    body.append(h("p", { class: "usage-label usage-head" }, "Earlier runs"));
    for (const r of earlier) {
      const list = h("div", { class: "usage-calls", hidden: true });
      const btn = h("button", { class: "usage-run", type: "button", "aria-expanded": "false", onclick: async () => {
        const open = list.hidden;
        list.hidden = !open;
        btn.setAttribute("aria-expanded", String(open));
        if (!open || list.childElementCount) return;
        list.append(h("p", { class: "waiting" }, "Loading…"));
        const got = await api(`/api/usage?run=${encodeURIComponent(r.run)}`).catch(() => null);
        list.replaceChildren(...(got ? got.calls.map(usageRow) : [h("p", { class: "muted" }, "Couldn't load that run.")]));
      } },
        h("b", {}, `${runWhen(r.run)} · ${kTok(tokTotal(r))} tokens · ${usd(r.cost)}`),
        h("span", {}, [plural(r.calls, "answer"), r.failed ? `${r.failed} failed` : ""].filter(Boolean).join(" · ") + " ›"));
      body.append(btn, list);
    }
  }
  const curList = h("div", { class: "usage-calls" },
    ...(u.calls.length ? u.calls.map(usageRow) : [h("p", { class: "muted" }, "No answers yet this run.")]));
  const curBtn = usageTotal(`This run · since ${runWhen(u.run)}`, u.this, {
    type: "button",
    "aria-expanded": "true",
    onclick: () => {
      const open = curList.hidden;
      curList.hidden = !open;
      curBtn.setAttribute("aria-expanded", String(open));
    },
  });
  body.append(curBtn, curList);
}

function showPhoneQr() {
  const qr = qrcode(0, "M"); qr.addData(APP.phoneUrl); qr.make();
  $("#qr-title").textContent = "Open on your phone";
  $("#qr-text").textContent = APP.phoneUrl.startsWith("https:")
    ? "Scan this with your phone's camera. It works on any Wi-Fi or mobile data while this computer is on. Anyone with the link can open the hub, so don't share it."
    : "Connect your phone to the same Wi-Fi, then scan this with its camera. Keep this computer on while you use it.";
  $("#qr").innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  $("#qr-url").textContent = APP.phoneUrl;
  $("#qr-wait").hidden = true;
  $("#qr-dlg").showModal();
}

// ---------- search (Ctrl K)

// Search snippets are raw transcript text; strip Markdown and the commonest LaTeX so they read cleanly.
const TEX = { Theta: "Θ", Omega: "Ω", omega: "ω", sum: "Σ", le: "≤", leq: "≤", ge: "≥", geq: "≥", cdot: "·", times: "×",
  infty: "∞", log: "log", lg: "lg", ln: "ln", sqrt: "√", ldots: "…", dots: "…", in: "∈", to: "→", rightarrow: "→", neq: "≠", approx: "≈" };
function plain(t) {
  return t.replace(/\*\*|__|`/g, "").replace(/\$\$?/g, "").replace(/\\(left|right|,|;|!|quad|qquad|displaystyle|text|mathrm|mathbf)/g, "")
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)").replace(/\\([A-Za-z]+)/g, (m, w) => TEX[w] ?? w).replace(/[{}]/g, "");
}
let searchTimer, searchSel = -1;
function openSearch() {
  $("#search").hidden = false;
  const input = $("#search-input");
  input.value = ""; $("#search-results").replaceChildren();
  input.focus();
}
function closeSearch() { $("#search").hidden = true; }
$("#search-btn").addEventListener("click", openSearch);
$("#search").addEventListener("click", (e) => { if (e.target.id === "search") closeSearch(); });
$("#search-input").addEventListener("input", (e) => {
  clearTimeout(searchTimer);
  const q = e.target.value.trim();
  searchTimer = setTimeout(async () => {
    const box = $("#search-results");
    if (q.length < 2) { box.replaceChildren(); return; }
    const hits = await api(`/api/search?q=${encodeURIComponent(q)}`).catch(() => []);
    searchSel = -1;
    // Each result: its path line, then the snippet with the match marked.
    const marked = (t) => {
      const i = t.toLowerCase().indexOf(q.toLowerCase());
      return i < 0 ? [t] : [t.slice(0, i), h("mark", {}, t.slice(i, i + q.length)), t.slice(i + q.length)];
    };
    box.replaceChildren(...(hits.length ? hits.map((x) => h("a", { href: `#c=${encodeURIComponent(x.course)}&d=${encodeURIComponent(x.deck)}&s=${x.slide}`, onclick: closeSearch },
      h("b", {}, `${x.code} · ${x.topic} · ${x.deck} s${x.slide}`), h("span", {}, ...marked(plain(x.text))))) : [h("p", {}, `Nothing matches "${q}".`)]));
  }, 160);
});
$("#search-input").addEventListener("keydown", (e) => {
  const links = $$("#search-results a");
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    searchSel = Math.max(0, Math.min(links.length - 1, searchSel + (e.key === "ArrowDown" ? 1 : -1)));
    links.forEach((a, i) => a.classList.toggle("sel", i === searchSel));
    links[searchSel]?.scrollIntoView({ block: "nearest" });
  }
  if (e.key === "Enter" && links.length) { (links[searchSel] || links[0]).click(); }
  // Escape in the box closes the search and nothing else (the page's own Escape order never sees it).
  if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); closeSearch(); }
});

// ---------- keys

document.addEventListener("keydown", (e) => {
  if (document.querySelector("dialog:modal")) return;   // a dialog is open: its keys are its own (Escape closes only it)
  const typing = e.target.closest("input, textarea, select, [contenteditable]");
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(); return; }
  if (e.key === "Escape") {
    if (!$("#search").hidden) return closeSearch();
    if (!$("#menu").hidden) return closeMenu();
    if (selAskBtn) return hideSelAsk();
    if (APP.side) return sideBack();
    if (APP.zoom) return toggleZoom();
    if (APP.text) return toggleText(false);
    if (APP.tutor === "focus" && !typing) return closePractice();
    if ($(".viewer.reading.read-ask-open") && typing) { setReadAsk(false); $("#thread")?.focus({ preventScroll: true }); return; }
    if ($(".viewer.reading") && !typing) return toggleReading();
    if (APP.navOpen && isPhone()) return toggleNav(false);
  }
  if (!typing && e.key === "[" && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); toggleNav(); return; }
  if (typing || !$(".viewer") || APP.tutor === "focus") return;
  if (e.key.toLowerCase() === "r" && !e.ctrlKey && !e.metaKey && !e.altKey && APP.tutor === "open") return toggleReading();
  if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && $("#ask-input")) {   // jump to the Ask box, modes listed
    e.preventDefault();
    if ($(".viewer.reading")) setReadAsk(true);
    const ta = $("#ask-input");
    ta.focus();
    if (!ta.value) { ta.value = "/"; ta.dispatchEvent(new Event("input")); }
    return;
  }
  if ($(".viewer.reading")) {   // the slide is hidden: arrows and Page keys scroll the chat instead
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "+" || e.key === "=") zoomReading(1);
    else if (e.key === "-" || e.key === "_") zoomReading(-1);
    else if (e.key === "0") zoomReading(0);
    else if (e.key.toLowerCase() === "w") keepPlace(() => store.set("readWide", !store.get("readWide", false)));
    return;
  }
  if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); step(1); }
  else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); step(-1); }
  else if (e.key.toLowerCase() === "t") toggleText();
  else if (e.key.toLowerCase() === "z") toggleZoom();
});

// ------------------------------------------------------------ start

(async function init() {
  window.addEventListener("hashchange", route);
  // A full page load warms the bay's lamps up once (never on a route change).
  document.body.classList.add("warming");
  setTimeout(() => document.body.classList.remove("warming"), 900);
  try {
    const m = await api("/api/models");
    APP.models = m.models;
    const saved = store.get("model", m.default);
    APP.model = m.models.some((x) => x.id === saved) ? saved : m.default;
    // Grouped by engine/provider; each option ends with its intelligence score (higher = more capable).
    const groups = new Map();
    for (const x of m.models) {
      const key = x.provider || "Models";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(x);
    }
    $("#model-pick").replaceChildren(...[...groups].map(([provider, xs]) => h("optgroup", { label: provider },
      ...xs.map((x) => h("option", { value: x.id }, `${x.label} · ${x.iq}`)))));
    $("#model-pick").value = APP.model;
  } catch { /* the server default applies */ }
  try {
    APP.phoneUrl = (await api("/api/phone")).url;
    $("#phone-item").hidden = !APP.phoneUrl;
  } catch { /* local only */ }
  route();
})();
