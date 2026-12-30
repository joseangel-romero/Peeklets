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
const clean = (page: Page) => page.getByRole('region', { name: 'Clean text' });
const status = (page: Page) => page.locator('.count');
const boxes = (page: Page) => page.locator('.box');

async function open(page: Page, path = 'blot/') {
  await page.goto(`./${path}`);
  await expect(page.locator('.tool')).toHaveAttribute('data-ready', 'true');
}
async function write(page: Page, text: string) {
  await page.getByLabel('Your text').fill(text);
  await button(page, 'Find personal data').click();
  await expect(clean(page)).toBeVisible();
}
const file = (page: Page) => page.locator('input[type=file]');
async function save(page: Page) {
  const [saved] = await Promise.all([page.waitForEvent('download'), button(page, 'Download').click()]);
  return { name: saved.suggestedFilename(), bytes: await readFile(await saved.path()) };
}
/** A picture made of one colour, as a file. */
async function picture(page: Page, name: string, type: string, w = 400, h = 200) {
  const data = await page.evaluate(([type, w, h]) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(0, 0, w, h);
    return canvas.toDataURL(type).split(',')[1];
  }, [type, w, h] as const);
  await file(page).setInputFiles({ name, mimeType: type, buffer: Buffer.from(data, 'base64') });
  await expect(page.locator('.page canvas')).toHaveAttribute('data-drawn', 'true');
}
/** Colours of a saved picture at some points. */
const colours = (page: Page, bytes: Buffer, type: string, points: number[][]) => page.evaluate(async ([data, type, points]) => {
  const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type }));
  const canvas = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height });
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0);
  return points.map(([x, y]) => [...ctx.getImageData(x * bitmap.width, y * bitmap.height, 1, 1).data.slice(0, 3)].map((v) => Math.round(v / 64) * 64).join());
}, [bytes.toString('base64'), type, points] as const);
async function draw(page: Page, from: [number, number], to: [number, number]) {
  const frame = (await page.locator('.page').first().boundingBox())!;
  await page.mouse.move(frame.x + frame.width * from[0], frame.y + frame.height * from[1]);
  await page.mouse.down();
  await page.mouse.move(frame.x + frame.width * to[0], frame.y + frame.height * to[1], { steps: 5 });
  await page.mouse.up();
}

test('hides the data of the example @phone', async ({ page }) => {
  await open(page);
  await button(page, 'Try an example').click();
  await expect(status(page)).toHaveText('9 pieces of data hidden');
  await expect(page.locator('.hero .mk')).toHaveAttribute('data-mood', 'done');
  await expect(clean(page)).toContainText('Dear [Person 1],');
  await expect(clean(page)).toContainText('write to [Email 2] or to [Email 1], and ask for Oliver.');
  await expect(clean(page)).toBeInViewport();

  // Leaves one in sight, everywhere it appears.
  await clean(page).getByRole('button', { name: '[Email 1]' }).first().click();
  await expect(clean(page)).toContainText('or to emma.brown@example.com');
  await expect(status(page)).toHaveText('7 pieces of data hidden');
  await page.getByRole('checkbox', { name: 'Phones' }).uncheck();
  await expect(clean(page)).toContainText('+44 7700 900123');
  await page.getByLabel('Also hide').fill('oliver');
  await button(page, 'Hide').click();
  await expect(clean(page)).toContainText('ask for [Private 1].');
  await button(page, 'Blocks').click();
  await expect(clean(page)).toContainText('ask for █████.');
  expect(await fits(page)).toBe(0);
  const { name, bytes } = await save(page);
  expect(name).toBe('text-blot.txt');
  const text = bytes.toString();
  expect(text).toContain('Dear █████,\n');
  expect(text).toContain('Phone: +44 7700 900123\nAddress: █████\nAccount: █████\nCard: █████\n');
  for (const gone of ['Brown', 'Emma ', 'Oliver', '4111', 'WEST', 'help@']) expect(text).not.toContain(gone);
});

test('hides what is selected, and copies the result', async ({ page, browserName, context }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page);
  await write(page, 'Project Falcon starts on Monday. Falcon is secret. Mail a@x.com');
  await expect(button(page, 'Hide selection')).toBeDisabled();
  await clean(page).evaluate((box) => {
    const node = box.querySelector('span')!.firstChild!, range = document.createRange();
    range.setStart(node, 8);
    range.setEnd(node, 14);
    getSelection()!.removeAllRanges();
    getSelection()!.addRange(range);
  });
  await button(page, 'Hide selection').click();
  await expect(clean(page)).toHaveText('Project [Private 1] starts on Monday. [Private 1] is secret. Mail [Email 1]');
  if (browserName === 'chromium') {
    await button(page, 'Copy').click();
    await expect(page.locator('.toast')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Project [Private 1] starts on Monday. [Private 1] is secret. Mail [Email 1]');
  }
  await button(page, 'Stop hiding Falcon').click();
  await expect(clean(page)).toContainText('Project Falcon starts');
  await page.getByLabel('Also hide').fill('Eagle');
  await button(page, 'Hide').click();
  await expect(page.locator('.toast')).toHaveText('“Eagle” is not in the text.');
  await button(page, 'Edit text').click();
  await page.getByLabel('Your text').fill('nothing here');
  await button(page, 'Find personal data').click();
  await expect(page.getByText('Nothing was recognised.')).toBeVisible();
});

test('covers part of a picture, which cannot be recovered @phone', async ({ page, isMobile }) => {
  await open(page);
  await picture(page, 'shot.png', 'image/png');
  if (isMobile) {
    // The keyboard and the buttons do the same as the mouse.
    await button(page, 'Add an area').click();
    await expect(page.locator('.box .body')).toBeFocused();
    for (let i = 0; i < 40; i++) await page.keyboard.press('ArrowLeft');
    for (let i = 0; i < 60; i++) await page.keyboard.press('ArrowUp');
    for (let i = 0; i < 30; i++) await page.keyboard.press('Shift+ArrowDown');
  } else await draw(page, [0, 0], [0.3, 0.7]);
  await expect(status(page)).toHaveText('1 area covered');
  expect(await fits(page)).toBe(0);
  const { name, bytes } = await save(page);
  expect(name).toBe('shot-blot.png');
  expect(await colours(page, bytes, 'image/png', [[0.1, 0.1], [0.25, 0.4], [0.8, 0.8]])).toEqual(['0,0,0', '0,0,0', '256,0,0']);
});

test('moves, resizes, removes and undoes areas', async ({ page }) => {
  await open(page);
  await picture(page, 'photo.jpg', 'image/jpeg');
  await draw(page, [0.1, 0.1], [0.3, 0.3]);
  const frame = (await page.locator('.page').boundingBox())!;
  const place = async (n = 0) => { const b = (await boxes(page).nth(n).boundingBox())!; return [b.x - frame.x, b.y - frame.y, b.width, b.height].map((v, i) => Math.round((v / (i % 2 ? frame.height : frame.width)) * 10) / 10); };
  expect(await place()).toEqual([0.1, 0.1, 0.2, 0.2]);
  await draw(page, [0.2, 0.2], [0.6, 0.5]);
  expect(await place()).toEqual([0.5, 0.4, 0.2, 0.2]);
  const corner = (await page.locator('.corner').boundingBox())!;
  await page.mouse.move(corner.x + 6, corner.y + 6);
  await page.mouse.down();
  await page.mouse.move(frame.x + frame.width * 0.9, frame.y + frame.height * 0.9, { steps: 4 });
  await page.mouse.up();
  expect(await place()).toEqual([0.5, 0.4, 0.4, 0.5]);
  await draw(page, [0.1, 0.1], [0.2, 0.2]);
  await expect(boxes(page)).toHaveCount(2);
  await page.keyboard.press('Delete');
  await expect(boxes(page)).toHaveCount(1);
  await page.getByRole('button', { name: 'Uncover: Area 1: covered by you' }).click();
  await expect(boxes(page)).toHaveCount(0);
  await button(page, 'Undo').click();
  await page.keyboard.press('Control+z');
  await expect(boxes(page)).toHaveCount(2);
  await button(page, 'Redo').click();
  await expect(boxes(page)).toHaveCount(1);
  expect((await save(page)).name).toBe('photo-blot.jpg');
});

test('covers the data of a PDF and leaves no text under it', async ({ page }) => {
  await open(page);
  await file(page).setInputFiles('e2e/fixtures/personal.pdf');
  await expect(status(page)).toHaveText('7 areas covered');
  await expect(page.getByText('1 page has no text that can be searched.')).toBeVisible();
  await page.getByLabel('Also hide').fill('madrid');
  await button(page, 'Hide').click();
  await expect(status(page)).toHaveText('8 areas covered');
  await page.getByLabel('Also hide').fill('Lisbon');
  await button(page, 'Hide').click();
  await expect(page.locator('.toast')).toContainText('“Lisbon” is not in the text of the PDF.');

  const { name, bytes } = await save(page);
  expect(name).toBe('personal-blot.pdf');
  const raw = bytes.toString('latin1');
  for (const gone of ['Emma', 'Brown', '12345678Z', 'Author']) expect(raw).not.toContain(gone);
  const doc = await getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise;
  expect(doc.numPages).toBe(3);
  const sizes: number[][] = [];
  for (let i = 1; i <= 3; i++) {
    const sheet = await doc.getPage(i);
    expect((await sheet.getTextContent()).items).toEqual([]);
    const { width, height } = sheet.getViewport({ scale: 1 });
    sizes.push([width, height]);
  }
  // The page that was on its side keeps the way it was seen.
  expect(sizes).toEqual([[420, 300], [300, 420], [420, 300]]);

  // Opened again, what is black is black, and there is nothing to find.
  await button(page, 'Close').click();
  await file(page).setInputFiles({ name: 'again.pdf', mimeType: 'application/pdf', buffer: bytes });
  await expect(status(page)).toHaveText('0 areas covered');
  await expect(page.locator('.page canvas').first()).toHaveAttribute('data-drawn', 'true');
  const ink = await page.locator('.page canvas').first().evaluate((el) => {
    const canvas = el as HTMLCanvasElement, scale = canvas.width / 420, ctx = canvas.getContext('2d')!;
    // Where each piece of data was written, measured with its font: from, to, base of the letters and size.
    return [[65.1, 154, 50, 16], [72.7, 225.7, 85, 12], [261.7, 346.4, 85, 12], [57.5, 118.2, 115, 12], [82.8, 274.2, 145, 11]].map(([from, to, base, size]) => {
      const { data } = ctx.getImageData(Math.round(from * scale), Math.round((base - size * 0.75) * scale), Math.round((to - from) * scale), Math.round(size * 0.95 * scale));
      let light = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i] > 60) light++;
      return light;
    });
  });
  expect(ink).toEqual([0, 0, 0, 0, 0]);
});

test('hides what is written in a form, and opens protected files', async ({ page }) => {
  await open(page);
  await file(page).setInputFiles('e2e/fixtures/form.pdf');
  await expect(status(page)).toHaveText('0 areas covered');
  await page.getByLabel('Also hide').fill('noa');
  await button(page, 'Hide').click();
  await expect(status(page)).toHaveText('1 area covered');
  await button(page, 'Close').click();
  await file(page).setInputFiles('e2e/fixtures/locked.pdf');
  await page.getByLabel('locked.pdf is protected.').fill('wrong');
  await page.keyboard.press('Enter');
  await page.getByLabel('That is not the password of locked.pdf.').fill('secret');
  await button(page, 'Open').click();
  await expect(page.locator('.page')).toHaveCount(3);
  await button(page, 'Close').click();
  await file(page).setInputFiles('e2e/fixtures/locked.pdf');
  await button(page, 'Cancel').click();
  await expect(page.locator('.empty')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('reads documents, and explains what it cannot open', async ({ page }) => {
  await open(page);
  await file(page).setInputFiles('e2e/fixtures/contract.docx');
  await expect(clean(page)).toBeVisible();
  expect((await save(page)).name).toBe('contract-blot.txt');
  await button(page, 'Close').click();
  const drop = (name: string, type: string, bytes: number[]) => page.evaluate(([name, type, bytes]) => {
    const data = new DataTransfer();
    data.items.add(new File([new Uint8Array(bytes)], name, { type }));
    document.body.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: data }));
  }, [name, type, bytes] as const);
  await drop('song.bin', '', [1, 0, 2, 0]);
  await expect(page.getByRole('alert')).toHaveText('song.bin is not a text, an image or a PDF.');
  await expect(page.locator('.hero .mk')).toHaveAttribute('data-mood', 'oops');
  await drop('bad.png', 'image/png', [1, 2, 3]);
  await expect(page.getByRole('alert')).toContainText('bad.png could not be opened.');
  await drop('bad.pdf', 'application/pdf', [1, 2, 3]);
  await expect(page.getByRole('alert')).toContainText('bad.pdf could not be opened.');
});

test('goes straight to the result when a text is pasted', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.setData('text/plain', 'Dear Emma Brown,\r\ncall 600 111 222');
    const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: data });
    // Firefox leaves out the data of invented events.
    if (!event.clipboardData?.types.length) Object.defineProperty(event, 'clipboardData', { value: data });
    document.body.dispatchEvent(event);
  });
  await expect(clean(page)).toHaveText('Dear [Person 1],\ncall [Phone 1]');
});

test('works with a long text', async ({ page }) => {
  await open(page);
  const text = Array.from({ length: 12_000 }, (_, i) => `Line ${i}: write to person${i % 50}@example.com about the garden.`).join('\n');
  await file(page).setInputFiles({ name: 'log.txt', mimeType: 'text/plain', buffer: Buffer.from(text) });
  await expect(status(page)).toHaveText('12,000 pieces of data hidden');
  await expect(clean(page)).toContainText('Only the first part is shown.');
  const saved = (await save(page)).bytes.toString();
  expect(saved).not.toContain('@');
  expect(saved).toContain('Line 11999: write to [Email 50] about the garden.');
});

test('works offline after the first use', async ({ page, context }) => {
  await open(page);
  await expect.poll(() => page.evaluate(async () => !!navigator.serviceWorker.controller && !!(await caches.match(new URL('../__kept/en/blot', location.href)))), { timeout: 15_000 }).toBe(true);
  await file(page).setInputFiles('e2e/fixtures/personal.pdf');
  await expect(status(page)).toHaveText('7 areas covered');
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.tool')).toHaveAttribute('data-ready', 'true');
  await button(page, 'Try an example').click();
  await expect(status(page)).toHaveText('9 pieces of data hidden');
  await button(page, 'Close').click();
  await file(page).setInputFiles('e2e/fixtures/personal.pdf');
  await expect(status(page)).toHaveText('7 areas covered');
});

for (const lang of ['es', 'fr']) {
  test(`fits a small screen in ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page, `${lang}/blot/`);
    expect(await fits(page)).toBe(0);
    await page.locator('.foot .primary').click();
    await expect(page.locator('.mark').first()).toBeVisible();
    expect(await fits(page)).toBe(0);
    await page.locator('.bar .end .btn').last().click();
    await file(page).setInputFiles('e2e/fixtures/personal.pdf');
    await expect(boxes(page)).toHaveCount(7);
    expect(await fits(page)).toBe(0);
  });
}
