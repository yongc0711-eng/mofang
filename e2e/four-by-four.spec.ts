import { expect, test } from '@playwright/test';

test('四阶列表、搜索与逐步展开图', async ({ page }) => {
  await page.goto('/');
  await page.locator('a[href="#/set/4x4"]').click();
  await expect(page.getByRole('heading', { name: '四阶降阶法' })).toBeVisible();
  await expect(page.locator('.four-link')).toHaveCount(3);
  await page.getByRole('link', { name: /PLL 特殊/ }).click();
  const diagram = page.getByRole('img', { name: /四阶六面展开图/ });
  await expect(diagram.locator('rect')).toHaveCount(96);
  await expect(page.getByRole('button', { name: '上一步' })).toBeDisabled();
  const next = page.getByRole('button', { name: '下一步' });
  for (let i=0; i<7; i++) await next.click();
  await expect(next).toBeDisabled();
  await expect(page.getByRole('status')).toContainText('7 / 7');
  await page.getByRole('button', { name: '上一步' }).click();
  await expect(page.getByRole('status')).toContainText('6 / 7');
  await page.getByText('实物练习起手', { exact: true }).click();
  await expect(page.locator('.four-setup code')).toHaveText('U2 Uw2 2R2 Uw2 2R2 U2 2R2');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  await page.goto('/');
  await page.getByRole('searchbox').fill('特殊');
  const results = page.getByRole('region', { name: '搜索结果' });
  await results.getByRole('button', { name: '四阶' }).click();
  await expect(results.getByRole('status')).toHaveText('找到 2 条');
  await results.getByRole('link', { name: /OLL 特殊/ }).click();
  await expect(page.getByRole('heading', { name: /单棱翻转/ })).toBeVisible();
});
