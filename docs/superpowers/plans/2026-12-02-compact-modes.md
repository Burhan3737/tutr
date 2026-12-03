# Compact tutor modes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show the mode grid only on an empty chat; afterwards reach the modes from a ✦ Modes button on the Ask line.

**Architecture:** One `QUICK_ACTIONS` list in `static/app.js` feeds both the grid (`.panel-actions`) and a new popover (`.modes-pop`) built inside `composeBox`. The grid hides with pure CSS (`.panel:has(#thread .msg-q) .panel-actions { display: none }`), so every path that adds a question (typed, slash, remote device, seeded chat, New chat) is covered without JS bookkeeping.

**Tech Stack:** vanilla JS (`static/app.js`), CSS (`static/style.css`), Playwright e2e (`tests/e2e`).

**Spec:** `docs/superpowers/specs/2026-12-02-compact-modes-design.md`

## Global Constraints

- Mode labels, tooltips and actions are exactly today's nine (Big picture … Cheat sheet).
- The ✦ is a button only in the open panel's Ask line; the closed ask bar's ✦ stays decorative.
- `/` slash menu, end-of-answer buttons and Text / Voice switch are unchanged.
- No new dependencies.

## Review Focus

1. Changing This slide / Whole deck inside the popover redraws the panel (`renderTutor`) — the popover must come back open with the new scope checked, not vanish.
2. Keys pressed while focus is in the popover (arrows, `r`, `/`) must not move the slide / toggle reading view; Esc closes only the popover.
3. New chat empties the thread → grid must reappear.
4. A chat opened from disk (seeded / another device) with messages → grid hidden on first render.
5. Phone layout: the one-row strip hides the same way; the popover fits the panel width.

---

### Task 1: Modes popover + grid hides once the chat has a question

**Files:**
- Modify: `static/app.js` (`renderTutor` ~1228-1250, `scopeSwitch` ~1413, `composeBox` ~1759-1824)
- Modify: `static/style.css` (§11 near `.panel-actions` ~461, opline ~649, phone block ~1134)
- Modify: `tests/e2e/specs/02-tutor/helpers.ts` (`action`, `scope`, new `openModes`)
- Modify: every `await action(page, X).click()` call site → `await action(page, X)` (02-tutor: chats, memory-model, panel, photos, streaming specs)
- Modify: `tests/e2e/specs/02-tutor/panel.spec.ts` TUT-006 (open modes before reading the switch mid-chat); `tests/e2e/specs/04-voice/dictation.spec.ts:137,391` use the `scope` helper semantics (open modes if grid hidden)
- Test: `tests/e2e/specs/02-tutor/panel.spec.ts` new describe `compact modes`

**Interfaces:**
- Produces (app): `const QUICK_ACTIONS = [{ label, run: () => void, title? }]` (nine entries, today's order); `quickKey(a)` → the grid `.key` button; `MODES_REOPEN` flag consumed by `composeBox`.
- `composeBox(placeholder, onSend, { modes = false } = {})` — `modes: true` turns ✦ into `button.mark.modes-btn` (`aria-label="Modes"`, `aria-haspopup="dialog"`, `aria-expanded`) controlling `div.modes-pop.pop` (`role="dialog"`, `aria-label="Modes"`, `hidden`) containing `scopeSwitch()` and the nine buttons.
- Produces (tests): `openModes(page)` — clicks Modes if `.panel-actions` isn't visible; `action(page, name): Promise<void>` — clicks the grid button if visible, otherwise via the popover; `scope(page, which)` — same fallback, then Esc if it opened the popover.

- [ ] **Step 1: Write failing tests** in `panel.spec.ts`, describe `compact modes`:
  - `TUT-033 the mode grid shows on an empty chat and hides once a question is asked; New chat brings it back` — `.panel-actions` visible; `askAndSettle('Q')`; `.panel-actions` hidden; click New chat; visible again.
  - `TUT-033 a chat opened with messages starts with the grid hidden` — seed `chatFile`+`hubState`; open panel; `.panel-actions` hidden; Modes button visible.
  - `TUT-034 ✦ Modes lists the scope switch and the nine modes; choosing one runs it and closes` — after one answer, click `Modes`; dialog "Modes" visible, contains radiogroup "Work on" and the nine labels; click "Quiz prep"; dialog hidden; `settled(page, 2)`; `qText(1)` contains "Quiz prep"; one `^chat:quiz$` call.
  - `TUT-034 the scope switch inside Modes keeps it open; Esc and a click outside close it` — open Modes; click Whole deck; dialog still visible, Whole deck `aria-checked=true`, `#tutor-where` ends "· whole deck"; press ArrowRight → slide counter unchanged; Escape → dialog hidden, ask box focused; reopen, click `#thread` → hidden.
- [ ] **Step 2: Run** `npx playwright test specs/02-tutor/panel.spec.ts -g "TUT-03[34]" --project desktop` from `tests/e2e` → FAIL (no Modes button).
- [ ] **Step 3: Implement in app.js**: `QUICK_ACTIONS` from the existing `act(...)` lines; grid maps it; `scopeSwitch` click sets `MODES_REOPEN = !!e.currentTarget.closest('.modes-pop')` before `renderTutor()`; `composeBox` builds the button + popover when `modes`, opens it on creation when `MODES_REOPEN` (then clears it, focuses the checked radio); popover keydown: `stopPropagation()` always, Escape closes + focuses textarea; outside `pointerdown` (document listener added on open, removed on close) closes; choosing an action closes then runs. `renderTutor` passes `{ modes: true }`.
- [ ] **Step 4: Implement CSS**: `.panel:has(#thread .msg-q) .panel-actions { display: none; }`; `.modes-btn` styled like `.mark` but as a 28px round button with hover/focus ring; `.modes-pop` positioned like `.slash-menu` (absolute, `bottom: calc(100% + 8px)`, left/right 0, z 20, padding 10px) with `.links` as the same 3-column grid (2 columns under the existing narrow breakpoint, 2 columns on phone).
- [ ] **Step 5: Update helpers + call sites** (sed `action\(page, (.+?)\)\.click\(\)` → `action(page, $1)`), TUT-006 and dictation tests per Files.
- [ ] **Step 6: Run** `npx playwright test specs/02-tutor specs/04-voice/dictation.spec.ts specs/01-navigation/menu.spec.ts specs/03-practice` → all PASS (desktop + mobile).
- [ ] **Step 7: Commit** (only when the user asks).

### Task 2: Docs

**Files:** `docs/functional-spec/02-tutor-and-chats.md` (TUT-006, TUT-007, new TUT-033/034), `docs/design/DESIGN.md` (`.panel-actions` notes ~354).

- [ ] **Step 1:** TUT-006: switch sits above the action buttons on an empty chat, and at the top of the Modes popover. TUT-007: the grid shows only while the chat is empty. Add TUT-033 (grid hides/returns) and TUT-034 (✦ Modes popover behaviour: contents, choosing, scope keeps it open, Esc/outside close, keys don't reach the slide).
- [ ] **Step 2:** DESIGN.md: note the `:has` rule and `.modes-pop`.
