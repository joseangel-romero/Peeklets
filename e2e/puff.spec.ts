import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

let problems: string[] = [];
test.beforeEach(({ page }) => {
  problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
});
test.afterEach(() => expect(problems).toEqual([]));

const photo = () => readFile('public/puff/example-harbour.jpg');
const mascot = (page: Page) => page.locator('.hero .mk');
const percent = (page: Page) => page.locator('.tool li b');

async function open(page: Page, path = 'puff/') {
  await page.goto(`./${path}`);
  await expect(page.locator('.tool')).toHaveAttribute('data-ready', 'true');
}
async function add(page: Page, ...files: [name: string, content: Buffer][]) {
  await page.locator('input[type=file]').setInputFiles(files.map(([name, buffer]) => ({ name, mimeType: '', buffer })));
}
async function settled(page: Page, images = 1) {
  await expect(page.locator('.tool li')).toHaveCount(images);
  await expect(page.locator('.foot .primary')).toBeEnabled({ timeout: 30_000 });
}
async function save(page: Page, button = page.locator('.foot .primary')) {
  const [file] = await Promise.all([page.waitForEvent('download'), button.click()]);
  return { name: file.suggestedFilename(), bytes: await readFile(await file.path()) };
}
/** Draws a picture in the page and returns it as a file. */
async function drawn(page: Page, w: number, h: number, colour: string, type = 'image/png') {
  return Buffer.from(await page.evaluate(async ([w, h, colour, type]) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = colour as string;
    ctx.fillRect(0, 0, w as number, (h as number) / 2);
    return canvas.toDataURL(type as string).split(',')[1];
  }, [w, h, colour, type]), 'base64');
}
/** Average difference, from 0 to 255, between two pictures as the browser shows them. */
const difference = (page: Page, a: Buffer, b: Buffer) => page.evaluate(async (sources) => {
  const [x, y] = await Promise.all(sources.map(async (base64) => {
    const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))]));
    const ctx = Object.assign(document.createElement('canvas'), { width: 48, height: 32 }).getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0, 48, 32);
    return ctx.getImageData(0, 0, 48, 32).data;
  }));
  return x.reduce((sum, v, i) => sum + Math.abs(v - y[i]), 0) / x.length;
}, [a.toString('base64'), b.toString('base64')]);

test('shows an example, compares it and reacts @phone', async ({ page }) => {
  await open(page);
  await expect(mascot(page)).toHaveAttribute('data-mood', 'idle');
  await page.getByRole('button', { name: 'Try an example' }).click();
  await expect(mascot(page)).toHaveAttribute('data-mood', 'work');
  await settled(page, 2);
  await expect(mascot(page)).toHaveAttribute('data-mood', 'done');
  await expect(percent(page).first()).toHaveText(/^-\d+%$/);
  await expect(page.locator('.tool li').first()).toContainText('Location removed');
  await expect(page.locator('.after')).toContainText('JPEG · 1600 × 1067');
  await page.getByRole('slider', { name: 'Divider position' }).fill('20');
  await expect(page.locator('.divider')).toHaveAttribute('style', /left: 20%/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Actual size' }).click();
  await expect(page.locator('.canvas')).toHaveCSS('width', '1600px');
  await expect(mascot(page)).toHaveAttribute('data-mood', 'idle');
});

test('converts to every format, upright and without metadata', async ({ page }) => {
  await open(page);
  const original = await photo();
  await add(page, ['holiday.jpg', original]);
  const starts = { JPEG: '\xff\xd8\xff', PNG: '\x89PNG', WebP: 'RIFF', AVIF: '\0\0\0' };
  for (const [format, start] of Object.entries(starts)) {
    await page.getByRole('button', { name: format, exact: true }).click();
    await expect(page.locator('.after')).toContainText(`${format} · 1600 × 1067 ·`, { timeout: 30_000 });
    await settled(page);
    const { name, bytes } = await save(page);
    expect(name).toBe(`holiday.${format === 'JPEG' ? 'jpg' : format.toLowerCase()}`);
    expect(bytes.subarray(0, start.length).toString('latin1')).toBe(start);
    // Three letters may turn up by chance among the pixels; these names may not.
    for (const trace of ['Exif\0\0', 'eXIf', 'EXIF', 'deBG', 'tEXt', 'iTXt', 'http://ns.adobe.com']) expect(bytes.includes(trace), `${trace} in ${format}`).toBe(false);
    expect(await difference(page, original, bytes), format).toBeLessThan(4);
  }
});

test('lowers the quality and the size, and never enlarges', async ({ page }) => {
  await open(page);
  await add(page, ['a.jpg', await photo()]);
  await settled(page);
  const size = async () => (await save(page)).bytes.length;
  const first = await size();
  await page.getByRole('slider', { name: 'Quality' }).fill('30');
  await settled(page);
  expect(await size()).toBeLessThan(first);
  await page.getByLabel('Maximum height in pixels').fill('300');
  await expect(page.locator('.after')).toContainText('450 × 300 ·');
  await page.getByLabel('Maximum height in pixels').fill('9000');
  await expect(page.locator('.after')).toContainText('1600 × 1067 ·');
});

test('keeps the pixels of an image that was already small', async ({ page }) => {
  await open(page);
  await add(page, ['a.jpg', await photo()]);
  await settled(page);
  await page.getByRole('slider', { name: 'Quality' }).fill('20');
  await settled(page);
  const small = (await save(page)).bytes;
  await page.getByRole('slider', { name: 'Quality' }).fill('90');
  await page.getByRole('button', { name: 'Start over' }).click();
  await add(page, ['b.jpg', small]);
  await settled(page);
  await expect(page.locator('.compare')).toContainText('already well compressed');
  expect((await save(page)).bytes.equals(small)).toBe(true);
});

test('puts white behind a transparent image saved as JPEG', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Try an example' }).waitFor();
  await add(page, ['logo.png', await drawn(page, 64, 64, '#ff0000')]);
  await page.getByRole('button', { name: 'JPEG', exact: true }).click();
  await expect(page.locator('.after')).toContainText('JPEG · 64 × 64 ·');
  const { bytes } = await save(page);
  const corner = await page.evaluate(async (base64) => {
    const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))]));
    const ctx = document.createElement('canvas').getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0);
    return [...ctx.getImageData(5, 60, 1, 1).data];
  }, bytes.toString('base64'));
  expect(Math.min(...corner)).toBeGreaterThan(250);
});

test('downloads several images in one ZIP, with different names', async ({ page }) => {
  await open(page);
  await add(page, ['a.png', await drawn(page, 40, 30, '#123456')], ['a.png', await drawn(page, 50, 30, '#abcdef')], ['b.webp', await photo()]);
  await settled(page, 3);
  await page.getByRole('button', { name: 'Remove b.webp' }).click();
  await expect(page.locator('.tool li')).toHaveCount(2);
  const { name, bytes } = await save(page);
  expect(name).toBe('puff.zip');
  expect(bytes.subarray(0, 2).toString()).toBe('PK');
  expect(bytes.includes('a.png')).toBe(true);
  expect(bytes.includes('a-2.png')).toBe(true);
  expect(bytes.includes('b.')).toBe(false);
  expect((await save(page, page.getByRole('link', { name: 'Download a-2.png' }))).name).toBe('a-2.png');
});

test('explains what it cannot open, and opens the rest', async ({ page }) => {
  await open(page);
  const heic = Buffer.from('\0\0\0\x18ftypheic\0\0\0\0mif1heic', 'latin1');
  await add(page, ['IMG_1.HEIC', heic], ['notes.txt', Buffer.from('just some words here')], ['broken.jpg', (await photo()).subarray(0, 300)]);
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('IMG_1.HEIC is a HEIC photo');
  await expect(alert).toContainText('notes.txt is not a JPEG');
  await expect(alert).toContainText('broken.jpg could not be opened');
  await expect(mascot(page)).toHaveAttribute('data-mood', 'oops');
  await add(page, ['good.png', await drawn(page, 20, 20, '#00ff00')]);
  await settled(page);
  await expect(alert).toHaveCount(0);
});

test('accepts dropped and pasted images', async ({ page }) => {
  await open(page);
  const image = (await drawn(page, 30, 20, '#0000ff')).toString('base64');
  for (const [i, type] of ['drop', 'paste'].entries()) {
    await page.evaluate(([type, base64]) => {
      const data = new DataTransfer();
      data.items.add(new File([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], `${type}.png`, { type: 'image/png' }));
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperty(event, type === 'drop' ? 'dataTransfer' : 'clipboardData', { value: data });
      document.querySelector('.tool')!.dispatchEvent(event);
    }, [type, image]);
    await settled(page, i + 1);
    await expect(page.locator('.tool li').nth(i)).toContainText(`${type}.png`);
  }
});

test('only the last settings count', async ({ page }) => {
  await open(page);
  await add(page, ['a.jpg', await photo()], ['b.jpg', await photo()], ['c.jpg', await photo()]);
  for (const format of ['AVIF', 'PNG', 'AVIF', 'WebP']) await page.getByRole('button', { name: format, exact: true }).click();
  await settled(page, 3);
  for (const name of ['a.webp', 'b.webp', 'c.webp']) await expect(page.locator('.tool li', { hasText: name })).toContainText('→');
  // The format is remembered; the images are not.
  await page.reload();
  await expect(page.locator('.tool')).toHaveAttribute('data-mode', 'edit');
  await add(page, ['d.jpg', await photo()]);
  await expect(page.getByRole('button', { name: 'WebP', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('downloads an encoder only when its format is used', async ({ page, browserName }) => {
  const loaded: string[] = [];
  page.context().on('request', (r) => {
    // The offline worker stores the small encoders on its own, in the background.
    const file = /\/(\w+?)_enc\S*\.wasm$/.exec(r.url());
    if (file && !(browserName === 'chromium' && r.serviceWorker())) loaded.push(file[1]);
  });
  await open(page);
  await page.waitForLoadState('load');
  expect(loaded).toEqual([]);
  await add(page, ['a.jpg', await photo()]);
  await page.getByRole('button', { name: 'WebP', exact: true }).click();
  await settled(page);
  expect(loaded).not.toContain('avif');
});

test('works offline after the first visit', async ({ page, context }) => {
  await open(page);
  await expect.poll(() => page.evaluate(async () => !!navigator.serviceWorker.controller && !!(await caches.match(new URL('./__kept/en/puff', new URL('..', location.href)))))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.tool')).toHaveAttribute('data-ready', 'true');
  await page.getByRole('button', { name: 'Try an example' }).click();
  await settled(page, 2);
  await page.getByRole('button', { name: 'WebP', exact: true }).click();
  await settled(page, 2);
  await expect(page.locator('.after')).toContainText('WebP · 1600 × 1067 ·');
});

for (const path of ['es/puff/', 'fr/puff/']) {
  test(`fits a small screen in ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page, path);
    await page.locator('.foot .primary').click();
    await settled(page, 2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });
}
