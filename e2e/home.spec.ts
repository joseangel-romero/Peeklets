import { expect, test, type Page } from '@playwright/test';

let problems: string[] = [];
test.beforeEach(({ page }) => {
  problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
});
test.afterEach(() => expect(problems).toEqual([]));

const visibleTiles = (page: Page) => page.locator('.tile:visible h3').allTextContents();
const drag = (page: Page, type: string, name: string, mime = '') => page.evaluate(([type, name, mime]) => {
  const data = new DataTransfer();
  data.items.add(new File(['x'], name, { type: mime }));
  document.body.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data }));
}, [type, name, mime]);

for (const [path, lang, heading] of [['./', 'en', 'Little tools'], ['./es/', 'es', 'Pequeñas herramientas'], ['./fr/', 'fr', 'De petits outils']]) {
  test(`${lang}: shows the whole family and fits the screen`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('h1')).toContainText(heading);
    await expect(page.locator('.tile')).toHaveCount(9);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });
}

test('filters tools and opens Diffalyze on the right page', async ({ page }) => {
  await page.goto('./');
  const button = page.getByRole('button', { name: 'An image' });
  await button.click();
  expect(await visibleTiles(page)).toEqual(['Diffalyze', 'Puff', 'Blot', 'Quirk']);
  await expect(page.getByRole('status')).toHaveText('4 tools for this, 4 ready to use.');
  await expect(page.getByRole('link', { name: 'Open Diffalyze' })).toHaveAttribute('href', /\/diffalyze\/images\/$/);
  await button.click();
  await expect(page.locator('.tile:visible')).toHaveCount(9);
  await page.getByRole('button', { name: 'A recording' }).click();
  await expect(page.getByRole('status')).toHaveText('1 tool for this, 1 ready to use.');
  await page.getByRole('button', { name: 'Show all' }).click();
  await expect(page.locator('.tile:visible')).toHaveCount(9);
});

test('recognises a dropped file by its name', async ({ page }) => {
  await page.goto('./');
  await drag(page, 'dragenter', 'data.csv');
  await expect(page.locator('body')).toHaveClass(/dragging/);
  await drag(page, 'drop', 'data.csv');
  await expect(page.locator('body')).not.toHaveClass(/dragging/);
  expect(await visibleTiles(page)).toEqual(['Diffalyze', 'Comb']);
  await drag(page, 'dragenter', 'data.zip');
  await drag(page, 'drop', 'data.zip');
  await expect(page.getByRole('status')).toContainText('Nobody here knows');
  await expect(page.locator('.tile:visible')).toHaveCount(9);
});

test('a mascot leads to its tool, even when it was filtered out', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'JSON' }).click();
  await page.locator('.cast li[data-tool=squawk] a').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#squawk')).toBeInViewport();
});

test('remembers the theme', async ({ page }) => {
  await page.goto('./');
  await page.locator('#theme').click();
  const theme = await page.locator('html').getAttribute('data-theme');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme!);
});

test('stays still when motion is reduced', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await page.mouse.move(10, 10);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await expect(page.locator('.mk-watching')).toHaveCount(0);
});

test('keeps the language from the home page to Diffalyze and back', async ({ page }) => {
  await page.goto('./es/');
  await page.locator('#diffalyze .btn').click();
  await expect(page).toHaveURL(/\/es\/diffalyze\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  // Firefox writes an error for each font that is still arriving when the page changes.
  await page.waitForLoadState('load');
  await page.evaluate(() => document.fonts.ready.then(() => {}));
  await page.getByRole('link', { name: 'Peeklets' }).click();
  await expect(page).toHaveURL(/\/es\/$/);
});

test('loads only its own code', async ({ page }) => {
  const scripts: string[] = [];
  page.on('response', (r) => { if (r.request().resourceType() === 'script') scripts.push(r.url()); });
  await page.goto('./');
  await page.waitForLoadState('load');
  expect(scripts.filter((url) => /svelte|client|TextCompare|Icon/i.test(url))).toEqual([]);
});
