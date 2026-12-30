import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

// The visitor is in Madrid, on a Tuesday. Nothing depends on the day the tests run.
test.use({ timezoneId: 'Europe/Madrid', locale: 'en-GB' });

let problems: string[] = [];
test.beforeEach(async ({ page, baseURL }) => {
  problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  page.context().on('request', (r) => { if (/^http/.test(r.url()) && new URL(r.url()).origin !== new URL(baseURL!).origin) problems.push(r.url()); });
  await page.clock.setFixedTime(new Date('2027-01-12T10:00:00Z'));
});
test.afterEach(() => expect(problems).toEqual([]));

const rows = (page: Page) => page.locator('.tool li');
const times = (page: Page) => page.locator('.when > b');
const option = (page: Page) => page.locator('.list [role=option]');
const field = (page: Page) => page.locator('.picker-box input');

async function open(page: Page, path = 'hoot/') {
  await page.goto(`./${path}`);
  await expect(page.locator('.tool')).toHaveAttribute('data-ready', 'true');
}
async function add(page: Page, text: string) {
  await field(page).fill(text);
  await option(page).first().click();
}
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('starts with the city of the visitor and finds the shared hours @phone', async ({ page }) => {
  await open(page);
  await expect(rows(page)).toHaveCount(1);
  await expect(page.locator('.who b')).toHaveText('Madrid');
  await expect(page.getByLabel('Date')).toHaveValue('2027-01-13');
  await add(page, 'new yo');
  await expect(times(page)).toHaveText(['15:00 – 16:00', '9:00 – 10:00'].map((s) => new RegExp(`^0?${s.replace('– ', '– 0?')}$`)));
  await expect(page.locator('.verdict')).toContainText('It suits everyone');
  await expect(page.locator('.options button')).toHaveText('15:00 – 18:00');
  await expect(page.locator('.hero .mk')).toHaveAttribute('data-mood', 'done');
  expect(await fits(page)).toBe(0);
});

test('searches by country and with the keyboard', async ({ page }) => {
  await open(page);
  await field(page).fill('japan');
  await expect(option(page)).toHaveCount(3);
  await field(page).press('ArrowDown');
  await expect(option(page).nth(1)).toHaveAttribute('aria-selected', 'true');
  await field(page).press('Enter');
  await expect(page.locator('.who b')).toHaveText(['Madrid', 'Osaka']);
  await expect(page.locator('.options button')).toHaveText(/^0?9:00 – 10:00$/);
  await field(page).fill('qqqq');
  await expect(page.locator('.list')).toContainText('No city found');
  await field(page).press('Escape');
  await expect(page.locator('.list')).toBeHidden();
});

test('uses the clocks of the chosen date', async ({ page }) => {
  await open(page);
  await add(page, 'new york');
  await page.getByRole('combobox', { name: 'Start' }).selectOption({ label: '15:00' });
  await expect(times(page).nth(1)).toContainText(/^0?9:00/);
  // America has already changed its clocks and Europe has not.
  await page.getByLabel('Date').fill('2027-03-17');
  await expect(times(page).first()).toContainText('15:00');
  await expect(times(page).nth(1)).toContainText('10:00');
  await page.getByLabel('Date').fill('2027-03-28');
  await expect(page.locator('.summary')).toContainText('Clocks change on this day in Madrid');
  await expect(page.locator('.verdict')).toContainText('Day off in Madrid and New York');
});

test('chooses a time by dragging on the hours @phone', async ({ page }) => {
  await open(page);
  await add(page, 'tokyo');
  const strip = page.locator('.strip').first();
  await strip.scrollIntoViewIfNeeded();
  const box = (await strip.boundingBox())!;
  await page.mouse.move(box.x + 5, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * (12.6 / 24), box.y + 20, { steps: 4 });
  await expect(page.locator('.hero .mk')).toHaveAttribute('data-mood', 'work');
  await page.mouse.up();
  await expect(times(page)).toHaveText(['12:30 – 13:30', '20:30 – 21:30']);
  await expect(page.locator('.verdict')).toHaveText('Outside working hours in Tokyo.');
  await page.locator('.options button').click();
  await expect(page.locator('.verdict')).toContainText('It suits everyone');
  await add(page, 'los angeles');
  await expect(page.locator('.options')).toContainText('No working hours are shared');
  await page.getByRole('button', { name: 'Choose the most reasonable time' }).click();
  await expect(page.locator('.options')).toContainText('This is the most reasonable time.');
});

test('shares a link that keeps the meeting, whoever opens it', async ({ page, browser, baseURL }) => {
  await open(page);
  await add(page, 'kathmandu');
  await page.getByLabel('Meeting name').fill('Año & plan');
  await page.getByRole('combobox', { name: 'Start' }).selectOption({ label: '10:30' });
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => { (window as unknown as { copied: string }).copied = text; } } }));
  await page.getByRole('button', { name: 'Copy link' }).click();
  await expect(page.locator('.toast')).toHaveText('Link copied');
  const url = await page.evaluate(() => (window as unknown as { copied: string }).copied);
  expect(url).toContain('#at=2027-01-13T10:30&for=60&in=madrid,kathmandu&work=9-18');

  const context = await browser.newContext({ timezoneId: 'America/Bogota', locale: 'en-US', baseURL });
  const other = await context.newPage();
  await other.goto(url);
  await expect(times(other)).toHaveText([/^10:30\sAM – 11:30\sAM$/, /^3:15\sPM – 4:15\sPM$/]);
  await expect(other.getByLabel('Meeting name')).toHaveValue('Año & plan');
  await expect(other.locator('.summary')).toContainText('In your time zone');
  await expect(other.locator('.summary')).toContainText(/4:30\sAM/);
  // It does not replace the cities of whoever opens it.
  await other.goto('./hoot/');
  await expect(other.locator('.who b')).toHaveText(['Bogotá']);
  await context.close();
});

test('explains a damaged link', async ({ page }) => {
  await open(page, 'hoot/#at=2027-01-13T15:30&in=');
  await expect(page.getByRole('alert')).toContainText('incomplete or damaged');
  await add(page, 'lima');
  await expect(page.getByRole('alert')).toBeHidden();
  expect(page.url()).not.toContain('#');
});

test('saves the event for the calendar', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Try an example' }).click();
  await expect(rows(page)).toHaveCount(3);
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download for calendar' }).click()]);
  expect(file.suggestedFilename()).toBe('meeting.ics');
  const text = await readFile(await file.path(), 'utf8');
  expect(text).toContain('DTSTART:20270113T140000Z\r\nDTEND:20270113T150000Z\r\nSUMMARY:Meeting\r\n');
  expect(text.replaceAll('\r\n ', '')).toContain('Nairobi: ');
});

test('remembers the cities, removes them and starts over', async ({ page }) => {
  await open(page);
  await add(page, 'sydney');
  await add(page, 'são paulo');
  await page.reload();
  await expect(page.locator('.who b')).toHaveText(['Madrid', 'Sydney', 'São Paulo']);
  await page.getByRole('button', { name: 'Remove Madrid' }).click();
  await expect(page.locator('.who b')).toHaveText(['Sydney', 'São Paulo']);
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(page.locator('.who b')).toHaveText(['Madrid']);
});

test('works offline after the first visit', async ({ page, context }) => {
  await open(page);
  await expect.poll(() => page.evaluate(async () => !!navigator.serviceWorker.controller && !!(await caches.match(new URL('../__kept/en/hoot', location.href)))), { timeout: 15_000 }).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await add(page, 'lima');
  await expect(rows(page)).toHaveCount(2);
});

for (const lang of ['es', 'fr']) {
  test(`fits a small screen in ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page, `${lang}/hoot/#at=2027-01-13T15:30&for=90&in=ho-chi-minh-city,new-orleans,andorra-la-vella,saint-petersburg&work=9-18`);
    await expect(rows(page)).toHaveCount(4);
    expect(await fits(page)).toBe(0);
    await page.locator('.picker-box input').fill('san');
    await expect(option(page).first()).toBeVisible();
    expect(await fits(page)).toBe(0);
  });
}
