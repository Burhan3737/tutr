# First-open loading readout — design

## Intent
The first time the app opens, the area under the header is empty until the home page arrives, so it looks broken.
Show that it is loading. Moving between pages is fine and is not part of this.

## Why it is blank today
`#main` is empty in `static/index.html`. `init()` at the end of `static/app.js` runs these one after another:
the scripts load, then `/api/models`, then `/api/phone`, and only after that `route()`, which waits for `/api/home`
before it fills `#main`.

## Goals
- A loading readout is visible in `#main` from the very first paint, before any script runs.
- It goes away when the first page is drawn, or when the existing fault readout replaces it if the hub is down.
- The blank wait is shorter.

## Non-goals
- A loading bar or placeholders for page-to-page navigation (that works fine already).
- A full-screen splash.

## Approaches
- **Static readout in `index.html` (chosen).** It needs no script, so it shows on the first paint. Every outcome of
  `route()` already does `#main.replaceChildren(...)`, so it gets removed with no new code.
- Readout injected by `app.js` at startup. Rejected: it only shows after the vendor scripts and the large `app.js`
  have downloaded and parsed, so the blank gap stays.
- Full-screen splash or per-page placeholders. Rejected: heavier than this problem needs.

## Design
1. `static/index.html`: `<main id="main">` starts with a centred `.boot` wrapper holding
   `<p class="waiting">Loading…</p>`, which reuses the existing lamp and scan-line style. It has `role="status"` so a
   screen reader announces it.
2. `static/style.css`: a small `.boot` rule that centres the readout in `#main`. Reduced motion is already handled,
   because the existing `prefers-reduced-motion` rule stops the `.waiting` scan.
3. `static/app.js` `init()`: fetch `/api/models` and `/api/phone` at the same time instead of one after the other.
   `route()` still runs after both have settled, so nothing that reads `APP.model` changes behaviour.
4. An end-to-end test (Playwright, under `tests/e2e/specs/`): hold `/api/home` back, check that the readout is
   visible, release the request, and check that the readout is gone and the home page is shown.

## Left to the builder
The exact centring offsets, and where the test file goes in the existing e2e layout.
