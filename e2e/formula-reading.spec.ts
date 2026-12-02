import { expect, test } from '@playwright/test';

const gaRaw = "R2 U R' U R' U' R U' R2 D U' R' U R D'";
const gaDisplay = "R2 (U R' U R' U' R U') R2 D (U' R' U R) D'";

test('首屏放大当前公式，复制保留原文，关闭后回到入口', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#/case/pll-ga');
  const focus = page.getByRole('button', { name: '放大公式', exact: true });
  await expect(focus).toBeInViewport();
  await focus.click();
  const dialog = page.getByRole('dialog', { name: 'Ga', exact: true });
  await expect(dialog.locator('.alg')).toHaveText(gaDisplay);
  await dialog.getByRole('button', { name: '复制公式' }).click();
  await expect(dialog.locator('[aria-live="polite"]')).toHaveText('公式已复制');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(gaRaw);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(focus).toBeFocused();

  const other = "R2 u R' U R' U' R u' R2 F' U F";
  await page.getByRole('button', { name: `查看这条公式的起手 ${other}`, exact: true }).click();
  await focus.click();
  await expect(dialog.locator('.alg')).toHaveText(other);
  await dialog.getByRole('button', { name: '关闭' }).click();
  await expect(dialog).toHaveCount(0);
});

for (const formula of [
  { path: '/set/4x4/last-edges', raw: "Uw' R U R' F R' F' R Uw" },
  { path: '/set/puzzle/clock/clock-seven-simul', raw: 'dl(2-,3+) R(1+,4-) DR(3+,2+) \\(2+,1-) UL(4-,2+) L(3+,1-) ur(1+,2-)' },
]) {
  test(`高阶和异形公式可放大、换行并从阅读区复制：${formula.path}`, async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(`/#${formula.path}`);
    const focus = page.getByRole('button', { name: '放大公式' });
    await expect(focus).toBeInViewport();
    await focus.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.locator('.alg')).toHaveText(formula.raw);
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await dialog.getByRole('button', { name: '关闭' }).click();
    await page.locator('.formula-sheet').getByRole('button', { name: '复制公式' }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(formula.raw);
  });
}

test('系统剪贴板拒绝写入时选中原文供手动复制', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: {
    writeText: async () => { throw new DOMException('Write denied', 'NotAllowedError'); },
  } }));
  await page.goto('/#/case/pll-ga');
  const row = page.locator('.formula-reading').first();
  await row.getByRole('button', { name: '复制公式' }).click();
  const raw = row.getByRole('textbox', { name: '公式原文' });
  await expect(raw).toHaveValue(gaRaw);
  await expect(raw).toBeFocused();
  expect(await raw.evaluate((el: HTMLTextAreaElement) => [el.selectionStart, el.selectionEnd])).toEqual([0, gaRaw.length]);
  await expect(row.locator('[aria-live="polite"]')).toBeEmpty();
});
