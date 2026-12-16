/**
 * 02 · Running visualizations (docs/functional-spec/02-tutor-and-chats.md: DRW-009…DRW-014, REN-007 for [#@k]).
 * An ```anim block: a baseline drawing per scene, then small changes per step, each with a caption. The model double
 * returns the Markdown; the tests check what the page makes of it.
 */
import { test, expect } from '../../fixtures/hub';
import type { Page } from '@playwright/test';

import { DFS, DFS_BODY } from './anim-fixture';

async function onPage(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => typeof (window as any).parseAnim === 'function');
}

test.describe('Running visualizations: the block', () => {
  test('DRW-009 parseAnim reads scenes, baselines, start, step and state lines', async ({ page }) => {
    await onPage(page);
    const r = await page.evaluate((src) => {
      const p = (window as any).parseAnim(src);
      return { p, n: (window as any).animSteps(p).length };
    }, DFS_BODY);
    expect(r.p.errors).toEqual([]);
    expect(r.p.title).toBe('DFS from A');
    expect(r.p.key).toEqual([{ state: 'visited', meaning: 'on the stack' }, { state: 'done', meaning: 'finished' }]);
    expect(r.p.scenes.map((s: any) => s.kind)).toEqual(['svg', 'mermaid']);
    expect(r.p.scenes[0].name).toBe('The graph');
    expect(r.p.scenes[0].caption).toBe('Every node starts unvisited.');
    expect(r.p.scenes[0].start).toEqual([{ op: 'hide', id: 'note' }]);
    expect(r.p.scenes[0].steps).toHaveLength(4);
    expect(r.p.scenes[0].steps.map((s: any) => s.reset)).toEqual([false, false, false, true]);
    expect(r.p.scenes[0].steps[0].changes).toEqual([{ op: 'state', id: 'a', value: 'visited' }, { op: 'text', id: 'a', value: '1/–' }]);
    expect(r.p.scenes[1].base.trim()).toBe('flowchart LR\n  A --> B');
    expect(r.n).toBe(7);
  });

  test('DRW-009 frameAt accumulates changes and a state line resets', async ({ page }) => {
    await onPage(page);
    const f = await page.evaluate((src) => {
      const w = window as any, p = w.parseAnim(src);
      const plain = (fr: any) => ({ scene: fr.scene, parts: Object.fromEntries(fr.parts), lit: [...fr.lit].sort() });
      return [0, 1, 3, 4, 5, 6, 7].map((k) => plain(w.frameAt(p, k)));
    }, DFS_BODY);
    const [k0, k1, k3, k4, k5, k6, k7] = f;
    expect(k0).toEqual({ scene: 0, parts: { note: { hidden: true } }, lit: [] });
    expect(k1).toEqual(k0);                                         // the scene's caption step: the baseline
    expect(k3.parts.ab).toEqual({ state: 'visited' });
    expect(k3.lit).toEqual(['ab', 'b']);
    expect(k4.parts.b).toEqual({ state: 'done', text: '2/3' });
    expect(k4.lit).toEqual(['b']);
    expect(k5.parts.ab).toBeUndefined();                            // reset by the state line
    expect(k5.parts.note).toEqual({ hidden: false });
    expect(k5.parts.a).toEqual({ state: 'done', text: '1/4' });
    expect(k6).toEqual({ scene: 1, parts: {}, lit: [] });
    expect(k7).toEqual({ scene: 1, parts: { A: { state: 'visited' } }, lit: ['A'] });
  });

  test('DRW-009 a state line keeps the parts earlier steps showed; it resets colours and text only', async ({ page }) => {
    // A build-up animation: start: hides the parts, steps reveal them, a state: line restates the colours. The
    // revealed parts stay; colours and text go back to the baseline (with start:'s own colours and text).
    await onPage(page);
    const src = [
      'scene: Build | Start empty.',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle id="u" cx="20" cy="20" r="5"/>' +
        '<circle id="v" cx="60" cy="20" r="5"/><line id="e" x1="20" y1="20" x2="60" y2="20"/>' +
        '<text id="t" x="10" y="90">–</text><text id="w" x="50" y="90">–</text></svg>',
      'start: -u; -v; -e; -w; t.text="k = 2"',
      'step: +u; +v | Two vertices.',
      'step: +e; e=bad; t.text="k = 3"; u=good | Join them.',
      'step: +w | A note.',
      'state: -w; v=good | Restate: only v picked.',
    ].join('\n');
    const f = await page.evaluate((s) => {
      const w = window as any, p = w.parseAnim(s);
      return { errors: p.errors, k5: (({ parts, lit }: any) => ({ parts: Object.fromEntries(parts), lit: [...lit].sort() }))(w.frameAt(p, 5)) };
    }, src);
    expect(f.errors).toEqual([]);
    expect(f.k5.parts).toEqual({
      u: { hidden: false },                     // shown by step 1, kept; its colour reset
      v: { hidden: false, state: 'good' },      // kept, coloured by the state line
      e: { hidden: false },                     // shown by step 2, kept; its colour reset
      t: { text: 'k = 2' },                     // back to start:'s text
      w: { hidden: true },                      // hidden explicitly by the state line
    });
    expect(f.k5.lit).toEqual(['v', 'w']);
  });

  test('DRW-013 a bad change is reported and left out; its step and caption stay', async ({ page }) => {
    await onPage(page);
    const src = DFS_BODY.replace('step: b=done', 'step: a=purple | x1\nstep: zz | x2\nstep: a.text="open | x3\nstep: b=done');
    const p = await page.evaluate((s) => (window as any).parseAnim(s.replace('b.text="2/3" | B is', 'b.text="2/3"; b=current | B is')), src);
    expect(p.errors).toHaveLength(4);
    expect(p.scenes[0].steps).toHaveLength(7);                      // (so later steps keep their numbers)
    expect(p.scenes[0].steps.slice(2, 5).map((st: any) => [st.changes, st.caption])).toEqual([[[], 'x1'], [[], 'x2'], [[], 'x3']]);
    expect(p.scenes[0].steps[5].changes).toEqual([{ op: 'state', id: 'b', value: 'done' }, { op: 'text', id: 'b', value: '2/3' }]);
    expect(p.scenes[0].steps[5].caption).toBe('B is finished at 3.');
  });

  test('DRW-013 a bad change in a state: line keeps the rest of the restatement', async ({ page }) => {
    await onPage(page);
    const f = await page.evaluate((src) => {
      const w = window as any, p = w.parseAnim(src);
      return { errors: p.errors.length, a: w.frameAt(p, 5).parts.get('a') };
    }, DFS_BODY.replace('state: a=done;', 'state: a=done; a=current;'));
    expect(f.errors).toBe(1);
    expect(f.a).toEqual({ state: 'done', text: '1/4' });
  });

  test('DRW-013 a block with no scene parses to nothing, with an error', async ({ page }) => {
    await onPage(page);
    const p = await page.evaluate(() => (window as any).parseAnim('title: x\nstep: a=done | y'));
    expect(p.scenes).toHaveLength(0);
    expect(p.errors.length).toBeGreaterThanOrEqual(1);
  });
});

// ---------------------------------------------------------------- the player

import { answers, openPanel, openTutor, ask, settled, askAndSettle, rule, clipboard, stubPrint, panel, scope } from './helpers';
import type { Hub } from '../../fixtures/hub';

export const player = (page: Page, i = 0) => page.locator('#thread .anim-box').nth(i);       // locator: markup hook
export const counter = (page: Page, i = 0) => player(page, i).locator('.anim-count');        // locator: markup hook
export const caption = (page: Page, i = 0) => player(page, i).locator('.anim-cap');          // locator: markup hook
export const scenes = (page: Page, i = 0) => player(page, i).locator('.anim-scene');         // locator: markup hook
export const ctl = (page: Page, name: string, i = 0) => player(page, i).getByRole('button', { name, exact: true });
export const slider = (page: Page, i = 0) => player(page, i).getByRole('slider', { name: 'Step' });

/** Ask once (reduced motion: no auto-play) and wait for the scripted answer to be finished. */
export async function animAnswer(page: Page, hub: Hub, text: string) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await hub.script([rule('^chat:ask$', { text })]);
  await openPanel(page);
  await ask(page, 'Show me');
  await settled(page);
  return answers(page).first();
}

test.describe('Running visualizations: the player', () => {
  test('DRW-010 an anim block shows a player resting on its final frame', async ({ page, hub }) => {
    await animAnswer(page, hub, `Here it runs.\n\n${DFS}\n\nThat is DFS.`);
    await expect(counter(page)).toHaveText('Step 7 / 7');
    await expect(caption(page)).toHaveText('A finished last, so it comes first.');
    await expect(player(page).locator('.anim-title')).toHaveText('DFS from A');
    await expect(player(page).locator('.anim-key')).toContainText('on the stack');
    await expect(scenes(page).nth(1)).toBeVisible();
    await expect(scenes(page).nth(0)).toBeHidden();
    await expect(player(page)).not.toContainText('scene:');
  });

  test('DRW-010 step back / forward / the slider change the frame and caption', async ({ page, hub }) => {
    await animAnswer(page, hub, DFS);
    await ctl(page, 'Step back').click();
    await expect(counter(page)).toHaveText('Step 6 / 7');
    await expect(caption(page)).toHaveText('Now list the nodes by finish time.');
    await ctl(page, 'Step back').click();
    await expect(counter(page)).toHaveText('Step 5 / 7');
    await expect(scenes(page).nth(0)).toBeVisible();
    const b = scenes(page).nth(0).locator('[id$="-b"]');
    await expect(b).toHaveClass(/anim-s-done/);
    await expect(b.locator('text')).toHaveText('2/3');
    await expect(scenes(page).nth(0).locator('[id$="-ab"]')).not.toHaveClass(/anim-s-/);    // reset by the state line
    await slider(page).fill('3');
    await expect(counter(page)).toHaveText('Step 3 / 7');
    await expect(caption(page)).toHaveText('Go to B: discovered at 2.');
    await expect(b).toHaveClass(/anim-on/);
    await expect(b).toHaveClass(/anim-s-visited/);
    await expect(scenes(page).nth(0).locator('[id$="-note"]')).toHaveClass(/anim-hide/);
    await ctl(page, 'Step forward').click();
    await expect(counter(page)).toHaveText('Step 4 / 7');
  });

  test('DRW-010 Play runs to the end and stops', async ({ page, hub }) => {
    await animAnswer(page, hub, DFS);
    await slider(page).fill('5');
    await ctl(page, 'Play').click();
    await expect(ctl(page, 'Pause')).toBeVisible();
    await expect(counter(page)).toHaveText('Step 6 / 7', { timeout: 6000 });
    await expect(counter(page)).toHaveText('Step 7 / 7', { timeout: 6000 });
    await expect(ctl(page, 'Play')).toBeVisible({ timeout: 6000 });
  });

  test('DRW-010 Play from the final frame starts again from the beginning', async ({ page, hub }) => {
    await animAnswer(page, hub, DFS);
    await ctl(page, 'Play').click();
    await expect(counter(page)).toHaveText(/Step [12] \/ 7/);
    await ctl(page, 'Pause').click();
  });

  test('DRW-010 a mermaid scene gets its state once drawn', async ({ page, hub }) => {
    await animAnswer(page, hub, DFS);
    await expect(scenes(page).nth(1).locator('g.node[id^="flowchart-A-"]')).toHaveClass(/anim-s-visited/);
    await expect(scenes(page).nth(1).locator('g.node[id^="flowchart-B-"]')).not.toHaveClass(/anim-s-/);
  });

  test('DRW-010 arrow keys in the player step it, not the slides', async ({ page, hub }) => {
    await animAnswer(page, hub, DFS);
    const slide = await page.locator('#counter').innerText();     // locator: markup hook (slide counter)
    await ctl(page, 'Step back').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(counter(page)).toHaveText('Step 6 / 7');
    await page.keyboard.press('ArrowRight');
    await expect(counter(page)).toHaveText('Step 7 / 7');
    await expect(page.locator('#counter')).toHaveText(slide);
  });

  test('DRW-010 a block with no steps is a still drawing, without controls', async ({ page, hub }) => {
    await animAnswer(page, hub, DFS.split('\n').filter((l) => !/^(step|state|start):/.test(l)).join('\n'));
    await expect(player(page).locator('svg').first()).toBeVisible();
    await expect(ctl(page, 'Play')).toHaveCount(0);
  });

  test('DRW-013 an unknown part is skipped and logged; the rest plays', async ({ page, hub }) => {
    const logged = page.waitForRequest((r) => r.url().includes('/api/client-log') && r.postDataJSON()?.kind === 'anim');
    await animAnswer(page, hub, DFS.replace('step: b=done; b.text="2/3"', 'step: zz=done; b=done; b.text="2/3"'));
    expect((await logged).postDataJSON().error).toContain('zz');
    await slider(page).fill('4');
    await expect(scenes(page).nth(0).locator('[id$="-b"]')).toHaveClass(/anim-s-done/);
  });

  test('DRW-013 a block with no drawable scene shows a note and its source', async ({ page, hub }) => {
    await animAnswer(page, hub, '```anim\ntitle: x\nstep: a=done | y\n```');
    await expect(answers(page).first()).toContainText("Couldn't draw this animation; here is its source.");
    await expect(answers(page).first().locator('pre')).toContainText('step: a=done');
  });

  test('DRW-010 a reloaded chat shows the final frame', async ({ page, hub }) => {
    await animAnswer(page, hub, DFS);
    await ctl(page, 'Step back').click();
    await page.reload();
    await openTutor(page);
    await expect(counter(page)).toHaveText('Step 7 / 7');
    await ctl(page, 'Step back').click();
    await expect(counter(page)).toHaveText('Step 6 / 7');
  });
});

// ---------------------------------------------------------------- live answers

test.describe('Running visualizations: live answers', () => {
  const lines = DFS.split('\n');
  const streamed = ['Intro text.\n\n' + lines.slice(0, 5).join('\n') + '\n', ...lines.slice(5).map((l) => l + '\n'), '\nAfter the animation.'];

  test('DRW-011 while the block streams no source shows; it plays once to the end', async ({ page, hub }) => {
    await hub.script([rule('^chat:ask$', { text: streamed.join(''), chunks: streamed, chunk_delay_ms: 400 })]);
    await openPanel(page);
    await ask(page, 'Show me');
    await expect(page.locator('#thread .ans.live')).toContainText('Intro text.');       // locator: markup hook
    for (let i = 0; i < 4; i++) {          // a snapshot each time (not.toContainText would wait for it to go)
      const shown = await page.locator('#thread').innerText();
      expect(shown).not.toContain('scene:');
      expect(shown).not.toContain('step:');
      await page.waitForTimeout(300);
    }
    await expect(counter(page)).toHaveText(/Step [1-6] \/ 7/, { timeout: 15_000 });
    await expect(counter(page)).toHaveText('Step 7 / 7', { timeout: 40_000 });
    await expect(ctl(page, 'Play')).toBeVisible();
  });

  test('DRW-011 with reduced motion it does not auto-play', async ({ page, hub }) => {
    await animAnswer(page, hub, `Intro.\n\n${DFS}`);
    await expect(counter(page)).toHaveText('Step 7 / 7');
    await page.waitForTimeout(1500);
    await expect(counter(page)).toHaveText('Step 7 / 7');
  });

  test('DRW-011 a redraw while playing leaves a working player', async ({ page, hub }) => {
    // (streamed: an answer that arrives whole, before its first paint, goes up as it is, like the pen, without playing)
    await hub.script([rule('^chat:ask$', { text: streamed.join(''), chunks: streamed, chunk_delay_ms: 60 })]);
    await openPanel(page);
    await ask(page, 'Show me');
    await settled(page);
    await expect(ctl(page, 'Pause')).toBeVisible();
    await answers(page).first().evaluate((el: any) => { el.__old = true; });
    await scope(page, 'Whole deck');                                              // redraws the chat
    await expect.poll(() => answers(page).first().evaluate((el: any) => !el.__old)).toBe(true);
    await expect(counter(page)).toHaveText('Step 7 / 7');          // (the new player rests on its last step)
    await ctl(page, 'Step back').click();
    await expect(counter(page)).toHaveText('Step 6 / 7');
    await ctl(page, 'Play').click();
    await expect(counter(page)).toHaveText('Step 7 / 7', { timeout: 8000 });
  });
});

// ---------------------------------------------------------------- pointing at a step

test.describe('Running visualizations: step cues', () => {
  test('REN-007 [#@k] is never shown or copied', async ({ page, hub }) => {
    const a = await animAnswer(page, hub, `${DFS}

Look at the second step [#@2].`);
    await expect(a).toContainText('Look at the second step.');
    await expect(a).not.toContainText('[#@');
    await a.getByRole('button', { name: 'Copy', exact: true }).click();
    const text = await clipboard(page);
    expect(text).toContain('Look at the second step.');
    expect(text).not.toContain('[#@');
  });

  test('DRW-012 tapping a paragraph with [#@k] jumps the player to step k', async ({ page, hub }) => {
    const a = await animAnswer(page, hub, `${DFS}

Look at the second step [#@2].`);
    await a.getByText('Look at the second step').click();
    await expect(counter(page)).toHaveText('Step 2 / 7');
  });

  test("DRW-012 a follow-up's [#@k] moves the earlier answer's animation", async ({ page, hub }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await hub.script([rule('^chat:ask$', { text: DFS }, { times: 1 }), rule('^chat:ask$', { text: 'B finishes at step four [#@4].' })]);
    await openPanel(page);
    await askAndSettle(page, 'Show me');
    await askAndSettle(page, 'When does B finish?', 2);
    await answers(page).nth(1).getByText('B finishes at step four').click();
    await expect(counter(page)).toHaveText('Step 4 / 7');
  });

  test("DRW-012 with two animations, [#@k] moves the answer's last one", async ({ page, hub }) => {
    await animAnswer(page, hub, `${DFS}

${DFS}

See step three [#@3].`);
    await answers(page).first().getByText('See step three').click();
    await expect(counter(page, 1)).toHaveText('Step 3 / 7');
    await expect(counter(page, 0)).toHaveText('Step 7 / 7');
  });
});

// ---------------------------------------------------------------- print

test.describe('Running visualizations: print', () => {
  test("DRW-014 Print shows each scene's final frame with its captions", async ({ page, hub }) => {
    await stubPrint(page);
    await animAnswer(page, hub, `Here it runs.

${DFS}`);
    await panel(page).getByRole('button', { name: 'Print', exact: true }).click();
    await expect.poll(() => page.evaluate(() => (window as any).__printed)).toBe(1);
    const root = page.locator('#print-root');                                   // locator: markup hook
    const sc = root.locator('.anim-print');                                     // locator: markup hook
    await expect(sc).toHaveCount(2);
    await expect(sc.nth(1).locator('svg')).toBeAttached();                    // (the print view is shown only when printing)
    await expect(sc.nth(0).locator('[id$="-b"]')).toHaveClass(/anim-s-done/);
    await expect(sc.nth(0).locator('ol > li')).toHaveText(['Every node starts unvisited.', 'Start at A: discovered at 1.',
      'Go to B: discovered at 2.', 'B is finished at 3.', 'All done: A finishes last, at 4.']);
    await expect(sc.nth(1).locator('ol > li')).toHaveText(['Now list the nodes by finish time.', 'A finished last, so it comes first.']);
    await expect(root.getByRole('button', { name: 'Play' })).toHaveCount(0);
  });
});

// ---------------------------------------------------------------- after the review

test.describe('Running visualizations: review fixes', () => {
  test('DRW-010 at night a mermaid scene stays readable', async ({ page, hub }) => {
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
    await hub.script([rule('^chat:ask$', { text: DFS })]);
    await openPanel(page);
    await ask(page, 'Show me');
    await settled(page);
    const lum = (sel: string, prop: string) => scenes(page).nth(1).locator(sel).first().evaluate((el, prop) => {
      const m = (getComputedStyle(el) as any)[prop].match(/[\d.]+/g).map(Number);
      return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255;
    }, prop);
    await expect(scenes(page).nth(1).locator('g.node[id^="flowchart-A-"]')).toHaveClass(/anim-s-visited/);
    expect(await lum('g.node[id^="flowchart-A-"] .nodeLabel', 'color')).toBeLessThan(0.35);
    expect(await lum('g.node[id^="flowchart-B-"] .nodeLabel', 'color')).toBeLessThan(0.35);
    expect(await lum('g.node[id^="flowchart-B-"] :is(rect, polygon)', 'fill')).toBeGreaterThan(0.7);
  });

  test('REN-007 a half-written [#@k] is never shown while the answer streams', async ({ page, hub }) => {
    const chunks = ['Intro.\n\n' + DFS + '\n\nSee step two ', '[#@', '2] for that.'];
    await hub.script([rule('^chat:ask$', { text: chunks.join(''), chunks, chunk_delay_ms: 1500 })]);
    await openPanel(page);
    await ask(page, 'Show me');
    await expect(page.locator('#thread .ans.live')).toContainText('See step two', { timeout: 15_000 });   // locator: markup hook
    for (let i = 0; i < 6; i++) {
      expect(await page.locator('#thread').innerText()).not.toContain('[#@');
      await page.waitForTimeout(300);
    }
    await settled(page);
  });
});

// ---------------------------------------------------------------- built in front of the student

test.describe('Running visualizations: built as it is written', () => {
  const lines = DFS.split('\n');
  const svgParts = lines[4].split(/(?=<g |<line |<text id|<\/svg>)/);           // the baseline, a part per chunk
  const chunks = ['Intro.\n\n' + lines.slice(0, 4).join('\n') + '\n', ...svgParts.map((x) => x + '\n'),
    ...lines.slice(5).map((l) => l + '\n'), '\nAfter the animation.'];
  const live = (page: Page) => page.locator('#thread .ans.live');                // locator: markup hook

  test('DRW-015 the drawing goes up part by part while the block is written, never as source', async ({ page, hub }) => {
    await hub.script([rule('^chat:ask$', { text: chunks.join(''), chunks, chunk_delay_ms: 700 })]);
    await openPanel(page);
    await ask(page, 'Show me');
    const circles = live(page).locator('.anim-box svg circle');
    await expect(circles.first()).toBeAttached({ timeout: 15_000 });
    const n = await circles.count();
    expect(n).toBeLessThan(3);                                                    // (not all of it yet)
    await expect(circles).toHaveCount(3, { timeout: 15_000 });
    await expect(live(page)).toHaveCount(1);                                      // still being written
    for (let i = 0; i < 4; i++) {
      const shown = await page.locator('#thread').innerText();
      expect(shown).not.toContain('scene:');
      expect(shown).not.toContain('step:');
      expect(shown).not.toContain('<svg');
      await page.waitForTimeout(300);
    }
  });

  test('DRW-015 each step shows as it is written, then it plays on to the end without starting over', async ({ page, hub }) => {
    await hub.script([rule('^chat:ask$', { text: chunks.join(''), chunks, chunk_delay_ms: 700 })]);
    await openPanel(page);
    await page.evaluate(() => {
      const w = window as any;
      w.__seen = [];
      new MutationObserver(() => {
        const t = document.querySelector('#thread .anim-count')?.textContent || '';
        const k = t.match(/Step (\d+)/)?.[1];
        const row = k && `${k}|${!!document.querySelector('#thread .ans.live')}`;
        if (row && w.__seen[w.__seen.length - 1] !== row) w.__seen.push(row);
      }).observe(document.body, { subtree: true, childList: true, characterData: true });
    });
    await ask(page, 'Show me');
    await settled(page);
    await expect(counter(page)).toHaveText('Step 7 / 7', { timeout: 40_000 });
    await expect(ctl(page, 'Play')).toBeVisible();
    const seen: string[] = await page.evaluate(() => (window as any).__seen);
    const steps = seen.map((r) => Number(r.split('|')[0]));
    expect(seen.some((r) => r.endsWith('|true') && Number(r.split('|')[0]) >= 2), JSON.stringify(seen)).toBe(true);   // steps shown while written
    expect(steps, JSON.stringify(seen)).toEqual([...steps].sort((a, b) => a - b));                                    // never back to the start
  });
});
