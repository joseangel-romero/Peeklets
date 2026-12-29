import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

let problems: string[] = [];
test.beforeEach(({ page, baseURL }) => {
  problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  // The library that reads the codes fetches a file from another server unless told otherwise.
  page.context().on('request', (r) => { if (/^http/.test(r.url()) && new URL(r.url()).origin !== new URL(baseURL!).origin) problems.push(r.url()); });
});
test.afterEach(() => expect(problems).toEqual([]));

const mascot = (page: Page) => page.locator('.hero .mk');
const png = (page: Page) => page.getByRole('button', { name: 'Download PNG' });

async function open(page: Page, path = 'quirk/') {
  await page.goto(`./${path}`);
  await expect(page.locator('.tool')).toHaveAttribute('data-ready', 'true');
}
async function save(page: Page, name = 'Download PNG') {
  await expect(page.getByRole('button', { name })).toBeEnabled({ timeout: 15_000 });
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name }).click()]);
  return { name: file.suggestedFilename(), buffer: await readFile(await file.path()) };
}
async function read(page: Page, name: string, buffer: Buffer) {
  await open(page, 'quirk/read/');
  await page.locator('input[type=file]').setInputFiles({ name, mimeType: name.endsWith('svg') ? 'image/svg+xml' : 'image/png', buffer });
}

test('makes a link, checks it and reads it back @phone', async ({ page }) => {
  await open(page);
  await expect(png(page)).toBeDisabled();
  await page.getByLabel('Web address').fill('example.com/menu');
  await expect(png(page)).toBeDisabled();
  await expect(page.locator('.verdict')).toHaveText('Checked: it reads correctly.');
  await expect(mascot(page)).toHaveAttribute('data-mood', 'done');
  const file = await save(page);
  expect(file.name).toBe('qr-code.png');
  expect(file.buffer.readUInt32BE(16)).toBeGreaterThanOrEqual(1200);
  await read(page, file.name, file.buffer);
  await expect(page.locator('.summary')).toHaveText('1 code found');
  await expect(page.locator('.main')).toHaveText('It leads to example.com');
  const link = page.getByRole('link', { name: 'Open link' });
  await expect(link).toHaveAttribute('href', 'https://example.com/menu');
  await expect(link).toHaveAttribute('rel', /noopener/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('keeps accents, emoji and line breaks', async ({ page }) => {
  for (const text of ['ñ', 'Año nuevo 🎈\nsegunda línea', '日本語', '0123456789']) {
    await open(page);
    await page.getByRole('button', { name: 'Text', exact: true }).click();
    await page.getByRole('textbox', { name: 'Text', exact: true }).fill(text);
    const { buffer } = await save(page);
    await read(page, 'text.png', buffer);
    await expect(page.locator('.raw')).toHaveText(text, { useInnerText: true });
  }
});

test('makes networks and contacts', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Wi-Fi' }).click();
  await page.getByLabel('Network name').fill('Casa; "Ñ"');
  await expect(page.locator('.blank')).toBeVisible();
  await page.getByLabel('Password').fill('a\\b:c;d');
  await expect(page.getByText('can see the password')).toBeVisible();
  const wifi = await save(page);
  await page.getByRole('button', { name: 'Contact' }).click();
  await page.getByLabel('First name').fill('Ana');
  await page.getByLabel('Phone').fill('+34 600 000 000');
  const contact = await save(page);
  await read(page, 'wifi.png', wifi.buffer);
  await expect(page.locator('dd')).toHaveText(['Casa; "Ñ"', 'a\\b:c;d']);
  await read(page, 'contact.png', contact.buffer);
  await expect(page.locator('.main')).toHaveText('Ana');
  const [card] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save contact' }).click()]);
  expect(card.suggestedFilename()).toBe('contact.vcf');
  expect(await readFile(await card.path(), 'utf8')).toMatch(/^BEGIN:VCARD\r\n[^]*\+34 600 000 000[^]*END:VCARD$/);
});

test('adds colours and a logo, and the SVG still reads', async ({ page }) => {
  await open(page);
  await page.getByLabel('Web address').fill('https://example.com/a-somewhat-longer-address');
  await page.getByLabel('Code colour').fill('#5f2cab');
  await page.locator('input[type=file]').setInputFiles('public/icon-512.png');
  await expect(page.getByRole('button', { name: 'Remove logo' })).toBeVisible();
  await expect(page.locator('.verdict')).toHaveText('Checked: it reads correctly.');
  const { name, buffer } = await save(page, 'Download SVG');
  expect(name).toBe('qr-code.svg');
  expect(buffer.toString()).toMatch(/^<svg[^]*#5f2cab[^]*<image href="data:image\/png/);
  await read(page, name, buffer);
  await expect(page.locator('.raw')).toHaveText('https://example.com/a-somewhat-longer-address');
});

test('does not offer a code that phones cannot read', async ({ page }) => {
  await open(page);
  await page.getByLabel('Web address').fill('example.com');
  await expect(png(page)).toBeEnabled({ timeout: 15_000 });
  await page.getByLabel('Code colour').fill('#ffffff');
  await expect(png(page)).toBeDisabled();
  await expect(page.locator('.verdict')).toContainText('cannot be read');
  await expect(mascot(page)).toHaveAttribute('data-mood', 'oops');
  // Light on dark: some phones read it, many do not.
  await page.getByLabel('Background colour').fill('#000000');
  await expect(page.locator('.verdict')).toContainText('cannot be read');
  await page.getByLabel('Code colour').fill('#666666');
  await page.getByLabel('Background colour').fill('#b0b0b0');
  await expect(page.locator('.verdict')).toContainText('some phones may struggle');
  await expect(png(page)).toBeEnabled();
  await page.getByRole('button', { name: 'Text', exact: true }).click();
  await page.getByRole('button', { name: 'Clear' }).click();
  await page.getByRole('textbox', { name: 'Text', exact: true }).fill('x'.repeat(1500));
  await expect(page.locator('.verdict')).toContainText('some phones may struggle');
  await page.getByRole('textbox', { name: 'Text', exact: true }).fill('x'.repeat(2400));
  await expect(page.locator('.verdict')).toContainText('too long');
  await expect(png(page)).toBeDisabled();
});

test('reads every code of the example without opening anything @phone', async ({ page, context }) => {
  await open(page, 'quirk/read/');
  await page.getByRole('button', { name: 'Try an example' }).click();
  await expect(page.locator('.summary')).toHaveText('2 codes found', { timeout: 15_000 });
  await expect(page.locator('.tool li')).toHaveCount(2);
  await expect(page.locator('dd')).toHaveText(['Peeklets Café', 'peek;a;boo']);
  await expect(page.locator('polygon')).toHaveCount(2);
  expect(context.pages()).toHaveLength(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Start over' }).click();
  await expect(page.locator('.tool')).toHaveAttribute('data-mode', 'edit');
});

test('explains an image without codes and a file that is not an image', async ({ page }) => {
  await open(page, 'quirk/read/');
  await page.locator('input[type=file]').setInputFiles('public/icon-192.png');
  await expect(page.getByRole('alert')).toContainText('No QR code was found', { timeout: 15_000 });
  await expect(mascot(page)).toHaveAttribute('data-mood', 'oops');
  await page.locator('input[type=file]').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  await expect(page.getByRole('alert')).toContainText('notes.txt could not be opened');
});

test('accepts dropped and pasted images', async ({ page }) => {
  const image = (await readFile('public/quirk/example.jpg')).toString('base64');
  for (const type of ['drop', 'paste']) {
    await open(page, 'quirk/read/');
    await page.evaluate(([type, base64]) => {
      const data = new DataTransfer();
      data.items.add(new File([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], 'a.jpg', { type: 'image/jpeg' }));
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperty(event, type === 'drop' ? 'dataTransfer' : 'clipboardData', { value: data });
      document.querySelector('.tool')!.dispatchEvent(event);
    }, [type, image]);
    await expect(page.locator('.summary')).toHaveText('2 codes found', { timeout: 15_000 });
  }
});

test('works offline after the first visit', async ({ page, context }) => {
  await open(page);
  await expect.poll(() => page.evaluate(async () => !!navigator.serviceWorker.controller && !!(await caches.match(new URL('../__kept/en/quirk', location.href)))), { timeout: 15_000 }).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await page.getByLabel('Web address').fill('example.com');
  await expect(png(page)).toBeEnabled({ timeout: 15_000 });
  await page.getByRole('link', { name: 'Read' }).click();
  await page.getByRole('button', { name: 'Try an example' }).click();
  await expect(page.locator('.summary')).toHaveText('2 codes found', { timeout: 15_000 });
});

for (const lang of ['es', 'fr']) {
  test(`fits a small screen in ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    await open(page, `${lang}/quirk/`);
    for (const button of await page.locator('.form .seg button').all()) { await button.click(); expect(await fits()).toBe(0); }
    await page.locator('.form .seg button').first().click();
    await page.locator('.foot .btn').first().click();
    await expect(page.locator('.foot .primary')).toBeEnabled({ timeout: 15_000 });
    expect(await fits()).toBe(0);
    await open(page, `${lang}/quirk/read/`);
    await page.locator('.foot .primary').click();
    await expect(page.locator('.tool li')).toHaveCount(2, { timeout: 15_000 });
    expect(await fits()).toBe(0);
  });
}
