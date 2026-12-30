import { expect, test, type Page } from '@playwright/test';

const PAGES = ['diffalyze/', 'diffalyze/images/', 'diffalyze/documents/', 'puff/', 'braces/', 'braces/compare/', 'comb/'];
const tool = (page: Page) => page.locator('.tool').evaluate((el) => { const r = el.getBoundingClientRect(); return { top: Math.round(r.top + scrollY), height: Math.round(r.height), bottom: Math.round(r.bottom + scrollY) }; });
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const grip = (page: Page) => page.getByRole('separator');

async function open(page: Page, path: string, width = 1280, height = 800) {
  await page.setViewportSize({ width, height });
  await page.goto(`./${path}`);
  await expect(page.locator('.tool')).toHaveAttribute('data-ready', 'true');
}

for (const path of PAGES) {
  test(`${path} takes the height of the window`, async ({ page }) => {
    for (const [width, height] of [[1280, 800], [1920, 1080], [760, 900]]) {
      await open(page, path, width, height);
      expect((await tool(page)).bottom).toBe(height - 20);
      expect(await fits(page)).toBe(0);
    }
    // The tool does not move when it is used.
    const { top } = await tool(page);
    const example = page.locator('.tool .foot').getByRole('button', { name: 'Try an example' });
    if (await example.count()) {
      await example.click();
      await expect(page.locator('.tool')).toHaveAttribute('data-mode', path === 'braces/' ? 'result' : /.*/);
      expect((await tool(page)).top).toBe(top);
    }
  });
}

test('the edge changes the height, and it is remembered', async ({ page }) => {
  await open(page, 'comb/');
  const before = (await tool(page)).height;
  const box = (await grip(page).boundingBox())!;
  const [x, y] = [box.x + 200, box.y + 8];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 150, { steps: 5 });
  await page.mouse.up();
  expect((await tool(page)).height).toBe(before - 150);
  await page.getByRole('button', { name: 'Try an example' }).click();
  await expect(page.locator('table')).toBeVisible();
  expect((await tool(page)).height).toBe(before - 150);
  await page.reload();
  await expect(page.locator('.tool')).toHaveAttribute('data-ready', 'true');
  expect((await tool(page)).height).toBe(before - 150);
  // Other tools keep theirs.
  await open(page, 'puff/');
  expect((await tool(page)).height).toBe(before);
  await open(page, 'comb/');
  await grip(page).dblclick({ position: { x: 200, y: 8 } });
  expect((await tool(page)).height).toBe(before);
  await page.reload();
  expect((await tool(page)).height).toBe(before);
});

test('holding the edge at the bottom of the window makes the tool taller than it', async ({ page }) => {
  await open(page, 'diffalyze/');
  const before = (await tool(page)).height;
  const box = (await grip(page).boundingBox())!;
  await page.mouse.move(box.x + 200, box.y + 8);
  await page.mouse.down();
  await page.mouse.move(box.x + 200, 796, { steps: 4 });
  // It grows a little with each frame, and a busy server draws few of them.
  await expect.poll(async () => (await tool(page)).height, { timeout: 20_000 }).toBeGreaterThan(before + 200);
  await page.mouse.up();
  const after = (await tool(page)).height;
  await page.waitForTimeout(200);
  expect((await tool(page)).height).toBe(after);
  // Both texts grow with it.
  for (const n of [0, 1]) expect((await page.locator('textarea').nth(n).boundingBox())!.height).toBeGreaterThan(before - 130 + 200);
});

test('the edge works with the keyboard, also after resizing a text box', async ({ page }) => {
  await open(page, 'braces/');
  const before = (await tool(page)).height;
  await page.locator('textarea').evaluate((area) => { area.style.height = '1200px'; });
  await grip(page).focus();
  await page.keyboard.press('Enter');
  expect((await tool(page)).height).toBe(before);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  expect((await tool(page)).height).toBe(before - 80);
  await expect(grip(page)).toHaveAttribute('aria-valuenow', String(before - 80));
  await page.keyboard.press('PageDown');
  expect((await tool(page)).height).toBe(before + 120);
});

test('expands until nothing else is shown, and comes back', async ({ page }) => {
  await open(page, 'braces/');
  await page.getByRole('button', { name: 'Try an example' }).click();
  await page.getByRole('button', { name: 'Expand', exact: true }).click();
  await expect(page.locator('header.top')).toBeHidden();
  await expect(page.locator('footer')).toBeHidden();
  await expect(page.locator('.faq')).toBeHidden();
  expect((await tool(page)).bottom).toBe(780);
  expect((await tool(page)).height).toBeGreaterThan(700);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(800);
  await page.getByRole('button', { name: 'Reduce' }).click();
  await expect(page.locator('header.top')).toBeVisible();
  await page.getByRole('button', { name: 'Expand', exact: true }).click();
  await page.locator('textarea').press('Escape');
  await expect(page.locator('header.top')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Expand', exact: true })).toBeFocused();
});

test('Escape first closes what is open', async ({ page }) => {
  await open(page, 'diffalyze/');
  await page.getByRole('button', { name: 'Try an example' }).click();
  await page.getByRole('button', { name: 'Expand', exact: true }).click();
  // A comparison is as tall as it needs: there is no edge to drag.
  await expect(grip(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Options' }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.panel')).toHaveCount(0);
  await expect(page.locator('header.top')).toBeHidden();
  await page.getByRole('button', { name: 'History' }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.locator('header.top')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('header.top')).toBeVisible();
});

test('small screens keep their own layout @phone', async ({ page }) => {
  await open(page, 'comb/', 390, 800);
  await expect(page.getByRole('button', { name: 'Expand', exact: true })).toHaveCount(0);
  await expect(grip(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Try an example' })).toBeInViewport({ ratio: 1 });
  // Tools with little content keep their height on any screen.
  await open(page, 'hoot/');
  await expect(page.getByRole('button', { name: 'Expand', exact: true })).toHaveCount(0);
});
