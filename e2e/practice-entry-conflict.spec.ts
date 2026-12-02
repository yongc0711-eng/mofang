import { expect, test, type Page } from '@playwright/test';
import type { PracticeSession } from '../src/lib/practiceSession';

const session = (page: Page): Promise<PracticeSession | null> => page.evaluate(() =>
  JSON.parse(localStorage.getItem('mofang.practice.v1') ?? 'null'));

test('已有练习时，指定新范围可以继续原题，也可以确认后切换', async ({ page }) => {
  await page.goto('/#/practice?set=pyraminx');
  await page.getByRole('button', { name: '开始练习' }).click();
  const practice = page.locator('.practice');
  await expect(practice).toHaveAttribute('data-phase', 'ready');
  await practice.locator('.practice-pad').press('Enter');
  await practice.locator('.practice-pad').press('Enter');
  await expect(practice).toHaveAttribute('data-phase', 'done');
  const original = (await session(page))!;
  const openClock = async () => {
    await page.goto('/#/set/puzzle/clock');
    await page.getByRole('link', { name: '练习本组', exact: true }).click();
    await expect(page.getByRole('heading', { name: '已有一轮练习' })).toBeVisible();
    await expect(page.getByText(/切换到「魔表」/)).toBeVisible();
    expect((await session(page))!.question).toEqual(original.question);
  };
  await openClock();
  await page.getByRole('link', { name: '继续原练习' }).click();
  await expect(practice).toHaveAttribute('data-phase', 'done');
  expect((await session(page))!.poolIds).toEqual(original.poolIds);
  await openClock();
  await page.reload();
  await expect(page.getByRole('heading', { name: '已有一轮练习' })).toBeVisible();
  await page.getByRole('button', { name: '结束原练习，切换范围' }).click();
  await expect(page.getByRole('button', { name: '选择练习器型：魔表' })).toBeVisible();
  expect(await session(page)).toBeNull();
  expect(await page.evaluate(id => JSON.parse(localStorage.getItem('mofang.user.v1')!).cases[id].times, original.question.id)).toEqual([original.elapsedMs]);
  await page.getByRole('button', { name: '开始练习' }).click();
  await expect(practice).toHaveAttribute('data-phase', 'ready');
  expect((await session(page))!.poolIds.every(id => id.startsWith('clock:'))).toBe(true);
});

test('经公式组入口手选一题后，刷新和从详情返回都直接恢复同一轮', async ({ page }) => {
  await page.goto('/#/practice?set=pyraminx');
  await page.getByRole('button', { name: '选择情形', exact: true }).click();
  await page.getByRole('group', { name: '选择情形', exact: true }).getByRole('button', { name: '尖角对色' }).click();
  await page.getByRole('button', { name: '开始练习' }).click();
  const practice = page.locator('.practice');
  await expect(practice).toHaveAttribute('data-phase', 'ready');
  const id = 'pyraminx:pyra-tip';
  expect((await session(page))!.poolIds).toEqual([id]);
  await page.reload();
  await expect(practice).toHaveAttribute('data-phase', 'ready');
  await practice.locator('.practice-pad').press('Enter');
  await practice.locator('.practice-pad').press('Enter');
  await practice.getByRole('link', { name: '查看详情' }).click();
  await page.goBack();
  await expect(practice).toHaveAttribute('data-phase', 'done');
  expect((await session(page))!.question.id).toBe(id);
  await practice.getByRole('button', { name: '‹ 结束' }).click();
  await expect(page.locator('.practice-scope-summary')).toHaveText('手选 1 个情形');
});

test('相同公式范围直接续练，同一器型切到收藏仍需选择', async ({ page }) => {
  await page.goto('/#/set/puzzle/pyraminx/pyra-tip');
  await page.getByRole('button', { name: '☆ 收藏', exact: true }).click();
  await page.goto('/#/practice?set=pyraminx');
  await page.getByRole('button', { name: '开始练习' }).click();
  const practice = page.locator('.practice');
  await expect(practice).toHaveAttribute('data-phase', 'ready');
  const original = (await session(page))!;
  await page.goto('/#/set/puzzle/pyraminx');
  await page.getByRole('link', { name: '练习本组', exact: true }).click();
  await expect(practice).toHaveAttribute('data-phase', 'ready');
  expect((await session(page))!.question).toEqual(original.question);
  await page.getByRole('navigation').getByRole('link', { name: '我的', exact: true }).click();
  await page.getByRole('link', { name: '1 收藏', exact: true }).click();
  await page.getByRole('link', { name: '练习本组：金字塔', exact: true }).click();
  await expect(page.getByText(/切换到「金字塔 · 收藏」/)).toBeVisible();
  await page.getByRole('button', { name: '结束原练习，切换范围' }).click();
  await expect(page.locator('.practice-pool')).toHaveText('范围内共 1 个情形');
});
