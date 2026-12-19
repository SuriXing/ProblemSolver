import { expect, test, type Page } from '@playwright/test';
import { languages } from '../src/utils/languagePreference';

const issues = new WeakMap<Page, string[]>();

test.beforeEach(async ({ page, baseURL }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.route('**/*', (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== baseURL || req.method() !== 'GET' || /^\/(api|rest|auth)\//.test(url.pathname)) {
      errors.push(`${req.method()} ${url.origin}${url.pathname}`);
      return route.abort();
    }
    return route.continue();
  });
  issues.set(page, errors);
});

test.afterEach(async ({ page }) => {
  expect(issues.get(page)).toEqual([]);
});

test('cold start without Supabase: Classic → island → Classic and reload', async ({ page }) => {
  await page.goto('/#/');
  const preview = page.getByTestId('classic-preview');
  await expect(preview).toBeVisible();
  await expect(page.locator('.hero-subtitle')).toContainText('Supabase');
  await expect(page.getByTestId('admin-login-button')).toHaveCount(0);
  await page.locator('.island-invite a').click();
  await expect(page.locator('#islandMount canvas')).toBeVisible();
  await page.locator('#classic').click();
  await expect(preview).toBeVisible();
  await page.reload();
  await expect(preview).toBeVisible();
});

test('no online data pages or phantom submission success when unconfigured', async ({ page }) => {
  for (const route of [
    'confession',
    'help',
    'help/abc',
    'past-questions',
    'share/abc',
    'success',
    'help-success',
    'admin/login',
    'admin/dashboard',
    'topics/abc',
  ]) {
    await page.goto('/#/' + route);
    await page.reload();
    await expect(page.getByTestId('classic-preview')).toBeVisible();
    await expect(page.locator('form, #access-code')).toHaveCount(0);
  }
});

test('both preview cards work at phone width in every language', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/#/');
  for (const { code } of languages) {
    await page.evaluate((lang) => localStorage.setItem('language', lang), code);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', code);
    await expect(page.getByTestId('classic-preview')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.locator('a[href$="#write"]').click();
  await expect(page.locator('#draft')).toBeEditable();
  await page.goBack();
  await page.locator('a[href$="#beach"]').click();
  await expect(page.locator('[data-action=bottle0]')).toBeVisible();
});

test('bare root starts 3D, Classic stays on its own hash across refresh and Back', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.goto('/?private=example');
  await expect(page).toHaveURL(/\/island\/$/);
  await expect(page.locator('[data-island-place=shop]')).toBeVisible();
  expect(requests.some((url) => /src\/main\.tsx|supabase|App\.tsx/i.test(url))).toBe(false);
  await expect(page.locator('header [data-page]')).toHaveCount(0);
  await expect(page.locator('header a')).toHaveCount(1);
  await page.locator('#classic').click();
  await expect(page).toHaveURL(/\/#\/$/);
  await expect(page.getByTestId('classic-preview')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('classic-preview')).toBeVisible();
  await page.goBack();
  await expect(page.locator('[data-island-place=shop]')).toBeVisible();
  await page.reload();
  await expect(page.locator('#islandMount canvas')).toBeVisible();
});

test('Classic switch asks before discarding a private island draft', async ({ page }) => {
  await page.goto('/island/#write');
  await page.locator('#draft').fill('Fictional sample');
  await page.locator('#classic').click();
  await page.locator('#box [data-action=dismiss]').click();
  await expect(page.locator('#draft')).toHaveValue('Fictional sample');
  await page.locator('#classic').click();
  await page.locator('#box [data-action=goClassic]').click();
  await expect(page.getByTestId('classic-preview')).toBeVisible();
  await expect(page).toHaveURL(/\/#\/$/);
  await page.goBack();
  await expect(page.locator('#draft')).toHaveValue('');
});
