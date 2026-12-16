# First-Open Loading Readout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** When the app is first opened, show a "Loading…" readout under the header instead of an empty page, and make the wait shorter.

**Architecture:** The readout is static markup inside `<main id="main">` in `index.html`, so it paints before any script
runs. Every outcome of `route()` already calls `$("#main").replaceChildren(...)`, so it is removed with no new code.
`init()` fetches `/api/models` and `/api/phone` at the same time instead of one after the other.

**Tech Stack:** Vanilla JS/HTML/CSS (`static/`), Playwright e2e (`tests/e2e`).

**Spec:** `docs/superpowers/specs/2026-11-28-first-open-loading-design.md`

## Global Constraints

- The readout copy is exactly `Loading…` (a single ellipsis character, as used elsewhere in `app.js`).
- Reuse the existing `.waiting` style (lamp plus scan line, `static/style.css:535-543`). No new animation.
- Do not add a loading UI for page-to-page navigation.
- **No commits** unless the user asks (their global rule). Leave the changes in the working tree.

## Review Focus

1. Hub down on first open (`/api/home` fails): the readout must be replaced by the existing fault text, not stay
   there. Pinned in Task 1.
2. `/api/models` or `/api/phone` fails or is slow: the first page must still render, with the readout gone. Pinned in Task 2.
3. First open on a deep link (`/#c=Demo-Course`): the same readout, replaced by the course page. Pinned in Task 1.
4. Reduced motion: the scan line stays still. This is already covered by the existing rule at `static/style.css:1218`,
   so check it by eye only.
5. Phone width: the readout stays centred and inside the viewport. Check by eye at 390px wide.

---

### Task 1: Static loading readout in `#main`

**Files:**
- Modify: `static/index.html` (the `<main id="main" tabindex="-1"></main>` line)
- Modify: `static/style.css`, next to the `main { ... }` rule (around line 206)
- Modify: `docs/functional-spec/01-navigation-and-library.md`, section L: add **NAV-105** after NAV-104
- Test: `tests/e2e/specs/01-navigation/layout-errors.spec.ts`, and add NAV-105 to the header comment's ID list

**Interfaces:**
- Produces: markup `<main id="main" tabindex="-1"><div class="boot" role="status"><p class="waiting">Loading…</p></div></main>`.
  Tests find it with `#main .boot`.

- [ ] **Step 1: Add NAV-105 to the functional spec**

```markdown
**NAV-105 — Loading on first open.** Until the first page is shown, the page body shows **Loading…** (the lamp and
scan-line readout). It is replaced by the page, or by the error text if the hub can't be reached (NAV-099).
```

- [ ] **Step 2: Write the failing tests** in `layout-errors.spec.ts`. Use the `page.route` gate pattern from
  `specs/02-tutor/photos.spec.ts:81`.

```ts
test.describe('NAV-105 loading on first open', () => {
  test('NAV-105 "Loading…" shows until home arrives, then is replaced', async ({ page }) => {
    let open; const gate = new Promise((r) => (open = r));
    await page.route('**/api/home', async (route) => { await gate; await route.continue(); });
    await page.goto('/');
    await expect(page.locator('#main .boot')).toHaveText('Loading…');
    await expect(page.locator('#main .boot')).toHaveRole('status');
    open();
    await expect(page.locator('#main .courses')).toHaveCount(1);
    await expect(page.locator('#main .boot')).toHaveCount(0);
  });

  test('NAV-105 on a deep link the course page replaces it', async ({ page }) => {
    let open; const gate = new Promise((r) => (open = r));
    await page.route('**/api/course?*', async (route) => { await gate; await route.continue(); });
    await page.goto(`/#c=${DEMO}`);
    await expect(page.locator('#main .boot')).toBeVisible();
    open();
    await expect(page.locator('#main .boot')).toHaveCount(0);
    await expect(main(page)).toContainText('Start session');
  });

  test('NAV-105 NAV-099 hub unreachable on first open: the error replaces it', async ({ page }) => {
    await page.route('**/api/home', (route) => route.abort());
    await page.goto('/');
    await expect(err(page)).toHaveText("The hub isn't responding. Start it again with start.bat, then retry.");
    await expect(page.locator('#main .boot')).toHaveCount(0);
  });
});
```

- [ ] **Step 3: Run them and check they fail**

Run: `cd tests/e2e && npx playwright test specs/01-navigation/layout-errors.spec.ts -g NAV-105 --project desktop`
(If the config has no project named `desktop`, use the project names listed in `playwright.config.ts`.)
Expected: the first two tests FAIL because `#main .boot` is not found. The third may already pass.

- [ ] **Step 4: Implement**
  - `index.html`: replace the empty `<main>` with the markup in **Interfaces**.
  - `style.css`: add a `.boot` rule that fills `#main` and centres its child, using `display: grid; place-items: center;
    min-height: 100%` or similar. Inside `.boot`, set `.waiting { margin: 0; }` so the default `18px` side margins don't
    push it off centre.

- [ ] **Step 5: Run them and check they pass**

Run the Step 3 command. Expected: all 3 PASS.

- [ ] **Step 6: Check the rest of the navigation area still passes.** Some existing tests read `#main p` first, for
  example `nextLine` in `home.spec.ts`, and must not catch the readout before home renders.

Run: `cd tests/e2e && npx playwright test specs/01-navigation`
Expected: all PASS.

---

### Task 2: Fetch models and phone link at the same time

**Files:**
- Modify: `static/app.js`, `init()` at the end of the file
- Test: `tests/e2e/specs/01-navigation/layout-errors.spec.ts`, inside the NAV-105 describe block

**Interfaces:**
- Consumes: Task 1's `#main .boot`.

- [ ] **Step 1: Write the failing test.** Hold `/api/models` and check that `/api/phone` is still requested while it is
  held. That only happens when the two are fetched together. Then let models fail and check that home still renders:

```ts
test('NAV-105 models and phone link are fetched together, and a failure doesn\'t block the first page', async ({ page }) => {
  let open; const gate = new Promise((r) => (open = r));
  let phoneAsked = false;
  await page.route('**/api/models', async (route) => { await gate; await route.abort(); });
  await page.route('**/api/phone', async (route) => { phoneAsked = true; await route.continue(); });
  await page.goto('/');
  await expect.poll(() => phoneAsked).toBe(true);   // asked while models is still held
  open();
  await expect(page.locator('#main .courses')).toHaveCount(1);
  await expect(page.locator('#main .boot')).toHaveCount(0);
});
```

- [ ] **Step 2: Run it and check it fails**

Run: `cd tests/e2e && npx playwright test specs/01-navigation/layout-errors.spec.ts -g "fetched together"`
Expected: FAIL. The poll times out because phone is only asked for after models settles.

- [ ] **Step 3: Implement.** In `init()`, start both requests together, for example
  `const [m, ph] = await Promise.allSettled([api("/api/models"), api("/api/phone")])`. Keep the existing handling for
  each result: build the model picker when `m` succeeded, and set `APP.phoneUrl` and `#phone-item` when `ph` succeeded.
  A rejection is ignored, as the current `catch` blocks do. `route()` still runs after both have settled.

- [ ] **Step 4: Run it and check it passes**, then run the full suite.

Run: `cd tests/e2e && npx playwright test specs/01-navigation/layout-errors.spec.ts -g NAV-105`, then
`cd tests/e2e && npx playwright test`
Expected: all PASS.

- [ ] **Step 5: Check by eye** (Review Focus 4 and 5). Start the hub, open it with DevTools network throttling set to
  "Slow 3G", and check that the readout is centred. Repeat at 390px wide and with reduced motion turned on.
