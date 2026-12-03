# Compact tutor modes — design

Date: 2026-12-02 · Size: small change

## Why

The tutor panel's mode block (This slide / Whole deck switch + 3×3 grid of nine
modes, `static/app.js` `renderTutor`, `.panel-actions`) is ~155px tall — about a
fifth of the chat area — and stays for the whole conversation. Once a chat is
going, that space is better spent on the answers.

## Approaches considered

1. **One-row scrolling strip on desktop too** (as phones already do). Saves ~110px,
   smallest change, but most modes are off-screen and less discoverable.
2. **Grid only while the chat is empty, then a ✦ Modes button on the Ask line.**
   Frees all ~155px for the rest of the chat; the empty chat still shows every
   mode up front. **Chosen.**
3. **Collapsible header with a ▾ toggle.** Flexible, but adds a control and starts
   out taking the space.

## Design

- **Empty chat** (no messages and nothing streaming): the mode block shows exactly
  as today, at the top of the panel. No visual change for a fresh chat.
- **Chat has messages (or a turn in progress):** the mode block is hidden.
- **The ✦ on the Ask line becomes a button** ("Modes", `aria-haspopup`). In the open
  panel it is always clickable; it opens a popover above the Ask line containing:
  - the This slide / Whole deck switch (same `scopeSwitch()`, same stored scope), and
  - the same nine modes as the grid, same labels, same tooltips, same actions.
  Choosing a mode closes the popover and runs it exactly as the grid button does.
  Esc, a click outside, or choosing closes it; focus returns to the Ask box.
- The `/` slash menu is unchanged.
- **Phone:** same rule — the one-row strip shows only on an empty chat; after that
  the ✦ button opens the popover (sized to the panel width).
- One definition of the mode list feeds both the grid and the popover, so they
  can't drift apart.

## Non-goals

- Moving the Text / Voice switch (offered separately; not part of this change).
- Making ✦ a button in the closed ask bar under the slide — it stays decorative there.
- Changing the slash commands, mode behaviour, or the end-of-answer buttons
  (Try one, Go deeper, End the grill…).

## Left to the builder

- Popover markup/CSS, reusing the existing `.pop` / `.more-pop` styling.
- Updating the e2e `action()` helper (`tests/e2e/specs/02-tutor/helpers.ts`) so tests
  that click a mode mid-chat go through the ✦ popover, plus new tests for
  hide-after-first-question and the popover.
- Updating the `.panel-actions` notes in `docs/design/DESIGN.md`.
