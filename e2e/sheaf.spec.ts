import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

let problems: string[] = [];
test.beforeEach(({ page, baseURL }) => {
  problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  page.context().on('request', (r) => { if (/^http/.test(r.url()) && new URL(r.url()).origin !== new URL(baseURL!).origin) problems.push(r.url()); });
});
test.afterEach(() => expect(problems).toEqual([]));

const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const sheets = (page: Page) => page.getByRole('option');
const fixture = (name: string) => `e2e/fixtures/${name}.pdf`;
/** Where each page comes from: “trip-plan 3”. With one file, only the page. */
const order = (page: Page) => sheets(page).evaluateAll((list) => list.map((el) => /, page (\d+) of (.+?)\.pdf/.exec(el.getAttribute('aria-label')!)!.slice(1).reverse().join(' ')));

async function open(page: Page, path = 'sheaf/') {
  await page.goto(`./${path}`);
  await expect(page.locator('.tool')).toHaveAttribute('data-ready', 'true');
}
async function add(page: Page, ...names: string[]) { await page.locator('input[type=file]').setInputFiles(names.map(fixture)); }
async function example(page: Page) {
  await open(page);
  await button(page, 'Try an example').click();
  await expect(sheets(page)).toHaveCount(7);
  await expect(page.locator('.tool')).toHaveAttribute('aria-busy', 'false');
}
async function save(page: Page, name = 'Download PDF') {
  const [file] = await Promise.all([page.waitForEvent('download'), button(page, name).click()]);
  return { name: file.suggestedFilename(), bytes: await readFile(await file.path()) };
}
/** The text and rotation of each page of a saved PDF. */
async function read(bytes: Uint8Array, password?: string) {
  const doc = await getDocument({ data: new Uint8Array(bytes), password, verbosity: 0, standardFontDataUrl: 'node_modules/pdfjs-dist/standard_fonts/' }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    pages.push(`${(await page.getTextContent()).items.map((item) => ('str' in item ? item.str : '')).join(' ').trim()} @${page.rotate}`);
  }
  return { pages, doc };
}

test('joins, rotates, moves and deletes @phone', async ({ page }) => {
  await example(page);
  await expect(page.locator('.thumb.done').first()).toBeVisible();
  await expect(page.locator('.hero .mk')).toHaveAttribute('data-mood', 'done');
  await expect(page.getByRole('status')).toHaveText('7 pages');
  await expect(button(page, 'Rotate right')).toBeDisabled();

  await sheets(page).nth(2).click();
  await expect(page.getByRole('status')).toHaveText('1 page selected');
  await button(page, 'Rotate left').click();
  await expect(sheets(page).nth(2)).toHaveAccessibleName('Page 3, page 3 of trip-plan.pdf, rotated 270°');
  await sheets(page).nth(2).click();
  await sheets(page).nth(4).click();
  await button(page, 'Move back').click();
  await sheets(page).nth(3).click();
  await sheets(page).nth(6).click();
  await button(page, 'Delete').click();
  expect(await order(page)).toEqual(['trip-plan 1', 'trip-plan 2', 'trip-plan 3', 'trip-plan 5', 'trip-plan 4', 'tickets 1']);
  expect(await fits(page)).toBe(0);

  const { name, bytes } = await save(page);
  expect(name).toBe('trip-plan-sheaf.pdf');
  const { pages } = await read(bytes);
  expect(pages.map((text) => text.replace(/^(Lisbon|Day \d|.*Map|Boarding pass).* (@\d+)$/, '$1 $2'))).toEqual(
    ['Lisbon @0', 'Day 1 @0', expect.stringMatching(/Map @0$/), 'Day 2 @0', 'Day 3 @0', 'Boarding pass @0']);
});

test('keeps the actions at hand while the pages scroll @phone', async ({ page }) => {
  await example(page);
  await sheets(page).last().scrollIntoViewIfNeeded();
  await sheets(page).last().click();
  await expect(button(page, 'Rotate right')).toBeInViewport();
});

test('undoes and redoes, also with the keyboard', async ({ page }) => {
  await open(page);
  await add(page, 'form');
  await expect(sheets(page)).toHaveCount(3);
  await expect(button(page, 'Undo')).toBeDisabled();
  await sheets(page).nth(0).click();
  await button(page, 'Rotate right').click();
  await button(page, 'Delete').click();
  await expect(sheets(page)).toHaveCount(2);
  await button(page, 'Undo').click();
  await expect(sheets(page).nth(0)).toHaveAccessibleName(/rotated 90°$/);
  await page.keyboard.press('Control+z');
  await expect(sheets(page).nth(0)).toHaveAccessibleName('Page 1, page 1 of form.pdf');
  await page.keyboard.press('Control+Shift+z');
  await page.keyboard.press('Control+y');
  await expect(sheets(page)).toHaveCount(2);
  await button(page, 'Select all').click();
  await button(page, 'Delete').click();
  await expect(page.getByText('There are no pages left.')).toBeVisible();
  await expect(button(page, 'Download PDF')).toBeDisabled();
  await button(page, 'Undo').click();
  await expect(sheets(page)).toHaveCount(2);
});

test('works with the keyboard alone', async ({ page }) => {
  await example(page);
  await sheets(page).first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(sheets(page).nth(1)).toBeFocused();
  await page.keyboard.press('Space');
  await page.keyboard.press('Shift+ArrowRight');
  await expect(page.getByRole('status')).toHaveText('2 pages selected');
  await page.keyboard.press('Alt+ArrowLeft');
  await expect.poll(() => order(page)).toEqual(['trip-plan 2', 'trip-plan 3', 'trip-plan 1', 'trip-plan 4', 'trip-plan 5', 'tickets 1', 'tickets 2']);
  await expect(sheets(page).nth(1)).toBeFocused();
  await page.keyboard.press('r');
  await expect(sheets(page).nth(0)).toHaveAccessibleName(/rotated 90°$/);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('status')).toHaveText('7 pages');
  await page.keyboard.press('End');
  await expect(sheets(page).nth(6)).toBeFocused();
  await page.keyboard.press('Delete');
  await expect(sheets(page)).toHaveCount(6);
  await expect(sheets(page).nth(5)).toBeFocused();
  await page.keyboard.press('Control+a');
  await expect(page.getByRole('status')).toHaveText('6 pages selected');
});

test('moves pages by dragging them', async ({ page }) => {
  await example(page);
  const at = async (n: number, side: number) => { const box = (await sheets(page).nth(n).boundingBox())!; return [box.x + box.width * side, box.y + box.height / 2] as const; };
  const drag = async (from: number, to: number, side: number) => {
    await page.mouse.move(...await at(from, 0.5));
    await page.mouse.down();
    await page.mouse.move(...await at(to, 0.5), { steps: 6 });
    await page.mouse.move(...await at(to, side), { steps: 3 });
    await expect(page.locator('.mark')).toBeVisible();
  };
  await drag(3, 0, 0.2);
  await page.mouse.up();
  expect((await order(page)).slice(0, 4)).toEqual(['trip-plan 4', 'trip-plan 1', 'trip-plan 2', 'trip-plan 3']);
  // Dropping a page does not select it.
  await expect(page.getByRole('status')).toHaveText('7 pages');
  await sheets(page).nth(0).click();
  await sheets(page).nth(1).click();
  await drag(0, 3, 0.8);
  await expect(page.locator('.ghost')).toHaveText('2 pages');
  await page.mouse.up();
  const moved = ['trip-plan 2', 'trip-plan 3', 'trip-plan 4', 'trip-plan 1'];
  expect((await order(page)).slice(0, 4)).toEqual(moved);
  // Escape leaves everything as it was.
  await drag(3, 0, 0.2);
  await page.keyboard.press('Escape');
  await expect(page.locator('.mark')).toHaveCount(0);
  await page.mouse.up();
  expect((await order(page)).slice(0, 4)).toEqual(moved);
});

test('moves a page with a finger, after holding it @phone', async ({ page, isMobile, browserName }) => {
  test.skip(!isMobile || browserName !== 'chromium', 'Needs a touch screen that can be simulated');
  await example(page);
  const [from, to] = [(await sheets(page).nth(0).boundingBox())!, (await sheets(page).nth(3).boundingBox())!];
  const client = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) => client.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const [x, y] = [from.x + from.width / 2, from.y + 60];
  // Without holding, the finger scrolls the page.
  await touch('touchStart', x, y);
  for (let i = 1; i <= 5; i++) await touch('touchMove', x, y - i * 12);
  await touch('touchEnd');
  expect((await order(page))[0]).toBe('trip-plan 1');
  // The page keeps sliding for a moment.
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await page.waitForTimeout(800);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await expect.poll(async () => (await sheets(page).nth(0).boundingBox())!.y).toBeCloseTo(from.y, 0);
  await touch('touchStart', x, y);
  await page.waitForTimeout(450);
  for (let i = 1; i <= 6; i++) await touch('touchMove', x + (to.x + to.width * 0.8 - x) * i / 6, y + (to.y + 60 - y) * i / 6);
  await expect(page.locator('.ghost')).toHaveText('1 page');
  await touch('touchEnd');
  expect((await order(page)).slice(0, 4)).toEqual(['trip-plan 2', 'trip-plan 3', 'trip-plan 4', 'trip-plan 1']);
  await expect(page.getByRole('status')).toHaveText('7 pages');
});

test('downloads a selection, or splits everything in a ZIP', async ({ page }) => {
  await example(page);
  await button(page, 'Select the pages of tickets.pdf').click();
  await expect(page.getByRole('status')).toHaveText('2 pages selected');
  await button(page, 'Split').click();
  const part = await save(page, 'Download only the selected ones');
  expect((await read(part.bytes)).pages).toHaveLength(2);
  if (!await button(page, 'Download ZIP').isVisible()) await button(page, 'Split').click();
  await page.getByLabel('A PDF every').fill('3');
  const { name, bytes } = await save(page, 'Download ZIP');
  expect(name).toBe('trip-plan.zip');
  for (const file of ['trip-plan-1-3.pdf', 'trip-plan-4-6.pdf', 'trip-plan-7.pdf']) expect(bytes.includes(file)).toBe(true);
});

test('starts over while it is saving, and does not mix files added meanwhile', async ({ page }) => {
  await open(page);
  await page.locator('input[type=file]').setInputFiles(Array.from({ length: 20 }, () => fixture('form')));
  await expect(sheets(page)).toHaveCount(60, { timeout: 30_000 });
  await sheets(page).first().click();
  await button(page, 'Rotate right').click();
  const waiting = page.waitForEvent('download');
  await button(page, 'Download PDF').click();
  await add(page, 'signed');
  const { pages } = await read(await readFile(await (await waiting).path()));
  expect([pages.length, pages[0], pages[1]]).toEqual([60, 'Form 1 @90', 'Form 2 @0']);
  await expect(sheets(page)).toHaveCount(62);
  await expect(button(page, 'Download PDF')).toBeEnabled();
  await button(page, 'Split').click();
  await button(page, 'Download ZIP').click();
  await button(page, 'Start over').click();
  await add(page, 'signed');
  await expect(sheets(page)).toHaveCount(2);
  expect((await read((await save(page)).bytes)).pages).toEqual(['Signed 1 @0', 'Signed 2 @0']);
});

test('keeps bookmarks and forms', async ({ page }) => {
  await open(page);
  await add(page, 'form');
  await sheets(page).nth(0).click();
  await button(page, 'Delete').click();
  const { doc, pages } = await read((await save(page)).bytes);
  expect(pages).toEqual(['Form 2 @0', 'Form 3 @0']);
  expect((await doc.getOutline()).map(({ title }) => title)).toEqual(['Chapter 2', 'Chapter 3']);
  // The field and the box that shows it are listed apart.
  expect((await doc.getFieldObjects())?.get('who')).toContainEqual(expect.objectContaining({ value: 'Noa' }));
});

test('opens a protected file, and says what happens to its password', async ({ page }) => {
  await open(page);
  await add(page, 'locked');
  await expect(page.getByLabel('locked.pdf is protected.')).toBeFocused();
  await page.keyboard.type('wrong');
  await page.keyboard.press('Enter');
  await page.getByLabel('That is not the password of locked.pdf.').fill('secret');
  await button(page, 'Open').click();
  await expect(sheets(page)).toHaveCount(3);
  await expect(page.getByText('The new PDF will keep the password.')).toBeVisible();
  await sheets(page).nth(0).click();
  await button(page, 'Rotate right').click();
  const alone = await save(page);
  await expect(read(alone.bytes)).rejects.toThrow('password');
  expect((await read(alone.bytes, 'secret')).pages).toEqual(['Locked 1 @90', 'Locked 2 @0', 'Locked 3 @0']);

  await add(page, 'form');
  await expect(page.getByText('The new PDF will have no password')).toBeVisible();
  expect((await read((await save(page)).bytes)).pages).toEqual(['Locked 1 @90', 'Locked 2 @0', 'Locked 3 @0', 'Form 1 @0', 'Form 2 @0', 'Form 3 @0']);
});

test('can leave a protected file out', async ({ page }) => {
  await open(page);
  await add(page, 'locked', 'form');
  await button(page, 'Leave it out').click();
  await expect(sheets(page)).toHaveCount(3);
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect((await order(page))[0]).toBe('form 1');
});

test('warns about signatures and limits', async ({ page }) => {
  await open(page);
  await add(page, 'signed', 'limited');
  await expect(page.getByText('signed.pdf has a digital signature.')).toBeVisible();
  await expect(page.getByText('The author of limited.pdf limited what can be changed.')).toBeVisible();
  // Without its pages, the warning is not needed.
  await button(page, 'Select the pages of signed.pdf').click();
  await button(page, 'Delete').click();
  await expect(page.getByText('signed.pdf has a digital signature.')).toHaveCount(0);
  expect((await read((await save(page)).bytes)).pages).toEqual(['Limited 1 @0', 'Limited 2 @0']);
});

test('accepts dropped files, and explains what it cannot open', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.items.add(new File(['hello'], 'notes.txt'));
    data.items.add(new File(['%PDF-1.7\nnothing else'], 'broken.pdf'));
    document.body.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: data }));
  });
  await expect(page.getByRole('alert')).toContainText('notes.txt is not a PDF.');
  await expect(page.getByRole('alert')).toContainText('broken.pdf could not be opened.');
  await expect(page.locator('.hero .mk')).toHaveAttribute('data-mood', 'oops');
  await add(page, 'form');
  await expect(sheets(page)).toHaveCount(3);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await button(page, 'Start over').click();
  await expect(page.locator('.drop')).toBeVisible();
});

test('only draws the pages in view', async ({ page }) => {
  await open(page);
  // The same file many times makes a long document.
  await page.locator('input[type=file]').setInputFiles(Array.from({ length: 40 }, () => fixture('form')));
  await expect(sheets(page)).toHaveCount(120, { timeout: 30_000 });
  await expect(page.locator('.thumb.done').first()).toBeVisible();
  expect(await page.locator('.thumb.done').count()).toBeLessThan(80);
  await page.locator('.pages').evaluate((box) => { box.scrollTop = box.scrollHeight; });
  await expect(page.locator('.thumb').last()).toHaveClass(/done/);
  await expect(page.locator('.thumb').first()).not.toHaveClass(/done/);
  expect((await read((await save(page)).bytes)).pages).toHaveLength(120);
});

test('works offline after the first use', async ({ page, context }) => {
  await open(page);
  await expect.poll(() => page.evaluate(async () => !!navigator.serviceWorker.controller && !!(await caches.match(new URL('../__kept/en/sheaf', location.href)))), { timeout: 15_000 }).toBe(true);
  // The reader is stored the first time it is needed.
  await button(page, 'Try an example').click();
  await expect(page.locator('.thumb.done').first()).toBeVisible();
  await save(page);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.tool')).toHaveAttribute('data-ready', 'true');
  await button(page, 'Try an example').click();
  await expect(sheets(page)).toHaveCount(7);
  await expect(page.locator('.thumb.done').first()).toBeVisible();
  expect((await read((await save(page)).bytes)).pages).toHaveLength(7);
});

for (const lang of ['es', 'fr']) {
  test(`fits a small screen in ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page, `${lang}/sheaf/`);
    expect(await fits(page)).toBe(0);
    await page.locator('.foot .primary').click();
    await expect(sheets(page)).toHaveCount(7);
    expect(await fits(page)).toBe(0);
    await page.locator('.menu > button').click();
    expect(await fits(page)).toBe(0);
  });
}
