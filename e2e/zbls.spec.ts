import { expect, test } from '@playwright/test';

test('ZBLS 列表可从最后一组打开情形，返回后可进入 ZBLL', async ({ page }) => {
  await page.goto('/#/set/zbls');
  await expect(page.locator('.set-count')).toHaveText('302 个情形');
  const cards = page.locator('.case-card');
  await expect(cards).toHaveCount(144);
  for (const total of [288, 302]) {
    await page.getByRole('button', { name: /显示更多/ }).click();
    await expect(cards).toHaveCount(total);
  }
  await page.getByRole('button', { name: '按分组筛选：全部分类' }).click();
  const dialog = page.getByRole('dialog', { name: '选择分类' });
  await dialog.getByRole('button', { name: 'F2L 41，2 个情形' }).click();
  await expect(cards).toHaveCount(2);
  await page.locator('a[href="#/case/zbls-41-2"]').click();
  await expect(page.locator('.case-head .page-title')).toHaveText('ZBLS 41-2');
  await expect(page.locator('.case-head .diagram svg polygon')).toHaveCount(27);
  await expect(page.locator('.player-stage canvas')).toBeVisible();
  await page.getByRole('button', { name: '‹ 返回', exact: true }).click();
  await expect(cards).toHaveCount(2);
  await expect(page.getByRole('button', { name: '按分组筛选：F2L 41' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  const next = page.getByRole('link', { name: 'ZBLL', exact: true });
  expect((await next.boundingBox())!.height).toBeGreaterThanOrEqual(32);
  await next.click();
  await expect(page.locator('.set-count')).toHaveText('472 个情形');
});

test('首页按 ZBLS 编号搜索，收藏可保存到下次打开', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox', { name: '搜索公式' }).fill('ZBLS 1-8');
  const results = page.getByRole('region', { name: '搜索结果' });
  await expect(results.getByRole('status')).toHaveText('找到 1 条');
  await results.getByRole('link').click();
  await expect(page.locator('.case-head .page-title')).toHaveText('ZBLS 1-8');
  await page.getByRole('button', { name: '☆ 收藏' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: '★ 已收藏' })).toHaveAttribute('aria-pressed', 'true');
});
