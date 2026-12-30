import { expect, test, type Page } from '@playwright/test';

/** Drags the corner of a text box. The window is tall because simulated mice misbehave in Firefox when they leave it. */
async function drag(page: Page, n: number, by: number, canDrag: boolean) {
  const area = page.locator('textarea').nth(n);
  // Away from the bottom of the window, where there is no room to drag.
  await area.evaluate((el) => scrollBy({ top: el.getBoundingClientRect().bottom - innerHeight + 200, behavior: 'instant' }));
  await expect(area).toHaveCSS('resize', 'vertical');
  const box = (await area.boundingBox())!;
  if (!canDrag) {
    // The same that dragging does.
    await area.evaluate((el, height) => { el.style.height = `${height}px`; }, box.height + by);
    return { before: box.height, after: (await area.boundingBox())!.height };
  }
  const [x, y] = [box.x + box.width - 5, box.y + box.height - 5];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + by, { steps: 5 });
  await page.mouse.up();
  return { before: box.height, after: (await area.boundingBox())!.height };
}

for (const width of [1280, 600]) {
  for (const [path, count] of [['diffalyze/', 2], ['diffalyze/documents/', 2], ['braces/', 1], ['braces/compare/', 2], ['quirk/', 1]] as const) {
    test(`text boxes of ${path} can be resized at ${width} px`, async ({ page, browserName }) => {
      // WebKit for Linux, where Safari does not exist, has no corner to drag.
      const canDrag = browserName !== 'webkit' || process.platform !== 'linux';
      await page.setViewportSize({ width, height: 1400 });
      await page.goto(`./${path}`);
      await expect(page.locator('.tool')).toHaveAttribute('data-ready', 'true');
      if (path === 'quirk/') await page.getByRole('button', { name: 'Text', exact: true }).click();
      await expect(page.locator('textarea')).toHaveCount(count);
      for (let n = 0; n < count; n++) {
        const { before, after } = await drag(page, n, 80, canDrag);
        expect(after - before).toBeGreaterThan(60);
      }
      // What comes below moves down instead of being covered.
      const [last, foot] = await Promise.all([page.locator('textarea').last().boundingBox(), page.locator('.tool .foot').boundingBox()]);
      expect(foot!.y).toBeGreaterThanOrEqual(last!.y + last!.height - 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    });
  }
}
