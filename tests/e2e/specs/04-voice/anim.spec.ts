/**
 * 04 · Running visualizations read aloud (docs/functional-spec/04-voice.md: VOICE-098…VOICE-101). Each step's
 * caption is said as its step shows; the reading ending leaves the final frame; a Voice-mode ask tells the hub.
 */
import { test, expect } from '../../fixtures/hub';
import type { Page } from '@playwright/test';
import * as V from './helpers';
import { DFS } from '../02-tutor/anim-fixture';

const CAPTIONS = [
  'Every node starts unvisited.', 'Start at A: discovered at 1.', 'Go to B: discovered at 2.', 'B is finished at 3.',
  'All done: A finishes last, at 4.', 'Now list the nodes by finish time.', 'A finished last, so it comes first.',
];
const box = (page: Page) => V.answers(page).last().locator('.anim-box');               // locator: markup hook
const counter = (page: Page) => box(page).locator('.anim-count');                       // locator: markup hook

/** Every "Step k / N" the player shows from now on, in order. */
async function watchSteps(page: Page) {
  await page.evaluate(() => {
    const w = window as any;
    w.__steps = [];
    new MutationObserver(() => {
      const t = document.querySelector('#thread .ans:last-of-type .anim-count, #thread .anim-count')?.textContent || '';
      if (t && w.__steps[w.__steps.length - 1] !== t) w.__steps.push(t);
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
  });
  return async () => (await page.evaluate(() => (window as any).__steps as string[])).map((t) => Number(t.match(/Step (\d+)/)![1]));
}

test.describe('Running visualizations read aloud', () => {
  test('VOICE-098 in Voice mode each step\'s caption is said as its step shows', async ({ page, hub }) => {
    await hub.script([V.answerRule(`Here is DFS running.\n\n${DFS}\n\nThat is the whole run.`, '^chat:ask$')]);
    await V.slowVoice(page, 500);
    await V.openVoiceReady(page);
    const steps = await watchSteps(page);
    await V.ask(page, 'show me dfs');
    await expect(counter(page)).toBeVisible({ timeout: 15_000 });
    await expect(V.voiceRow(page)).toBeHidden({ timeout: 30_000 });
    const said = (await hub.spoken()).map((r) => r.text);
    const at = CAPTIONS.map((c) => said.indexOf(c));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);                 // in order
    expect(said.indexOf('Here is DFS running.')).toBeLessThan(at[0]);
    expect(said.indexOf('That is the whole run.')).toBeGreaterThan(at[6]);
    const all = said.join(' ');
    for (const src of ['scene:', 'step:', '<svg', '=done', 'flowchart']) expect(all).not.toContain(src);
    const seen = await steps();
    expect(seen.slice(0, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);          // each step shown, in turn, while it was said
    await expect(counter(page)).toHaveText('Step 7 / 7');
  });

  test('VOICE-098 a [say: …] line above the block is said first, at its first step', async ({ page, hub }) => {
    await hub.script([V.answerRule(`Here it is.\n\n[say: Watch depth-first search run on this little graph.]\n${DFS}\n\nDone.`, '^chat:ask$')]);
    await V.slowVoice(page, 500);
    await V.openVoiceReady(page);
    const steps = await watchSteps(page);
    await V.ask(page, 'show me dfs');
    await expect(V.voiceRow(page)).toBeHidden({ timeout: 30_000 });
    const said = (await hub.spoken()).map((r) => r.text);
    const intro = said.indexOf('Watch depth-first search run on this little graph.');
    expect(intro).toBeGreaterThanOrEqual(0);
    expect(intro).toBeLessThan(said.indexOf(CAPTIONS[0]));
    expect(said.indexOf(CAPTIONS[6])).toBeGreaterThan(intro);
    expect((await steps())[0]).toBe(1);
  });

  test('VOICE-099 ■ Stop mid-animation leaves the final frame', async ({ page, hub }) => {
    await hub.script([V.answerRule(`Here is DFS running.\n\n${DFS}`, '^chat:ask$')]);
    await V.slowVoice(page, 1500);
    await V.openVoiceReady(page);
    await V.ask(page, 'show me dfs');
    await expect(counter(page)).toHaveText(/Step [2-4] \/ 7/, { timeout: 20_000 });
    await V.rowStop(page).click();
    await expect(counter(page)).toHaveText('Step 7 / 7');
    await expect(box(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible();
    const n = (await hub.spoken()).length;
    await page.waitForTimeout(2000);
    await expect(counter(page)).toHaveText('Step 7 / 7');
    expect((await hub.spoken()).length).toBe(n);
  });

  test('VOICE-099 touching the player while it is read stops the reading and leaves it there', async ({ page, hub }) => {
    await hub.script([V.answerRule(`Here is DFS running.\n\n${DFS}`, '^chat:ask$')]);
    await V.slowVoice(page, 1500);
    await V.openVoiceReady(page);
    await V.ask(page, 'show me dfs');
    await expect(counter(page)).toHaveText('Step 3 / 7', { timeout: 20_000 });
    await box(page).getByRole('button', { name: 'Step back', exact: true }).click();
    await expect(V.voiceRow(page)).toBeHidden();
    await expect(counter(page)).toHaveText('Step 2 / 7');
  });

  test('VOICE-100 ▶ Play on a finished answer replays the animation with its captions', async ({ page, hub }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await hub.script([V.answerRule(`Here is DFS running.\n\n${DFS}`, '^chat:ask$')]);
    await V.slowVoice(page, 400);
    await V.openDeck(page);
    await V.openTutor(page);
    await V.ask(page, 'show me dfs');
    await expect(counter(page)).toHaveText('Step 7 / 7', { timeout: 15_000 });
    const steps = await watchSteps(page);
    await V.lastPlay(page).click();
    await expect(V.lastPlay(page)).toHaveText('▶ Play', { timeout: 30_000 });
    const seen = await steps();
    const from = seen.indexOf(1);         // (the resting last step may be noted before the replay starts)
    expect(seen.slice(from, from + 7), JSON.stringify(seen)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    const said = (await hub.spoken()).map((r) => r.text);
    for (const c of CAPTIONS) expect(said).toContain(c);
    await expect(counter(page)).toHaveText('Step 7 / 7');
  });

  test('VOICE-100 a [#@k] sentence read aloud moves the animation to step k', async ({ page, hub }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await hub.script([V.answerRule(`${DFS}\n\nLook at step two, where B is reached [#@2].\n\nAnd that is the end of the story for now.`, '^chat:ask$')]);
    await V.slowVoice(page, 400);
    await V.openDeck(page);
    await V.openTutor(page);
    await V.ask(page, 'show me dfs');
    await expect(counter(page)).toHaveText('Step 7 / 7', { timeout: 15_000 });
    const steps = await watchSteps(page);
    await V.lastPlay(page).click();
    await expect(V.lastPlay(page)).toHaveText('▶ Play', { timeout: 30_000 });
    const seen = await steps();
    expect(seen.slice(7)).toContain(2);                // after the captions, the step cue went back to step 2
  });
});

test.describe('Voice-mode asks', () => {
  test('VOICE-101 a Voice-mode ask tells the hub it will be read aloud; a Text-mode ask does not', async ({ page, hub }) => {
    await hub.script([V.answerRule('A short answer.', '^chat:ask$')]);
    await V.openVoiceReady(page);
    await V.ask(page, 'first, in voice');
    await expect(V.voiceRow(page)).toBeHidden({ timeout: 15_000 });
    await V.textRadio(page).click();
    await V.ask(page, 'second, in text');
    await expect(V.answers(page)).toHaveCount(2, { timeout: 15_000 });
    await expect.poll(async () => (await hub.calls('chat:ask')).length).toBe(2);
    const [voiced, typed] = await hub.calls('chat:ask');
    expect(voiced.prompt).toContain('This answer will be read aloud');
    expect(typed.prompt).not.toContain('This answer will be read aloud');
  });
});

test.describe('Running visualizations read aloud: review fixes', () => {
  test('VOICE-099 a reading stopped before it reaches the animation leaves it on its last step', async ({ page, hub }) => {
    await hub.script([V.answerRule(`This is a fairly long introduction that takes a while to say before the picture comes.\n\n${DFS}\n\nThe end.`, '^chat:ask$')]);
    await V.slowVoice(page, 4000);
    await V.openVoiceReady(page);
    await V.ask(page, 'show me dfs');
    await expect(V.voiceState(page)).toHaveText('Speaking…', { timeout: 15_000 });
    await V.rowStop(page).click();
    await expect(counter(page)).toHaveText('Step 7 / 7');
    await page.waitForTimeout(1500);
    await expect(counter(page)).toHaveText('Step 7 / 7');
  });

  test('VOICE-100 a [#@k] read aloud after a tap on it still moves the animation', async ({ page, hub }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await hub.script([V.answerRule(`${DFS}\n\nLook at step three, where B is reached [#@3].\n\nAnd that is the end of the story for now.`, '^chat:ask$')]);
    await V.slowVoice(page, 400);
    await V.openDeck(page);
    await V.openTutor(page);
    await V.ask(page, 'show me dfs');
    await expect(counter(page)).toHaveText('Step 7 / 7', { timeout: 15_000 });
    await V.answers(page).last().getByText('Look at step three').click();
    await expect(counter(page)).toHaveText('Step 3 / 7');
    await box(page).getByRole('button', { name: 'Step forward', exact: true }).click();
    const steps = await watchSteps(page);
    await V.lastPlay(page).click();
    await expect(V.lastPlay(page)).toHaveText('▶ Play', { timeout: 30_000 });
    const seen = await steps(), from = seen.indexOf(1);
    expect(seen.slice(from + 7), JSON.stringify(seen)).toContain(3);      // after the captions, the cue went to step 3
  });
});
