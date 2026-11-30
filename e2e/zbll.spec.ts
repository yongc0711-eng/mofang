import { expect, test } from '@playwright/test';

test('ZBLL 的 472 个情形可分批浏览、按形状筛选，并与 PLL 共用已有入口', async ({ page }) => {
  await page.goto('/#/set/zbll');
  const cards = page.locator('.case-card');
  await expect(page.locator('.set-count')).toHaveText('472 个情形');
  await expect(page.getByRole('link', { name: '练习 ZBLL' })).toHaveAttribute('href', '#/practice?set=zbll');
  const pll = page.getByRole('link', { name: 'PLL（21 个情形）' });
  await expect(pll).toHaveAttribute('href', '#/set/pll');
  const target = (await pll.boundingBox())!;
  expect(target.width).toBeGreaterThanOrEqual(32);
  expect(target.height).toBeGreaterThanOrEqual(32);
  await expect(cards).toHaveCount(144);
  const more = page.getByRole('button', { name: /显示更多/ });
  for (const total of [288, 432, 472]) {
    await more.click();
    await expect(cards).toHaveCount(total);
  }
  await expect(more).toHaveCount(0);
  await page.locator('a[href="#/case/zbll-h-40"]').click();
  await expect(page.locator('.case-head .page-title')).toHaveText('ZBLL H 40');
  await expect(page.locator('.player-stage canvas')).toBeVisible();
  await page.getByRole('button', { name: '☆ 收藏' }).click();
  await page.getByRole('button', { name: '‹ 返回', exact: true }).click();
  await expect(cards).toHaveCount(472);
  await page.getByRole('button', { name: '按分组筛选：全部分类', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '选择分类' });
  await expect(dialog.getByRole('button', { name: 'T，72 个情形' })).toBeVisible();
  await dialog.getByRole('button', { name: 'H，40 个情形' }).click();
  await expect(cards).toHaveCount(40);
  await page.getByRole('button', { name: '收藏', exact: true }).click();
  await expect(cards).toHaveCount(1);
  await expect(cards).toHaveAttribute('href', '#/case/zbll-h-40');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
});

test('首页按 ZBLL 编号搜索并打开公式', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox', { name: '搜索公式' }).fill('ZBLL T 72');
  const results = page.getByRole('region', { name: '搜索结果' });
  await expect(results.getByRole('status')).toHaveText('找到 1 条');
  await results.getByRole('link').click();
  await expect(page.locator('.case-head .page-title')).toHaveText('ZBLL T 72');
});
