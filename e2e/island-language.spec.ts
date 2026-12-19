import { expect, test } from '@playwright/test';
import { languages } from '../src/utils/languagePreference';

test.use({ reducedMotion: 'reduce' });

test('Classic and demo exchange only the language preference', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.goto('/');
  const enter = page.locator('.island-invite a');
  await expect(enter).toBeVisible();
  expect(requests.some((url) => /\bthree\b|\/island\//i.test(url))).toBeFalsy();
  await page.evaluate(() => localStorage.setItem('language', 'es'));
  await enter.click();
  await expect(page.locator('#islandLanguage')).toHaveValue('es');
  await expect(page.locator('#islandMount canvas')).toBeVisible();
  await expect(page).toHaveURL(/\/island\/$/);
  await page.selectOption('#islandLanguage', 'ko');
  await expect(page.locator('[data-island-place=beach]')).toHaveText('유리병');
  await page.locator('#classic').click();
  await page.locator('#box [data-action=dismiss]').click();
  await expect(page.locator('#islandMount canvas')).toBeVisible();
  await page.locator('#classic').click();
  await page.locator('#openClassic').click();
  await expect(enter).toContainText('한밤의 편지 섬');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
});

test('translations keep a note in memory, never in HTML, URL or storage', async ({ page }) => {
  await page.goto('/island/#milkbox');
  const note = 'Private <b>practice</b> note';
  await page.locator('#milkNote').fill(note);
  for (const { code } of languages) {
    await page.selectOption('#islandLanguage', code);
    await expect(page.locator('html')).toHaveAttribute('lang', code);
    await expect(page.locator('#milkNote')).toHaveValue(note);
  }
  await page.locator('[data-action=sealMilk]').click();
  await page.selectOption('#islandLanguage', 'ja');
  await page.locator('[data-action=edit]').click();
  await expect(page.locator('#milkNote')).toHaveValue(note);
  expect(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)])).toEqual([
    ['language'],
    [],
  ]);
  expect(page.url()).not.toContain('Private');
  await page.reload();
  await expect(page.locator('#milkNote')).toHaveValue('');
  await expect(page.locator('#islandLanguage')).toHaveValue('ja');
});
