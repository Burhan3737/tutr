// SEGNO's score: the plan engraved on home (one deck an evening, up to each exam) and tonight's programme, computed
// in the browser from /api/home. A suggestion only: nothing is stored, and it is recomputed on every visit.
"use strict";

const Score = (() => {
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const MONS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  // "2026-11-24" → "Tue 24 Nov"; approximate dates as "~24 Nov".
  function fmtDate(isoDate, approx = false) {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(isoDate || "");
    if (!m) return "";
    const d = new Date(+m[1], +m[2] - 1, +m[3], 12);
    return approx ? `~${d.getDate()} ${MONS[d.getMonth()]}` : `${DAYS[d.getDay()]} ${d.getDate()} ${MONS[d.getMonth()]}`;
  }
  // classic's whenText, kept here so the score says the same words as the next-test line
  function whenText(a) {
    if (!a) return "";
    if (a.days == null) return a.date_text || "";
    const d = a.days === 0 ? "today" : a.days === 1 ? "tomorrow" : `${a.days} days`;
    return (a.approx ? "~" : "") + (a.days <= 1 ? d : `in ${d}`);
  }
  // lecture order: week, then each deck's order
  const lectureDecks = (c) => c.topics.flatMap((t) => t.decks).slice().sort((a, b) => a.week - b.week || (a.order ?? 0) - (b.order ?? 0));
  // the work left before the course's next test: decks in its weeks not read yet, the resume deck first
  function workLeft(c) {
    const nx = c.next;
    const inScope = (d) => !nx || !Array.isArray(nx.weeks) || (d.week >= nx.weeks[0] && d.week <= nx.weeks[1]);
    const left = lectureDecks(c).filter((d) => inScope(d) && (d.state === "new" || d.state === "started"));
    const res = c.resume && left.find((d) => d.tag === c.resume.deck);
    return res ? [res, ...left.filter((d) => d !== res)] : left;
  }

  // Per course (in the order given): { id, decks, days, undated, noTest, reviews, plan: [{bar, tag, current}], run,
  // exam, when, date, lead }
  function planCourses(home) {
    const out = new Map();
    const courses = home.courses || [];
    const lead = home.suggested || (courses[0] && courses[0].id);
    for (const c of courses) {
      const nx = c.next;
      out.set(c.id, {
        id: c.id, decks: c.topics.flatMap((t) => t.decks).filter((d) => d.slides > 1).length,
        days: nx && nx.days != null ? nx.days : null, undated: !!nx && nx.days == null, noTest: !nx,
        reviews: (c.reviews && c.reviews.count) || 0, plan: [], run: null, lead: c.id === lead,
        exam: nx ? nx.name : "", when: whenText(nx),
        date: nx ? (nx.days == null ? "" : fmtDate(nx.date, nx.approx)) + (nx.assumed ? " · scope assumed" : "") : "",
      });
    }
    // dated courses, soonest first: each starts its plan after the previous course's exam, if there is room
    const dated = courses.filter((c) => c.next && c.next.days != null).sort((a, b) => a.next.days - b.next.days);
    let prev = 0;
    dated.forEach((c, i) => {
      const p = out.get(c.id), days = Math.max(1, c.next.days), left = workLeft(c), n = left.length;
      const start = i === 0 ? 1 : Math.max(1, Math.min(prev + 1, Math.max(1, days - n + 1)));
      const evenings = Math.max(1, days - start + 1), per = Math.max(1, Math.ceil(n / evenings));
      left.forEach((d, j) => {
        const b = Math.min(days, start + Math.floor(j / per));
        p.plan.push({ bar: b, tag: d.tag, current: b === 1 && !!c.resume && c.resume.deck === d.tag });
      });
      if (days >= 3 && !p.plan.some((q) => q.bar === days)) p.run = days;
      prev = Math.max(prev, days);
    });
    // undated tests and courses with none: the resume deck tonight if it's the suggested course, the rest after
    for (const c of courses) {
      if (c.next && c.next.days != null) continue;
      const p = out.get(c.id), left = workLeft(c);
      left.forEach((d, j) => {
        const tonight = j === 0 && p.lead && c.resume && c.resume.deck === d.tag;
        if (p.noTest && !tonight) return;          // no test: nothing is planned beyond tonight
        p.plan.push({ bar: tonight ? 1 : 2, tag: d.tag, current: !!tonight });
      });
    }
    return courses.map((c) => out.get(c.id));
  }

  const MIN_PER_SLIDE = 1.5;
  // Tonight's programme for the suggested course: five movements and their durations (minutes).
  function programme(c, plan, session) {
    const res = c.resume;
    const deck = res && lectureDecks(c).concat(c.practice || []).find((d) => d.tag === res.deck);
    const others = (plan ? plan.plan : []).filter((p) => p.bar === 1 && (!res || p.tag !== res.deck));
    const otherSlides = others.reduce((n, p) => n + ((lectureDecks(c).find((d) => d.tag === p.tag) || {}).slides || 0), 0);
    const resumeSlides = deck ? Math.max(1, deck.slides - res.slide + 1) : 0;
    const newMin = Math.round((resumeSlides + otherSlides) * MIN_PER_SLIDE);
    const r = c.reviews || { count: 0, minutes: 0 };
    let what2 = res ? `${res.deck} from slide ${res.slide}` : "nothing new";
    if (others.length) what2 += `, then ${others.map((p) => p.tag).join(", ")}`;
    const rows = [
      { n: "I", name: "Review", what: r.count ? `${r.count} quick review${r.count === 1 ? "" : "s"}` : "nothing due", min: r.count ? r.minutes : 0, dur: r.count ? `${r.minutes}′` : "—" },
      { n: "II", name: "New slides", what: what2, min: newMin, dur: newMin ? `ca. ${newMin}′` : "—" },
      { n: "III", name: "Practise", what: "three études", min: 12, dur: "ca. 12′" },
      { n: "IV", name: "Mixed", what: `one étude across ${c.next ? c.next.name : "your topics"}`, min: 5, dur: "ca. 5′" },
      { n: "V", name: "Note", what: "one line to remember", min: 1, dur: "1′" },
    ];
    const step = session && session.course === c.id ? session.step : -1;
    rows.forEach((row, i) => { row.state = step < 0 ? "" : i < step ? "done" : i === step ? "now" : ""; });
    return { rows, total: rows.reduce((t, x) => t + x.min, 0) };
  }

  return { fmtDate, whenText, planCourses, programme, workLeft, lectureDecks };
})();
