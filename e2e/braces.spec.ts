import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

let problems: string[] = [];
test.beforeEach(({ page, baseURL }) => {
  problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  page.context().on('request', (r) => { if (/^http/.test(r.url()) && new URL(r.url()).origin !== new URL(baseURL!).origin) problems.push(r.url()); });
});
test.afterEach(() => expect(problems).toEqual([]));

const box = (page: Page, n = 0) => page.locator('textarea').nth(n);
const view = (page: Page, name: string) => page.locator('.output .seg').getByRole('button', { name, exact: true }).click();
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function open(page: Page, path = 'braces/') {
  await page.goto(`./${path}`);
  await expect(page.locator('.tool')).toHaveAttribute('data-ready', 'true');
}
async function save(page: Page) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download' }).click()]);
  return { name: file.suggestedFilename(), text: await readFile(await file.path(), 'utf8') };
}

test('formats, minifies and keeps long numbers @phone', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('button', { name: 'Download' })).toBeDisabled();
  await box(page).fill('{"b":12345678901234567890,"a":[1.10,{}]}');
  await expect(page.locator('.tree')).toContainText('12345678901234567890');
  await expect(page.locator('.warning')).toContainText('many programs round them');
  await expect(page.locator('.hero .mk')).toHaveAttribute('data-mood', 'done');
  await view(page, 'Formatted');
  await page.getByLabel('Sort keys').check();
  await page.getByLabel('Indent').selectOption('4');
  expect(await save(page)).toEqual({ name: 'data.json', text: '{\n    "a": [\n        1.10,\n        {}\n    ],\n    "b": 12345678901234567890\n}' });
  await view(page, 'Minified');
  await expect(page.locator('.output pre')).toHaveText('{"a":[1.10,{}],"b":12345678901234567890}');
  expect(await fits(page)).toBe(0);
  // Preferences are remembered; the document is not.
  await page.reload();
  await expect(page.locator('.output .seg [aria-pressed=true]')).toHaveText('Minified');
  await expect(box(page)).toHaveValue('');
});

test('explains a mistake and goes to it @phone', async ({ page }) => {
  await open(page);
  await box(page).fill(`{\n${'  "k": 1,\n'.repeat(80)}  "ok": True\n}`);
  const mistake = page.getByRole('alert');
  await expect(mistake).toContainText('Line 82, column 9');
  await expect(mistake).toContainText('“True” is written as in Python. In JSON it is true.');
  await expect(page.locator('.hero .mk')).toHaveAttribute('data-mood', 'oops');
  await expect(page.getByRole('button', { name: 'Download' })).toBeDisabled();
  await page.getByRole('button', { name: 'Go to the error' }).click();
  const place = await box(page).evaluate((area: HTMLTextAreaElement) => ({ text: area.value.slice(area.selectionStart, area.selectionEnd), focused: document.activeElement === area, seen: (() => { const y = 81 * parseFloat(getComputedStyle(area).lineHeight) + 14 - area.scrollTop; return y > 0 && y < area.clientHeight; })() }));
  expect(place).toEqual({ text: 'T', focused: true, seen: true });
  expect(await fits(page)).toBe(0);
});

test('unfolds the tree, also with the keyboard', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Try an example' }).click();
  await expect(page.locator('.tree')).toContainText('Owl pin');
  await page.getByRole('button', { name: 'Collapse' }).click();
  await expect(page.locator('.tree')).not.toContainText('Owl pin');
  // The example is not read again a moment later, which would unfold everything.
  await page.waitForTimeout(400);
  await expect(page.locator('.tree')).not.toContainText('Owl pin');
  await page.getByRole('button', { name: /items: .*3 items/ }).press('Enter');
  await page.getByRole('button', { name: /^2: / }).press('Enter');
  await expect(page.locator('.tree')).toContainText('Owl pin');
  await box(page).fill(JSON.stringify(Array.from({ length: 450 }, (_, i) => i)));
  await expect(page.locator('.tree li')).toHaveCount(102);
  await page.getByRole('button', { name: 'Show 350 more' }).click();
  await expect(page.locator('.tree li')).toHaveCount(451);
});

test('turns a list into CSV', async ({ page }) => {
  await open(page);
  await box(page).fill('{"few":[1],"people":[{"name":"Íñigo, A.","home":{"city":"Lima"}},{"name":"=1+1","age":-3}]}');
  await view(page, 'CSV');
  await expect(page.locator('th')).toHaveText(['name', 'home.city', 'age']);
  const { name, text } = await save(page);
  expect(name).toBe('data.csv');
  expect(text).toBe('\ufeffname,home.city,age\r\n"Íñigo, A.",Lima,\r\n\'=1+1,,-3\r\n');
  await page.getByLabel('List').selectOption('few');
  await expect(page.locator('th')).toHaveText(['value']);
  await box(page).fill('{"a":{}}');
  await expect(page.locator('td')).toHaveText(['{}']);
  await box(page).fill('3');
  await expect(page.locator('.part')).toContainText('no list');
});

test('opens large files without freezing', async ({ page }) => {
  await open(page);
  const text = JSON.stringify(Array.from({ length: 60_000 }, (_, i) => ({ id: i, name: `Name ${i}`, on: true })));
  await page.locator('input[type=file]').setInputFiles({ name: 'big.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await expect(page.locator('.source')).toContainText('too large to edit');
  await expect(page.locator('.tree')).toContainText('60,000 items', { timeout: 15_000 });
  await view(page, 'Formatted');
  await expect(page.locator('.output')).toContainText('Only the beginning is shown');
  const saved = await save(page);
  expect(JSON.parse(saved.text)).toHaveLength(60_000);
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(box(page)).toBeVisible();
});

test('accepts dropped files and rejects what is not text', async ({ page }) => {
  await open(page);
  const drop = (name: string, bytes: number[]) => page.evaluate(([name, bytes]) => {
    const data = new DataTransfer();
    data.items.add(new File([Uint8Array.from(bytes as number[])], name as string));
    const event = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'dataTransfer', { value: data });
    document.querySelector('.source')!.dispatchEvent(event);
  }, [name, bytes] as const);
  await drop('a.json', [...Buffer.from('{"ok":1}')]);
  await expect(box(page)).toHaveValue('{"ok":1}');
  await drop('b.png', [137, 80, 78, 71, 0, 0]);
  await expect(page.getByRole('alert')).toContainText('b.png could not be read');
  await expect(box(page)).toHaveValue('{"ok":1}');
});

test('never saves an earlier result', async ({ page }) => {
  await open(page);
  await box(page).fill('[1]');
  await expect(page.getByRole('button', { name: 'Download' })).toBeEnabled();
  const enabled = await page.evaluate(async () => {
    const area = document.querySelector('textarea')!;
    area.value = '[2]';
    area.dispatchEvent(new Event('input', { bubbles: true }));
    await Promise.resolve();
    return !(document.querySelector('.foot .primary') as HTMLButtonElement).disabled;
  });
  expect(enabled).toBe(false);
  await expect(page.getByRole('button', { name: 'Download' })).toBeEnabled();
});

test('compares regardless of key order @phone', async ({ page }) => {
  await open(page, 'braces/compare/');
  await page.getByRole('button', { name: 'Try an example' }).click();
  await expect(page.locator('.summary')).toHaveText('3 differences');
  await expect(page.locator('.result li b')).toHaveText(['name', 'colours[1]', 'stock.lima']);
  expect(await fits(page)).toBe(0);
  await box(page, 0).fill('{"a":1,"b":[1.0]}');
  await box(page, 1).fill('{"b":[1],"a":1}');
  await expect(page.locator('.summary')).toHaveText('They say the same.');
  await box(page, 1).fill('{"b":[1],"a":1,}');
  await expect(page.getByRole('alert')).toContainText('The changed one has an error');
  await expect(page.locator('.summary')).toBeHidden();
});

test('works offline after the first visit', async ({ page, context }) => {
  await open(page);
  await expect.poll(() => page.evaluate(async () => !!navigator.serviceWorker.controller && !!(await caches.match(new URL('../__kept/en/braces', location.href)))), { timeout: 15_000 }).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Try an example' }).click();
  await expect(page.locator('.tree')).toContainText('Owl pin');
  await page.getByRole('link', { name: 'Compare' }).click();
  await page.getByRole('button', { name: 'Try an example' }).click();
  await expect(page.locator('.summary')).toHaveText('3 differences');
});

for (const lang of ['es', 'fr']) {
  test(`fits a small screen in ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page, `${lang}/braces/`);
    await page.locator('.foot .btn').first().click();
    await expect(page.locator('.tree')).toBeVisible();
    for (const button of await page.locator('.output .seg button').all()) { await button.click(); expect(await fits(page)).toBe(0); }
    await box(page).fill('{"a": Verdadero}');
    await expect(page.getByRole('alert')).toBeVisible();
    expect(await fits(page)).toBe(0);
    await open(page, `${lang}/braces/compare/`);
    await page.locator('.foot .primary').click();
    await expect(page.locator('.summary')).toBeVisible();
    expect(await fits(page)).toBe(0);
  });
}
