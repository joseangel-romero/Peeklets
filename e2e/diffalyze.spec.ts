import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const problems: string[] = [];
test.beforeEach(({ page }) => {
  problems.length = 0;
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
});
test.afterEach(() => expect(problems).toEqual([]));

async function open(page: Page, path = '') {
  await page.goto(`./diffalyze/${path}`);
  await expect(page.locator('.tool')).toHaveAttribute('data-ready', 'true');
}
async function compare(page: Page, a: string, b: string) {
  await page.locator('#text-a').fill(a);
  await page.locator('#text-b').fill(b);
  await page.getByRole('button', { name: 'Compare', exact: true }).click();
}

test('compares, merges and undoes @phone', async ({ page, isMobile }) => {
  await open(page);
  await compare(page, 'one\ntwo\nthree', 'one\n2\nthree');
  await expect(page.locator('.stats')).toContainText('1 changed');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (isMobile) return;
  await page.getByRole('button', { name: 'Copy this change to the right' }).click();
  await expect(page.locator('.verdict')).toHaveText('The two texts are identical.');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('.stats')).toContainText('1 changed');
});

test('edits a line in place', async ({ page }) => {
  await open(page);
  await compare(page, 'alpha beta\nend', 'alpha gamma\nend');
  await page.locator('.code.ins').dblclick();
  await page.getByRole('textbox', { name: /Edit line/ }).fill('alpha beta');
  await page.keyboard.press('Enter');
  await expect(page.locator('.verdict')).toBeVisible();
});

test('applies ignore options and flags a bad pattern', async ({ page }) => {
  await open(page);
  await compare(page, 'Hello World', 'hello   world');
  await page.getByRole('button', { name: 'Options' }).click();
  await page.getByLabel('Whitespace').check();
  await page.getByLabel('Upper and lower case').check();
  await expect(page.locator('.verdict')).toHaveText('No differences with your current ignore options.');
  await page.getByLabel('Text matching a pattern').fill('(');
  await expect(page.locator('#pattern-hint')).toContainText('not a valid');
});

test('share link reproduces the comparison without a server', async ({ page, context }) => {
  // Not every browser lets a test read the clipboard.
  await page.addInitScript(() => { navigator.clipboard.writeText = async (text) => { document.documentElement.dataset.copied = text; }; });
  await open(page);
  await compare(page, 'one ñ', 'two ñ');
  await page.getByRole('button', { name: 'Export' }).click();
  await page.getByRole('button', { name: 'Copy share link' }).click();
  await expect(page.locator('.toast')).toContainText('Link copied');
  const url = await page.evaluate(() => document.documentElement.dataset.copied!);
  const other = await context.newPage();
  await other.goto(url);
  await expect(other.locator('.code.del')).toContainText('one ñ');
  await expect(other.locator('.code.ins')).toContainText('two ñ');
});

test('downloads a patch', async ({ page }) => {
  await open(page);
  await compare(page, 'a\n', 'b\n');
  await page.getByRole('button', { name: 'Export' }).click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download .patch' }).click()]);
  expect(await readFile(await file.path(), 'utf8')).toBe('--- original\n+++ changed\n@@ -1,1 +1,1 @@\n-a\n+b\n');
});

test('history restores a comparison', async ({ page }) => {
  await open(page);
  await compare(page, 'first', 'second');
  // Saving finishes shortly after the result appears.
  await expect(async () => {
    await page.getByRole('button', { name: 'History' }).click();
    try { await expect(page.locator('dialog .pick')).toBeVisible({ timeout: 500 }); } finally { await page.keyboard.press('Escape'); }
  }).toPass();
  await page.reload();
  await page.getByRole('button', { name: 'History' }).click();
  await page.locator('dialog .pick').first().click();
  await expect(page.locator('.code.del')).toContainText('first');
});

test('stays usable with 50,000 lines and jumps to the last change', async ({ page }) => {
  await open(page);
  const lines = Array.from({ length: 50_000 }, (_, i) => `row ${i} of the export`);
  const changed = [...lines];
  changed[10] += ' edited';
  changed[49_990] += ' edited';
  const files = [lines, changed].map((l, i) => ({ name: `${i}.txt`, mimeType: 'text/plain', buffer: Buffer.from(l.join('\n')) }));
  await page.locator('input[type=file]').first().setInputFiles(files);
  await expect(page.locator('.stats')).toContainText('2 changed');
  await page.getByRole('button', { name: 'Options' }).click();
  await page.getByLabel('Hide unchanged lines').uncheck();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Alt+ArrowUp');
  await expect(page.locator('.row.active').first()).toBeInViewport();
  await expect(page.locator('.row.active').first()).toContainText('49990');
});

test('a slow file never replaces a newer one', async ({ page }) => {
  await page.addInitScript(() => {
    const read = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = async function () {
      if (this.name === 'slow.txt') await new Promise((done) => setTimeout(done, 600));
      document.documentElement.dataset.read = this.name;
      return read.call(this);
    };
  });
  await open(page);
  const pick = (name: string) => page.locator('input[type=file]').first().setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(name) });
  await pick('slow.txt');
  await pick('quick.txt');
  await expect(page.locator('html')).toHaveAttribute('data-read', 'slow.txt');
  await expect(page.locator('.btn.primary')).toHaveText('Compare');
  await expect(page.locator('#text-a')).toHaveValue('quick.txt');
});

test('finds text inside hidden lines', async ({ page }) => {
  await open(page);
  const lines = Array.from({ length: 200 }, (_, i) => `row ${i}`);
  await compare(page, lines.join('\n'), [...lines, 'extra'].join('\n'));
  await expect(page.locator('.stats')).toBeVisible();
  await page.getByRole('searchbox').fill('row 57');
  await page.keyboard.press('Enter');
  await expect(page.locator('.hit').first()).toBeInViewport();
});

test('long lines scroll to their end without wrapping', async ({ page }) => {
  await open(page);
  const long = 'word '.repeat(80);
  await compare(page, `${long}one`, `${long}two`);
  await page.getByRole('button', { name: 'Options' }).click();
  await page.getByLabel('Wrap long lines').uncheck();
  for (const view of ['Side by side', 'Unified']) {
    await page.getByRole('button', { name: view }).click();
    await page.locator('.hscroll').evaluate((el) => { el.scrollLeft = 1e6; });
    await expect.poll(() => page.evaluate(() => {
      const code = document.querySelector('.code.ins')!;
      return code.getBoundingClientRect().right - code.querySelector('.text')!.getBoundingClientRect().right;
    })).toBeGreaterThan(0);
  }
});

test('compares a PDF with a Word file', async ({ page }) => {
  await open(page, 'documents/');
  await page.locator('input[type=file]').first().setInputFiles([
    { name: 'contract.pdf', mimeType: 'application/pdf', buffer: await readFile('e2e/fixtures/contract.pdf') },
    { name: 'contract.docx', mimeType: 'application/octet-stream', buffer: await readFile('e2e/fixtures/contract.docx') },
  ]);
  await expect(page.locator('.stats')).toHaveText('1 changed');
  await expect(page.locator('.code.del .chg')).toHaveText('30');
});

test('compares images @phone', async ({ page }) => {
  await open(page, 'images/');
  await page.getByRole('button', { name: 'Try an example' }).click();
  await expect(page.locator('.result')).toContainText('% of pixels differ');
  await page.getByRole('button', { name: 'Difference' }).click();
  await expect(page.locator('.canvas img')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('works offline after the first visit', async ({ page, context }) => {
  await open(page);
  // The section is stored in the background, right after the page loads.
  await expect.poll(() => page.evaluate(async () => !!navigator.serviceWorker.controller && !!(await caches.match(new URL('../__kept/en/diffalyze', location.href))))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.tool')).toHaveAttribute('data-ready', 'true');
  await compare(page, 'a', 'b');
  await expect(page.locator('.stats')).toBeVisible();
});

for (const path of ['es/diffalyze/', 'fr/diffalyze/images/', 'es/privacy/', 'es/diffalyze/documents/']) {
  test(`renders ${path}`, async ({ page }) => {
    await page.goto(`./${path}`);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', new RegExp(`${path}$`));
  });
}
