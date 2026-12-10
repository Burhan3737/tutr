/**
 * 01 Navigation · K. Themes (NAV-105): the same design in other lights, chosen in the app from ⋯ → Theme. Every theme
 * is computed from the design's Day or Night colours (theme.js); the student can also make their own.
 */
import { test, expect } from '../../fixtures/hub';
import { SD1_HASH, atSlide } from './helpers';

const moreBtn = (page) => page.getByRole('button', { name: 'More' });
const menu = (page) => page.getByRole('menu');
const themeItem = (page) => menu(page).getByRole('menuitem', { name: /^Theme/ });
const themeDlg = (page) => page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: 'Theme' }) });
const bg = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

const THEMES = ['Auto', 'Day', 'Day, high contrast', 'Dusk', 'Paper', 'Cleanroom', 'Sage', 'Rose', 'Lilac',
  'Night', 'Night, high contrast', 'Sodium', 'Graphite', 'Indigo', 'Lagoon', 'Forest', 'Plum', 'Safelight', 'Your own'];
const NAMED = THEMES.slice(1, -1);
const DAY = 'rgb(237, 217, 181)';
const NIGHT = 'rgb(24, 17, 11)';

// A theme's radio: its name, then not a comma or more letters (so "Day" is not "Day, high contrast").
const radio = (page, name: string) => themeDlg(page).getByRole('radiogroup', { name: 'Theme' })
  .getByRole('radio', { name: new RegExp(`^${name}(?![,\\w])`) });
const mine = (page) => themeDlg(page).getByRole('group', { name: 'Make your own' });
const choice = (page, group: string, name: string) => mine(page).getByRole('radiogroup', { name: group }).getByRole('radio', { name, exact: true });

async function openThemes(page) {
  await expect(page.locator('#main > *').first()).toBeAttached();   // locator: markup hook (page rendered)
  await moreBtn(page).click();
  await themeItem(page).click();
  await expect(themeDlg(page)).toBeVisible();
  await expect(menu(page)).toBeHidden();
}

/** WCAG contrast ratios of the body text and of secondary (muted) text against the page background. */
async function contrasts(page) {
  return page.evaluate(() => {
    const rgb = (s) => s.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    const lum = (c) => {
      const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a, b) => { const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    const body = getComputedStyle(document.body);
    const probe = document.createElement('span');
    probe.className = 'muted';
    document.body.append(probe);
    const muted = getComputedStyle(probe).color;
    probe.remove();
    return { body: ratio(body.color, body.backgroundColor), muted: ratio(muted, body.backgroundColor) };
  });
}

test.describe('NAV-105 themes', () => {
  test('NAV-105 ⋯ → Theme lists every theme, Light and Dark, with Auto chosen; the menu item names the current one', async ({ page }) => {
    await page.goto('/');
    await moreBtn(page).click();
    await expect(themeItem(page)).toHaveText(/^Theme\s*Auto$/);
    await themeItem(page).click();
    const dlg = themeDlg(page);
    await expect(dlg).toBeVisible();
    await expect(dlg.getByRole('radiogroup', { name: 'Theme' }).getByRole('radio')).toHaveCount(THEMES.length);
    for (const name of THEMES) await expect(radio(page, name)).toHaveCount(1);
    await expect(radio(page, 'Auto')).toBeChecked();
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
  });

  test('NAV-105 Auto follows the system light/dark setting', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await expect(page.getByRole('button', { name: /Start session/ })).toBeVisible();
    expect(await bg(page)).toBe(DAY);
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect.poll(() => bg(page)).toBe(NIGHT);
  });

  test('NAV-105 a theme applies at once, without leaving the slide, and overrides the system setting', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(`/${SD1_HASH}&s=2`);
    await atSlide(page, '2 / 3');
    await openThemes(page);
    await radio(page, 'Night').check();
    await expect.poll(() => bg(page)).toBe(NIGHT);
    await page.keyboard.press('Escape');
    await atSlide(page, '2 / 3');                     // still on the same slide: nothing was reloaded
    await page.emulateMedia({ colorScheme: 'light' });
    expect(await bg(page)).toBe(NIGHT);               // a chosen theme ignores the system
  });

  test('NAV-105 every named theme looks different and keeps its text legible; the choice is remembered across reloads', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await openThemes(page);
    const seen = new Map<string, string>();
    for (const name of NAMED) {
      await radio(page, name).check();
      await expect(radio(page, name)).toBeChecked();
      const now = await bg(page);
      expect(seen.get(now), `${name} has its own background (${now})`).toBeUndefined();
      seen.set(now, name);
      const c = await contrasts(page);
      expect(c.body, `${name}: body text`).toBeGreaterThanOrEqual(7);
      expect(c.muted, `${name}: secondary text`).toBeGreaterThanOrEqual(4.5);
    }
    const last = await bg(page);                      // Safelight, the last one chosen
    await page.reload();
    await expect(page.getByRole('button', { name: /Start session/ })).toBeVisible();
    expect(await bg(page)).toBe(last);
    await moreBtn(page).click();
    await expect(themeItem(page)).toHaveText(/^Theme\s*Safelight$/);
    await themeItem(page).click();
    await radio(page, 'Auto').check();
    await expect.poll(() => bg(page)).toBe(DAY);
  });

  test('NAV-105 the high-contrast themes keep body text at 12:1 and secondary text at 7:1 or more', async ({ page }) => {
    await page.goto('/');
    await openThemes(page);
    for (const name of ['Day, high contrast', 'Night, high contrast']) {
      await radio(page, name).check();
      await expect.poll(async () => (await contrasts(page)).body).toBeGreaterThanOrEqual(12);
      expect((await contrasts(page)).muted).toBeGreaterThanOrEqual(7);
    }
  });

  test('NAV-105 Auto takes the high-contrast version when the system asks for more contrast', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark', contrast: 'more' });
    await page.goto('/');
    await expect(page.getByRole('button', { name: /Start session/ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('night-contrast');
    expect((await contrasts(page)).body).toBeGreaterThanOrEqual(12);
  });

  test('NAV-105 make your own: mode, room colour, lamp colour and contrast, applied at once, remembered, always legible', async ({ page }) => {
    test.setTimeout(90_000);
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await openThemes(page);
    // It starts from what Auto shows now (Day), and choosing anything makes it the theme.
    await expect(choice(page, 'Mode', 'Light')).toBeChecked();
    await expect(choice(page, 'Room', 'Amber')).toBeChecked();
    await choice(page, 'Mode', 'Dark').check();
    await expect(radio(page, 'Your own')).toBeChecked();
    await expect.poll(() => bg(page)).toBe(NIGHT);   // dark, amber, amber, standard: Night itself
    await choice(page, 'Room', 'Blue').check();
    await expect.poll(() => bg(page)).not.toBe(NIGHT);
    const blue = await bg(page);
    const [r, , b] = blue.match(/\d+/g)!.map(Number);
    expect(b, 'a blue room').toBeGreaterThan(r);
    const lamp = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--lamp').trim());
    const lampBefore = await lamp();
    await choice(page, 'Lamps', 'Green').check();
    await expect.poll(lamp).not.toBe(lampBefore);
    expect(await bg(page)).toBe(blue);                // the lamp doesn't change the room
    await choice(page, 'Contrast', 'Higher').check();
    await expect.poll(async () => (await contrasts(page)).body).toBeGreaterThanOrEqual(12);
    const made = await bg(page);
    // Every room keeps its text legible, in both modes and every contrast.
    for (const mode of ['Light', 'Dark']) for (const contrast of ['Softer', 'Standard', 'Higher']) {
      await choice(page, 'Mode', mode).check();
      await choice(page, 'Contrast', contrast).check();
      for (const room of ['Red', 'Plum', 'Teal', 'Olive', 'Neutral']) {
        await choice(page, 'Room', room).check();
        await expect(choice(page, 'Room', room)).toBeChecked();
        const c = await contrasts(page);
        expect(c.body, `${mode} ${contrast} ${room}: body text`).toBeGreaterThanOrEqual(contrast === 'Higher' ? 12 : 7);
        expect(c.muted, `${mode} ${contrast} ${room}: secondary text`).toBeGreaterThanOrEqual(contrast === 'Higher' ? 7 : 4.5);
      }
    }
    await choice(page, 'Mode', 'Dark').check();
    await choice(page, 'Room', 'Blue').check();
    await choice(page, 'Contrast', 'Higher').check();
    expect(await bg(page)).toBe(made);
    await page.keyboard.press('Escape');
    await page.reload();
    await expect(page.getByRole('button', { name: /Start session/ })).toBeVisible();
    expect(await bg(page)).toBe(made);
    await moreBtn(page).click();
    await expect(themeItem(page)).toHaveText(/^Theme\s*Your own$/);
  });

  test('NAV-105 SVG and animation canvases stay legible across dark and light themes and follow the room hue', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await openThemes(page);
    const probeCanvas = () => page.evaluate(() => {
      const rgb = (s: string) => s.match(/[\d.]+/g)!.slice(0, 3).map(Number);
      const lum = (c: number[]) => {
        const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const ratio = (a: string, b: string) => { const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
      const host = document.createElement('div');
      host.className = 'ans';
      host.innerHTML = '<figure class="diagram svg-box"><svg class="cue-svg"><text>x</text></svg></figure>' +
        '<div class="diagram anim-box"><div class="anim-stage"><svg class="anim-svg"><text>y</text></svg></div></div>';
      document.body.append(host);
      const fig = host.querySelector('.svg-box') as HTMLElement;
      const svgText = host.querySelector('.cue-svg text') as SVGElement;
      const stage = host.querySelector('.anim-stage') as HTMLElement;
      const animText = host.querySelector('.anim-svg text') as SVGElement;
      const svgBg = getComputedStyle(fig).backgroundColor;
      const svgFill = getComputedStyle(svgText).fill;
      const stageBg = getComputedStyle(stage).backgroundColor;
      const animFill = getComputedStyle(animText).fill;
      host.classList.add('cueing');
      const cueBg = getComputedStyle(fig).backgroundColor;
      host.remove();
      return {
        svgBg, svgFill, stageBg, animFill, cueBg,
        svgTextRatio: ratio(svgFill, svgBg),
        darkStrokeRatio: ratio('rgb(34, 34, 34)', svgBg),
        cueStrokeRatio: ratio('rgb(34, 34, 34)', cueBg),
        textOnWhiteRatio: ratio(svgFill, 'rgb(255, 255, 255)'),
        animTextRatio: ratio(animFill, stageBg === 'rgba(0, 0, 0, 0)' ? svgBg : stageBg),
      };
    });

    const canvases = new Map<string, string>();
    for (const name of ['Day', 'Dusk', 'Cleanroom', 'Night', 'Night, high contrast', 'Graphite', 'Indigo', 'Forest', 'Safelight']) {
      await radio(page, name).check();
      await expect(radio(page, name)).toBeChecked();
      const r = await probeCanvas();
      canvases.set(name, r.svgBg);
      expect(r.svgTextRatio, `${name}: SVG text on canvas`).toBeGreaterThanOrEqual(7);
      expect(r.darkStrokeRatio, `${name}: dark #222 strokes on canvas`).toBeGreaterThanOrEqual(7);
      expect(r.cueStrokeRatio, `${name}: dark #222 strokes while cueing`).toBeGreaterThanOrEqual(7);
      expect(r.textOnWhiteRatio, `${name}: SVG text on white node fill`).toBeGreaterThanOrEqual(7);
      expect(r.animTextRatio, `${name}: anim SVG text on stage`).toBeGreaterThanOrEqual(7);
    }
    // Light Day stays pure white; dark themes compute distinct room-tinted canvases (not static).
    expect(canvases.get('Day')).toBe('rgb(255, 255, 255)');
    expect(canvases.get('Night')).not.toBe(canvases.get('Indigo'));
    expect(canvases.get('Night')).not.toBe(canvases.get('Forest'));
    expect(canvases.get('Night')).not.toBe(canvases.get('Night, high contrast'));
    const [ir, , ib] = canvases.get('Indigo')!.match(/\d+/g)!.map(Number);
    expect(ib, 'Indigo canvas shifts blue').toBeGreaterThan(ir);
  });
});
