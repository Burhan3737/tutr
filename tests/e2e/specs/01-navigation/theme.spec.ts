/**
 * 01 Navigation · K. Themes (NAV-105): the same design in other lights, chosen in the app from ⋯ → Theme.
 */
import { test, expect } from '../../fixtures/hub';
import { SD1_HASH, atSlide } from './helpers';

const moreBtn = (page) => page.getByRole('button', { name: 'More' });
const menu = (page) => page.getByRole('menu');
const themeItem = (page) => menu(page).getByRole('menuitem', { name: /^Theme/ });
const themeDlg = (page) => page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: 'Theme' }) });
const bg = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

const THEMES = ['Auto', 'Day', 'Night', 'Day, high contrast', 'Night, high contrast', 'Dusk', 'Sodium'];
const DAY = 'rgb(237, 217, 181)';
const NIGHT = 'rgb(24, 17, 11)';

async function openThemes(page) {
  await expect(page.locator('#main > *').first()).toBeAttached();   // locator: markup hook (page rendered)
  await moreBtn(page).click();
  await themeItem(page).click();
  await expect(themeDlg(page)).toBeVisible();
  await expect(menu(page)).toBeHidden();
}

/** WCAG contrast ratio of the body text against the page background. */
async function bodyContrast(page) {
  return page.evaluate(() => {
    const rgb = (s) => s.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    const lum = (c) => {
      const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const s = getComputedStyle(document.body);
    const [a, b] = [lum(rgb(s.color)), lum(rgb(s.backgroundColor))].sort((x, y) => y - x);
    return (a + 0.05) / (b + 0.05);
  });
}

test.describe('NAV-105 themes', () => {
  test('NAV-105 ⋯ → Theme lists every theme with Auto chosen; the menu item names the current one', async ({ page }) => {
    await page.goto('/');
    await moreBtn(page).click();
    await expect(themeItem(page)).toHaveText(/^Theme\s*Auto$/);
    await themeItem(page).click();
    const dlg = themeDlg(page);
    await expect(dlg).toBeVisible();
    await expect(dlg.getByRole('radiogroup', { name: 'Theme' }).getByRole('radio')).toHaveCount(THEMES.length);
    for (const name of THEMES) await expect(dlg.getByRole('radio', { name: new RegExp(`^${name}\\b`) }).first()).toBeAttached();
    await expect(dlg.getByRole('radio', { name: /^Auto/ })).toBeChecked();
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
    await themeDlg(page).getByRole('radio', { name: /^Night\b/ }).first().check();
    await expect.poll(() => bg(page)).toBe(NIGHT);
    await page.keyboard.press('Escape');
    await atSlide(page, '2 / 3');                     // still on the same slide: nothing was reloaded
    await page.emulateMedia({ colorScheme: 'light' });
    expect(await bg(page)).toBe(NIGHT);               // a chosen theme ignores the system
  });

  test('NAV-105 every theme looks different, and the choice is remembered across reloads', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await openThemes(page);
    const seen = new Set<string>();
    for (const name of THEMES.slice(1)) {
      await themeDlg(page).getByRole('radio', { name: new RegExp(`^${name}\\b`) }).first().check();
      await expect.poll(async () => seen.has(await bg(page))).toBe(false);
      seen.add(await bg(page));
    }
    expect(seen.size).toBe(THEMES.length - 1);
    const sodium = await bg(page);                    // the last one chosen
    await page.reload();
    await expect(page.getByRole('button', { name: /Start session/ })).toBeVisible();
    expect(await bg(page)).toBe(sodium);
    await moreBtn(page).click();
    await expect(themeItem(page)).toHaveText(/^Theme\s*Sodium$/);
    await themeItem(page).click();
    await themeDlg(page).getByRole('radio', { name: /^Auto/ }).check();
    await expect.poll(() => bg(page)).toBe(DAY);
  });

  test('NAV-105 the high-contrast themes keep body text at 7:1 or more', async ({ page }) => {
    await page.goto('/');
    await openThemes(page);
    for (const name of ['Day, high contrast', 'Night, high contrast']) {
      await themeDlg(page).getByRole('radio', { name: new RegExp(`^${name}`) }).check();
      await expect.poll(() => bodyContrast(page)).toBeGreaterThanOrEqual(7);
    }
  });

  test('NAV-105 Auto takes the high-contrast version when the system asks for more contrast', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark', contrast: 'more' });
    await page.goto('/');
    await expect(page.getByRole('button', { name: /Start session/ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('night-contrast');
    expect(await bodyContrast(page)).toBeGreaterThanOrEqual(7);
  });
});
