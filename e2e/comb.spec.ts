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

const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const count = (page: Page) => page.locator('.name span');
const tab = (page: Page, name: string) => page.locator('.tabs').getByRole('button', { name }).click();
/** What the table shows, without the number of the line. */
const cells = (page: Page) => page.locator('tbody tr:not(.gap)').evaluateAll((rows) => rows.map((row) => [...row.querySelectorAll('td:not(.line)')].map((cell) => cell.textContent!.trim())));

async function open(page: Page, path = 'comb/') {
  await page.goto(`./${path}`);
  await expect(page.locator('.tool')).toHaveAttribute('data-ready', 'true');
}
async function load(page: Page, content: string | Buffer, name = 'list.csv') {
  await page.locator('input[type=file]').setInputFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(content as string) });
  await expect(page.locator('.name strong')).toHaveText(name);
}
async function save(page: Page) {
  const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Download').click()]);
  return { name: file.suggestedFilename(), text: await readFile(await file.path(), 'utf8') };
}

test('repairs the example step by step @phone', async ({ page }) => {
  await open(page);
  await button(page, 'Try an example').click();
  await expect(count(page)).toHaveText('8 rows · 6 columns');
  await expect(page.locator('.hero .mk')).toHaveAttribute('data-mood', 'done');

  // The preview shows both values, and nothing has changed yet.
  await button(page, 'See: Broken accents').click();
  await expect(page.locator('tbody tr')).toHaveCount(3);
  await expect(page.locator('tbody tr').first()).toContainText('MÃ¡laga Málaga');
  await expect(page.locator('.data')).toBeInViewport();
  await button(page, 'Show all').click();
  await expect(page.locator('tbody tr')).toHaveCount(8);

  await button(page, 'Repair: Broken accents').click();
  await expect(page.getByRole('status')).toHaveText('3 cells repaired');
  await button(page, 'Remove: Extra spaces').click();
  await button(page, 'Remove: Empty rows').click();
  await button(page, 'See: Repeated rows').click();
  await expect(page.locator('tbody tr')).toHaveCount(2);
  await expect(page.locator('tbody tr.out')).toHaveCount(1);
  await button(page, 'Remove: Repeated rows').click();
  await expect(count(page)).toHaveText('6 rows · 6 columns');
  // Another date of the column has the day first, so the answer comes selected.
  await expect(page.getByRole('radio', { name: '3 April' })).toBeChecked();
  await button(page, 'Unify: Dates in “joined”').click();
  await expect(page.getByText('They are already like this.')).toBeVisible();
  await expect(page.getByText('Nothing else to repair.')).toBeVisible();
  expect(await fits(page)).toBe(0);

  const { name, text } = await save(page);
  expect(name).toBe('customers-comb.csv');
  expect(text).toBe(['\ufeffcode;customer;city;joined;phone;total', '00123;José Pérez;Málaga;2026-03-14;+34 600 111 222;120,50', '00124;Zoé Martin;Lyon;2026-03-14;+33 6 11 22 33 44;80,00',
    '00125;Noa Ruiz;Logroño;2026-04-03;+34 600 333 444;45,10', '00126;Emma Brown;Leeds;2026-04-03;+44 7700 900123;210,00', '00127;Björn Berg;Malmö;2026-04-28;+46 70 123 45 67;15,75',
    '00128;Aoife Kelly;Cork;2026-05-06;+353 85 012 3456;99,90', ''].join('\r\n'));
});

test('undoes and redoes, also with the keyboard', async ({ page }) => {
  await open(page);
  await load(page, 'a,b\n1,2\n1,2\n,\n');
  await button(page, 'Remove: Repeated rows').click();
  await button(page, 'Remove: Empty rows').click();
  await expect(count(page)).toHaveText('1 row · 2 columns');
  await button(page, 'Undo').click();
  await expect(count(page)).toHaveText('2 rows · 2 columns');
  await page.keyboard.press('Control+z');
  await expect(count(page)).toHaveText('3 rows · 2 columns');
  await expect(button(page, 'Undo')).toBeDisabled();
  await page.keyboard.press('Control+Shift+z');
  await page.keyboard.press('Control+y');
  await expect(count(page)).toHaveText('1 row · 2 columns');
  await expect(button(page, 'Redo')).toBeDisabled();
});

test('does not decide on doubtful dates', async ({ page }) => {
  await open(page);
  await load(page, 'day,n\n03/04/2026,1\n05/06/2026,2\n');
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(button(page, 'Unify: Dates in “day”')).toBeDisabled();
  await page.getByRole('radio', { name: '4 March' }).check();
  await page.getByLabel('Write them as').selectOption({ label: 'day/month/year' });
  await button(page, 'See: Dates in “day”').click();
  await expect(page.locator('tbody tr').first()).toContainText('03/04/2026 04/03/2026');
  await button(page, 'Unify: Dates in “day”').click();
  expect(await cells(page)).toEqual([['04/03/2026', '1'], ['06/05/2026', '2']]);
  // The answer is known now, whatever the format.
  await expect(page.getByText('They are already like this.')).toBeVisible();
  await expect(page.getByRole('radio', { name: '4 March' })).toBeChecked();
});

test('chooses, renames and moves columns @phone', async ({ page }) => {
  await open(page);
  await load(page, 'id,name,town\n1,Noa,Lyon\n2,Noa,Lyon\n');
  await tab(page, 'Columns');
  await page.getByRole('checkbox', { name: 'Keep id' }).uncheck();
  await page.getByRole('textbox', { name: 'Name of column 3' }).fill('city');
  await page.getByRole('textbox', { name: 'Name of column 3' }).press('Enter');
  await button(page, 'Move city back').click();
  await expect(button(page, 'Move city back')).toBeFocused();
  await expect(page.locator('thead th')).toHaveText(['Line', 'city', 'name']);
  // Without the id, both rows are the same.
  await tab(page, 'Fixes');
  await button(page, 'Remove: Repeated rows').click();
  expect((await save(page)).text).toBe('\ufeffcity,name\r\nLyon,Noa\r\n');
  await tab(page, 'Columns');
  await button(page, 'Keep none').click();
  await expect(button(page, 'Download')).toBeDisabled();
  await button(page, 'Undo').click();
  await expect(button(page, 'Download')).toBeEnabled();
  expect(await fits(page)).toBe(0);
});

test('finds rows with the same value in one column', async ({ page }) => {
  await open(page);
  await load(page, 'mail,n\na@x.com,1\nb@x.com,2\na@x.com,3\n,4\n,5\n');
  await expect(page.getByText('None.')).toBeVisible();
  await page.getByLabel('Equal in').selectOption({ label: 'mail' });
  await button(page, 'Remove: Repeated rows').click();
  expect(await cells(page)).toEqual([['a@x.com', '1'], ['b@x.com', '2'], ['', '4'], ['', '5']]);
});

test('reads the file in another way, and remembers how to save', async ({ page }) => {
  await open(page);
  // “é” as old Macs wrote it, and a title above the names.
  await load(page, Buffer.concat([Buffer.from('Sales\n\nname;n;x\nJos'), Buffer.from([0x8e]), Buffer.from(';=1+1;+34 600\n')]));
  await expect(page.getByText('Left out: 2 rows')).toBeVisible();
  await tab(page, 'File');
  await page.getByLabel('Encoding').selectOption({ label: 'Old Mac' });
  await expect(page.locator('tbody td').nth(1)).toHaveText('José');
  await page.getByLabel('Column names').selectOption({ label: 'It has none' });
  await expect(count(page)).toHaveText('4 rows · 3 columns');
  await button(page, 'Undo').click();
  await expect(count(page)).toHaveText('1 row · 3 columns');
  await expect(page.getByText('1 cell starts like a formula')).toBeVisible();
  await page.getByLabel('Separator').nth(1).selectOption({ label: 'Comma' });
  await page.getByLabel('Show accents correctly in Excel').uncheck();
  expect((await save(page)).text).toBe("name,n,x\r\nJosé,'=1+1,+34 600\r\n");
  await page.getByLabel('Neutralise formulas').uncheck();
  expect((await save(page)).text).toBe('name,n,x\r\nJosé,=1+1,+34 600\r\n');
  // Preferences are remembered; the file is not.
  await page.reload();
  await expect(page.locator('.drop')).toBeVisible();
  await load(page, 'a;b\n=1;2\n');
  expect((await save(page)).text).toBe('a,b\r\n=1,2\r\n');
});

test('warns about what it cannot repair', async ({ page }) => {
  await open(page);
  await load(page, 'a;b;c\n1;"two;3\n4;5\n6;M\ufffdlaga;7\n');
  await expect(page.getByText('A quote is never closed on line 2.')).toBeVisible();
  await expect(page.getByText('1 row with more or fewer cells')).toBeVisible();
  await expect(page.getByText('They cannot be recovered.')).toBeVisible();
  await expect(count(page)).toHaveText('3 rows · 3 columns');
  await button(page, 'See: Uneven rows').click();
  expect(await cells(page)).toEqual([['4', '5', '']]);
});

test('accepts dropped and pasted tables, and explains what it cannot open', async ({ page }) => {
  await open(page);
  const send = (type: 'paste' | 'drop', what: { text?: string; name?: string }) => page.evaluate(([type, { text, name }]) => {
    const data = new DataTransfer();
    if (name) data.items.add(new File([new Uint8Array([80, 75, 3, 4, 0, 0])], name)); else data.setData('text/plain', text!);
    const event = type === 'paste' ? new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: data }) : new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: data });
    // Firefox leaves out the data of invented events.
    if (event instanceof ClipboardEvent && !event.clipboardData?.types.length) Object.defineProperty(event, 'clipboardData', { value: data });
    document.body.dispatchEvent(event);
  }, [type, what] as const);
  await send('drop', { name: 'book.xlsx' });
  await expect(page.getByRole('alert')).toContainText('book.xlsx is an Excel file.');
  await expect(page.locator('.hero .mk')).toHaveAttribute('data-mood', 'oops');
  await send('drop', { name: 'photo.csv' });
  await expect(page.getByRole('alert')).toHaveText('photo.csv is not a text file.');
  await send('paste', { text: '  \n' });
  await expect(page.getByRole('alert')).toHaveText('There is no table here.');
  await send('paste', { text: 'a\tb\n00123\t2\n' });
  await expect(page.locator('.name strong')).toHaveText('Pasted table');
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(await cells(page)).toEqual([['00123', '2']]);
  expect((await save(page)).name).toBe('data-comb.tsv');
  await button(page, 'Close').click();
  await expect(page.locator('.drop')).toBeVisible();
});

test('scrolls through a large file without drawing it whole', async ({ page }) => {
  await open(page);
  await load(page, `id,name,note\n${Array.from({ length: 120_000 }, (_, i) => `${i},Person ${i},some words to fill the cell`).join('\n')}\n`);
  await expect(count(page)).toHaveText('120,000 rows · 3 columns');
  expect(await page.locator('tbody tr').count()).toBeLessThan(80);
  await page.locator('.scroll').evaluate((box) => { box.scrollTop = box.scrollHeight; });
  await expect(page.locator('tbody')).toContainText('Person 119999');
  await page.locator('.scroll').evaluate((box) => { box.scrollTop = 60_000 * 36; });
  await expect(page.locator('tbody')).toContainText('Person 60000');
  expect(await page.locator('tbody tr').count()).toBeLessThan(80);
});

test('works offline after the first visit', async ({ page, context }) => {
  await open(page);
  await expect.poll(() => page.evaluate(async () => !!navigator.serviceWorker.controller && !!(await caches.match(new URL('../__kept/en/comb', location.href)))), { timeout: 15_000 }).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.tool')).toHaveAttribute('data-ready', 'true');
  await button(page, 'Try an example').click();
  await expect(count(page)).toHaveText('8 rows · 6 columns');
});

for (const lang of ['es', 'fr']) {
  test(`fits a small screen in ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page, `${lang}/comb/`);
    expect(await fits(page)).toBe(0);
    await page.locator('.foot .primary').click();
    for (let n = 0; n < 3; n++) {
      await page.locator('.tabs button').nth(n).click();
      expect(await fits(page)).toBe(0);
    }
  });
}
