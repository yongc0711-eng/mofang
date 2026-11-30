import { expect, test } from '@playwright/test';

test('四阶列表、搜索与逐步展开图', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', {name: '四阶，展开全部分组'}).click();
  await page.locator('a[href="#/set/4x4"]').click();
  await expect(page.getByRole('heading', { name: '四阶降阶法' })).toBeVisible();
  await expect(page.locator('.four-link')).toHaveCount(4);
  await page.getByRole('link', { name: /对棱互换/ }).click();
  await expect(page.locator('.player[data-size="4"] canvas')).toBeVisible();
  await page.getByText('同步展开图', {exact:true}).click();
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
  await expect(results.getByRole('status')).toHaveText('找到 3 条');
  await results.getByRole('link', { name: /OLL 特殊/ }).click();
  await expect(page.getByRole('heading', { name: /单棱翻转/ })).toBeVisible();
});

test('四阶试转可单转内层、宽转、撤销并切回三阶', async ({page}) => {
  await page.goto('/#/search');
  const sizes = page.getByRole('group', {name:'魔方阶数'});
  await sizes.getByRole('button', {name:'四阶'}).click();
  await expect(page.locator('.sandbox-layout[data-size="4"] canvas')).toBeVisible();
  await page.getByRole('button', {name:'切换更多转法'}).click();
  await page.getByRole('button', {name:'转动 2R', exact:true}).click();
  await page.getByRole('button', {name:'后缀 2', exact:true}).click();
  await page.getByRole('button', {name:'转动 Rw', exact:true}).click();
  await expect(page.getByLabel('最近转动')).toHaveText('2R Rw2');
  await page.getByRole('button', {name:'撤销最后一转'}).click();
  await expect(page.getByLabel('最近转动')).toHaveText('2R');
  await page.getByRole('button', {name:'复原魔方'}).click();
  await expect(page.locator('.sandbox-history')).toContainText('已转 0 步');
  await sizes.getByRole('button', {name:'三阶'}).click();
  await expect(page.locator('.sandbox-layout[data-size="3"] canvas')).toBeVisible();
});
