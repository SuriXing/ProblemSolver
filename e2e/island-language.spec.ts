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

test('narrow screens keep blind scores, comments and English stimuli across locale switches', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/island/#choose');
  await page.locator('[data-action=story0]').click();
  const letter = page.locator('.letter p');
  const first = await letter.innerText();
  await page.locator('input[name=q0][value="4"]+span').click();
  for (const { code } of languages) {
    await page.selectOption('#islandLanguage', code);
    await expect(page.locator('.letter')).toHaveAttribute('lang', 'en');
    await expect(letter).toHaveText(first);
    await expect(page.locator('input[name=q0][value="4"]')).toBeChecked();
    await expect(page.locator('#sound')).toBeDisabled();
    await page.locator('[data-action=advance]').click();
    await expect(page.locator('#error')).not.toBeEmpty();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  }
  for (let i = 0; i < 3; i++) {
    await page.locator('[data-action=skip]').click();
    await page.locator('[data-action=advance]').click();
  }
  await page.locator('#feedback').fill('Never export this');
  await page.selectOption('#islandLanguage', 'zh-CN');
  await expect(page.locator('#feedback')).toHaveValue('Never export this');
  await page.locator('[data-action=reveal]').click();
  await page.selectOption('#islandLanguage', 'en');
  await expect(page.locator('.summary details')).toHaveCount(3);
  const download = page.waitForEvent('download');
  await page.locator('[data-action=exportTrial]').click();
  const output = await download;
  const csv = (await import('node:fs')).readFileSync(await output.path(), 'utf8');
  const rows = csv.split('\r\n');
  expect(rows).toHaveLength(4);
  expect(rows[1]).toMatch(/^SIMULATION_ONLY,F,[HSM]{3},1,[HSM],4,SKIP,SKIP,SKIP,SKIP$/);
  expect(csv).not.toContain('Never export this');
});
