import { expect, test } from '@playwright/test';

// Buttons are larger for the finger, so what fits with a mouse may not fit in a phone.
const PAGES = ['diffalyze', 'diffalyze/images', 'diffalyze/documents', 'puff', 'blot', 'sheaf', 'comb', 'braces', 'braces/compare', 'hoot', 'quirk', 'quirk/read', 'squawk'];
for (const lang of ['', 'es/', 'fr/']) {
  test(`every tool fits a small phone with its example (${lang || 'en/'}) @phone`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 360, height: 740 });
    for (const path of PAGES) {
      await page.goto(`./${lang}${path}/`);
      await expect(page.locator('[data-ready=true]').first()).toBeVisible();
      const example = page.getByRole('button', { name: /example|ejemplo|exemple/i }).first();
      if (await example.count()) {
        await example.click();
        await page.waitForTimeout(1200);
      }
      const outside = () => [...document.querySelectorAll('.tool .bar .btn, .tool .bar .seg button, .tool .foot .btn')]
        .filter((el) => el.getClientRects().length && el.getBoundingClientRect().right > el.closest('.tool')!.getBoundingClientRect().right).map((el) => el.textContent);
      expect.soft(await page.evaluate(outside), `${lang}${path}`).toEqual([]);
      expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${lang}${path}`).toBe(0);
    }
  });
}
