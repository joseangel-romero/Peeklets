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
const lines = (page: Page) => page.getByRole('list', { name: 'Transcription' }).getByRole('textbox');
const texts = (page: Page) => lines(page).evaluateAll((list) => list.map((el) => (el as HTMLTextAreaElement).value));

/** The first visit loads twice, to be able to use several cores, except in WebKit. */
async function open(page: Page, path = 'squawk/') {
  await page.goto(`./${path}`);
  if (page.context().browser()?.browserType().name() !== 'webkit') await expect.poll(() => page.evaluate(() => crossOriginIsolated).catch(() => false), { timeout: 15_000 }).toBe(true);
  await expect(page.locator('.tool')).toHaveAttribute('data-ready', 'true');
}
/** A recording of silence with a tone in the middle. */
function wav(seconds: number, tone = 0) {
  const rate = 8000, out = Buffer.alloc(44 + seconds * rate * 2);
  out.write('RIFF'); out.writeUInt32LE(out.length - 8, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22);
  out.writeUInt32LE(rate, 24); out.writeUInt32LE(rate * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(out.length - 44, 40);
  for (let i = 0; i < seconds * rate; i++) out.writeInt16LE(Math.round(tone * 8000 * Math.sin(i / 5)), 44 + i * 2);
  return out;
}
const load = (page: Page, name: string, buffer: Buffer) => page.locator('input[type=file]').setInputFiles({ name, mimeType: 'audio/wav', buffer });

test('transcribes, corrects and exports a recording @phone', async ({ page }) => {
  // The model is real, and a server without a graphics card needs its time.
  test.setTimeout(240_000);
  await open(page);
  await button(page, 'Try an example').click();
  await expect(page.getByText('a speech model of about 93 MB is downloaded')).toBeVisible();
  await expect(page.getByText('0:00 / 0:11')).toBeVisible();
  await button(page, 'Transcribe').click();
  await expect(page.locator('.hero .mk')).toHaveAttribute('data-mood', 'work');
  await expect(page.locator('.count')).toHaveText(/^\d lines? · Language: English$/, { timeout: 200_000 });
  const whole = (await texts(page)).join(' ');
  expect(whole.toLowerCase().replace(/[^a-z ]/g, '')).toBe('and so my fellow americans ask not what your country can do for you ask what you can do for your country');
  expect(await fits(page)).toBe(0);

  const total = await lines(page).count();
  await lines(page).first().fill('Hello my fellow Americans.');
  await lines(page).first().evaluate((el) => (el as HTMLTextAreaElement).setSelectionRange(5, 5));
  await page.keyboard.press('Enter');
  await expect(lines(page)).toHaveCount(total + 1);
  await expect(lines(page).nth(1)).toBeFocused();
  expect((await texts(page)).slice(0, 2)).toEqual(['Hello', 'my fellow Americans.']);
  await page.keyboard.press('Backspace');
  await expect(lines(page)).toHaveCount(total);
  expect((await texts(page))[0]).toBe('Hello my fellow Americans.');
  await button(page, 'Undo').click();
  await button(page, 'Undo').click();
  await button(page, 'Undo').click();
  await expect(button(page, 'Undo')).toBeDisabled();
  expect((await texts(page)).join(' ')).toBe(whole);
  await button(page, 'Redo').click();

  const save = async (name: string) => {
    await button(page, 'Export').click();
    const [file] = await Promise.all([page.waitForEvent('download'), button(page, name).click()]);
    return [file.suggestedFilename(), await readFile(await file.path(), 'utf8')];
  };
  const [name, text] = await save('Text (.txt)');
  expect(name).toBe('kennedy-1961.txt');
  expect(text).toContain('Hello my fellow Americans.');
  const [srtName, srt] = await save('Subtitles (.srt)');
  expect(srtName).toBe('kennedy-1961.srt');
  expect(srt).toMatch(/^1\n00:00:00,\d{3} --> 00:00:\d\d,\d{3}\nHello my fellow Americans\.\n/);

  // The model stays in the browser, and corrections are not lost by accident.
  await button(page, 'Transcribe again').click();
  await expect(page.locator('.toast')).toContainText('Your corrections will be lost.');
  await expect(lines(page)).toHaveCount(total);
  await button(page, 'Close').click();
  await expect(lines(page)).toHaveCount(total);
  await button(page, 'Close').click();
  await button(page, 'Try an example').click();
  await expect(page.getByText('The speech model is already in this browser.')).toBeVisible();
  await button(page, 'Delete the model').click();
  await expect(page.getByText('a speech model of about 93 MB is downloaded')).toBeVisible();
});

test('works offline once it has the model', async ({ page, context }) => {
  test.setTimeout(240_000);
  await open(page);
  await expect.poll(() => page.evaluate(async () => !!(await caches.match(new URL('../__kept/en/squawk', location.href)))), { timeout: 15_000 }).toBe(true);
  await button(page, 'Try an example').click();
  await button(page, 'Transcribe').click();
  await expect(page.locator('.count')).toHaveText(/Language: English$/, { timeout: 100_000 });
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.tool')).toHaveAttribute('data-ready', 'true');
  await button(page, 'Try an example').click();
  await expect(page.getByText('The speech model is already in this browser.')).toBeVisible();
  await button(page, 'Transcribe').click();
  await expect(page.locator('.count')).toHaveText(/Language: English$/, { timeout: 100_000 });
});

test('finds nothing in silence, and can be stopped', async ({ page }) => {
  test.setTimeout(120_000);
  await open(page);
  await load(page, 'silence.wav', wav(5));
  await button(page, 'Transcribe').click();
  await expect(page.getByText('No speech was found in this recording.')).toBeVisible({ timeout: 60_000 });
  await button(page, 'Close').click();
  await load(page, 'long.wav', wav(300, 1));
  await button(page, 'Transcribe').click();
  await button(page, 'Stop').click();
  await expect(page.locator('.tool')).toHaveAttribute('aria-busy', 'false');
  await expect(button(page, 'Transcribe')).toBeVisible();
});

test('plays the recording', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium' && !!process.env.CI, 'The server has no sound output, and only Chromium plays without it');
  await open(page);
  await load(page, 'tone.wav', wav(20, 0.1));
  await button(page, 'Play').click();
  await expect(page.getByRole('slider', { name: 'Position' })).toHaveAttribute('aria-valuetext', '0:01');
  await button(page, 'Pause').click();
  await page.getByRole('slider', { name: 'Position' }).fill('12');
  await expect(page.getByText('0:12 / 0:20')).toBeVisible();
});

test('explains what it cannot open, and a download that fails', async ({ page, context, browserName }) => {
  await open(page);
  await load(page, 'notes.mp3', Buffer.from('this is not sound'));
  await expect(page.getByRole('alert')).toContainText('notes.mp3 could not be opened.');
  await expect(page.locator('.hero .mk')).toHaveAttribute('data-mood', 'oops');
  await load(page, 'tone.wav', wav(3, 0.1));
  await expect(page.getByRole('alert')).toHaveCount(0);
  await context.setOffline(true);
  await button(page, 'Transcribe').click();
  await expect(page.getByRole('alert')).toContainText('The speech model could not be downloaded.');
  await expect(button(page, 'Transcribe')).toBeEnabled();
  // Browsers write the failed requests in the console.
  expect(problems.every((text) => /load resource|network|internet|offline|fetch/i.test(text)), `${browserName}: ${problems}`).toBe(true);
  problems = [];
});

for (const lang of ['es', 'fr']) {
  test(`fits a small screen in ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page, `${lang}/squawk/`);
    expect(await fits(page)).toBe(0);
    await page.locator('.foot .primary').click();
    await expect(page.locator('.player')).toBeVisible();
    expect(await fits(page)).toBe(0);
  });
}
