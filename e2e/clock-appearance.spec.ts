import { expect, test } from '@playwright/test';

test('魔表卡片和演示在浅色与深色下使用相同的表壳、指针与销色', async ({ page }) => {
  await page.goto('/#/set/puzzle/clock');
  await page.locator('.puzzle-formula-link').first().click();
  const card = page.locator('.clock-case-preview');
  const model = page.locator('.clock-face[aria-hidden="false"]');
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(card).toBeVisible();
    await expect(model).toHaveAttribute('data-face', await card.getAttribute('data-face') as string);
    const dial = card.locator('[data-hour] > circle').first();
    const needle = card.locator('.clock-hand').first();
    await expect(dial).toHaveCSS('fill', 'rgb(251, 251, 251)');
    await expect(needle).toHaveCSS('fill', 'rgb(44, 46, 51)');
    await expect(model.locator('.clock-dial').first()).toHaveCSS('background-color', await dial.evaluate(el => getComputedStyle(el).fill));
    await expect(model.locator('.clock-hand').first()).toHaveCSS('fill', await needle.evaluate(el => getComputedStyle(el).fill));
    const stopColors = await card.locator('stop').evaluateAll(stops => stops.map(el => getComputedStyle(el).stopColor));
    const shell = await model.evaluate(el => getComputedStyle(el).backgroundImage);
    for (const color of stopColors) expect(shell).toContain(color);
    for (const [raised, color] of [['true', 'rgb(255, 200, 0)'], ['false', 'rgb(251, 251, 251)']]) {
      await expect(card.locator(`circle[data-raised="${raised}"]`).first()).toHaveCSS('fill', color);
      const modelPin = model.locator(`.clock-pin[data-raised="${raised}"]`).first();
      expect(await modelPin.evaluate(el => getComputedStyle(el, '::before').backgroundColor)).toBe(color);
    }
    await expect(model.locator('.clock-noon').first()).toHaveCSS('stroke',
      await card.locator('.clock-noon').first().evaluate(el => getComputedStyle(el).stroke));
  }
});
