import { test, expect } from '@playwright/test';

// The island is a sibling of Classic, never a way into the live mailbox.
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('3D island: walk into the shop and return to the same room', async ({ page }) => {
  await page.goto('/island/');
  await expect(page.locator('#islandMount canvas')).toBeVisible();
  await page.locator('[data-island-place=shop]').click();
  await expect(page.locator('[data-room=interior]')).toBeVisible({ timeout: 15000 });
  await page.locator('[data-island-place=write]').click();
  await page.locator('#draft').fill('A fictional practice note.');
  await page.locator('[data-action=fold]').click();
  await expect(page.locator('#copy')).toHaveText('A fictional practice note.');
  await page.locator('#stationPanel [data-discard]').click();
  await expect(page.locator('[data-room=interior]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-room=island]')).toBeVisible({ timeout: 10000 });
});

test('mobile: respect the bottle label, one reply only, no persistence', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/island/#beach');
  const act = (name: string) => page.locator(`[data-action=${name}]`).click();
  await act('bottle1');
  await expect(page.locator('[data-action=bottleReply]')).toHaveCount(0);
  await act('seaList');
  await act('bottle0');
  await act('bottleReply');
  await page.locator('#replyText').fill('For rehearsal only.');
  await act('bottlePreview');
  await act('bottleSend');
  await act('seaList');
  await act('bottle0');
  await expect(page.locator('[data-action=bottleReply]')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('research rehearsal: hide sources, lock, skip, then reveal with no network writes', async ({
  page,
}) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET' || new URL(request.url()).pathname.startsWith('/api/')) {
      writes.push(request.url());
    }
  });
  await page.goto('/island/#milkbox');
  await page.locator('[data-page=choose]').click();
  await expect(page.locator('#sound')).toBeDisabled();
  await page.locator('[data-action=story0]').click();
  for (let i = 1; i <= 3; i++) {
    await expect(page.locator('h1')).toHaveText(`Letter ${i}`);
    await expect(page.locator('.letter p')).toHaveCount(1);
    await expect(page.locator('fieldset')).toHaveCount(5);
    await expect(page.locator('.summary')).toHaveCount(0);
    await page.locator('[data-action=skip]').click();
    await page.locator('[data-action=advance]').click();
  }
  await expect(page.locator('#feedback')).toBeVisible();
  await expect(page.locator('input')).toHaveCount(0);
  await page.locator('[data-action=noComment]').click();
  await expect(page.locator('.summary details')).toHaveCount(3);
  expect(writes).toEqual([]);
});

test('no WebGL: functional room list', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/island/');
  await page.locator('.ni-list [data-island-place=milkbox]').click();
  await expect(page.locator('[data-page=choose]')).toBeVisible();
});

test('Mentor Table works with E, from a chair and via the tabletop', async ({ page }) => {
  await page.goto('/island/');
  await page.locator('[data-island-place=shop]').click();
  await expect(page.locator('[data-room=interior]')).toBeVisible({ timeout: 15000 });
  await page.keyboard.down('d');
  await page.waitForSelector('[data-near=round]', { timeout: 7000 });
  await page.keyboard.up('d');
  await page.keyboard.press('e');
  await expect(page.locator('#liveSet canvas')).toBeVisible();
  await expect(page.locator('h1')).toHaveText('Mentor Table');
  await page.locator('[data-action=voice1]').click();
  await expect(page.locator('#responses p')).toHaveCount(3);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-room=interior]')).toBeVisible();
  const canvas = page.locator('#islandMount canvas');
  const bounds = await canvas.boundingBox();
  // Projected tabletop centre at the default desktop camera, not the label.
  await canvas.click({ position: { x: bounds!.width * 0.65, y: bounds!.height * 0.565 } });
  await expect(page.locator('#responses')).toBeVisible({ timeout: 10000 });
});

test('milk box paper stays private and cannot prefill the research form', async ({ page }) => {
  await page.goto('/island/#milkbox');
  await expect(page.locator('#liveSet canvas')).toBeVisible();
  await page.locator('#milkNote').fill('A fictional note');
  await page.locator('[data-action=sealMilk]').click();
  await page.locator('[data-action=edit]').click();
  await expect(page.locator('#milkNote')).toHaveValue('A fictional note');
  await page.locator('[data-page=choose]').click();
  await page.locator('[data-action=dismiss]').click();
  await expect(page.locator('#milkNote')).toHaveValue('A fictional note');
  await page.locator('[data-page=choose]').click();
  await page.locator('[data-action=leave-choose]').click();
  await expect(page.locator('#liveSet canvas')).toBeVisible();
  await expect(page.locator('body')).not.toContainText('A fictional note');
  await page.goBack();
  await expect(page.locator('#milkNote')).toHaveValue('');
});

test('lighthouse and sea bench open in 3D on touch screens', async ({ browser, baseURL }) => {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  });
  try {
    await page.goto(new URL('/island/', baseURL!).href);
    for (const id of ['lookout', 'lighthouse', 'beach', 'milkbox']) {
      await page.locator(`[data-island-place=${id}]`).tap();
      await expect(page.locator(`[data-kind=${id}] canvas`)).toBeVisible({ timeout: 10000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
      await page.locator('#stationPanel [data-page=island]').first().tap();
    }
  } finally {
    await page.close();
  }
});
