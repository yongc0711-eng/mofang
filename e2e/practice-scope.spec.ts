import { openPracticeRange, practiceRange } from './practice-range';
import { test, expect, type Page } from '@playwright/test';
import { getCase } from '../src/data';
import { caseState } from '../src/lib/cases';
import { verifySetup } from '../src/lib/practiceTarget';
import type { PracticeSession } from '../src/lib/practiceSession';

const button = (page: Page, group: string, name: string) => page
  .getByRole('group', { name: group, exact: true })
  .getByRole('button', { name, exact: true });

const size = (page: Page, name: string) => button(page, '魔方阶数', name);
const set = (page: Page, name: string) => button(page, '选择公式组', name);
const group = (page: Page, name: string) => button(page, '按分组筛选', name);
const status = (page: Page, name: string) => button(page, '按学习状态筛选', name);
const picked = (page: Page, name: string) => button(page, '选择情形', name);
const chooseCases = (page: Page) => page.getByRole('button', { name: '选择情形', exact: true });
const clearCases = (page: Page) => page.getByRole('button', { name: '清空选择', exact: true });

async function expectCount(page: Page, count: number) {
  await expect(page.locator('.practice-start')).toContainText(`范围内共 ${count} 个情形`);
}

test('练习设置默认收起筛选，键盘展开后可选组，收起并切阶仍保留范围', async ({ page }) => {
  await page.goto('/#/practice?set=pll');
  const range = practiceRange(page);
  const start = page.getByRole('button', { name: '开始练习', exact: true });
  const sets = page.getByRole('group', { name: '选择公式组', exact: true });
  const summary = page.locator('.practice-scope-summary');
  await expect(range).toHaveAttribute('aria-expanded', 'false');
  await expect(sets).toBeHidden();
  await expect(summary).toBeVisible();
  await expect(summary).toContainText('PLL');
  await expectCount(page, 21);
  await expect(start).toBeInViewport();
  await expect(start).toBeEnabled();
  await expect(chooseCases(page)).toBeVisible();
  await expect(page.getByRole('checkbox', { name: /自己认题/ })).toBeVisible();
  await expect(page.getByRole('button', { name: '练习配色', exact: true })).toBeVisible();

  await range.press('Enter');
  await expect(range).toHaveAttribute('aria-expanded', 'true');
  await expect(set(page, 'PLL')).toHaveAttribute('aria-pressed', 'true');
  await group(page, '只换棱').click();
  await status(page, '收藏').click();
  await range.press('Space');
  await expect(sets).toBeHidden();
  await expect(summary).toContainText('只换棱');
  await expect(summary).toContainText('收藏');
  await expectCount(page, 0);
  const feedback = page.locator('.practice-suggestion');
  await expect(feedback).toBeVisible();
  await expect(feedback).toContainText(/调整|更换/);
  await expect(start).toBeDisabled();

  await chooseCases(page).click();
  await picked(page, 'Aa').click();
  await expect(summary).toContainText('手选 1 个情形');
  await expectCount(page, 1);
  await expect(start).toBeEnabled();
  await size(page, '二阶').click();
  await expectCount(page, 126);
  await expect(summary).not.toContainText('手选');
  await size(page, '三阶').click();
  await expectCount(page, 1);
  await expect(summary).toContainText('手选 1 个情形');
  await clearCases(page).click();
  await expectCount(page, 0);
  await openPracticeRange(page);
  await expect(group(page, '只换棱')).toHaveAttribute('aria-pressed', 'true');
  await expect(status(page, '收藏')).toHaveAttribute('aria-pressed', 'true');
});

test('ZBLS 可按最后一对的 F2L 类型选题、刷新同一打乱并记录用时', async ({ page }) => {
  await page.goto('/#/set/zbls');
  await page.getByRole('link', { name: '练习 ZBLS', exact: true }).click();
  await openPracticeRange(page);
  await expect(set(page, 'ZBLS')).toHaveAttribute('aria-pressed', 'true');
  await expectCount(page, 302);
  await group(page, 'F2L 1').click();
  await expectCount(page, 8);
  await chooseCases(page).click();
  await picked(page, 'ZBLS 1-1').click();
  await expectCount(page, 1);
  await page.getByRole('button', { name: '开始练习', exact: true }).click();
  const practice = page.locator('.practice');
  const scramble = page.locator('.practice-scramble code');
  await expect(practice).toHaveAttribute('data-phase', 'ready');
  await expect(scramble).toHaveText(/\S/);
  const before = await scramble.innerText();
  const session = (): Promise<PracticeSession | null> => page.evaluate(() => JSON.parse(localStorage.getItem('mofang.practice.v1') ?? 'null'));
  await expect.poll(async () => (await session())?.question.id).toBe('zbls-1-1');
  const original = (await session())!;
  const diagramState = caseState(getCase('zbls-1-1')!);
  expect(original.poolIds).toEqual(['zbls-1-1']);
  expect(verifySetup(original.question.prepared)).toBe(true);
  expect(original.question.prepared!.state).not.toEqual(diagramState);
  await page.reload();
  await expect(practice).toHaveAttribute('data-phase', 'ready');
  await expect(scramble).toHaveText(before);
  await page.locator('.practice-pad').focus();
  await page.keyboard.press('Enter');
  await expect(practice).toHaveAttribute('data-phase', 'running');
  await page.keyboard.press('Enter');
  await expect(practice).toHaveAttribute('data-phase', 'done');
  const detail = page.getByRole('link', { name: '查看详情', exact: true });
  await expect(detail).toHaveAttribute('href', '#/case/zbls-1-1');
  await detail.click();
  await page.getByRole('link', { name: '练这题', exact: true }).click();
  await page.getByRole('button', { name: '结束原练习，练这题', exact: true }).click();
  await expect(practice).toHaveAttribute('data-phase', 'ready');
  await expect.poll(async () => (await session())?.singleCase).toBe(true);
  const single = (await session())!;
  expect(single.question.prepared?.state).toEqual(diagramState);
});

test('ZBLL 组练习可按角形筛选，刷新后保留同一打乱与范围', async ({ page }) => {
  await page.goto('/#/practice?set=zbll');
  await openPracticeRange(page);
  await expect(set(page, 'ZBLL')).toHaveAttribute('aria-pressed', 'true');
  await expectCount(page, 472);
  await group(page, 'T').click();
  await expectCount(page, 72);
  await page.getByRole('button', { name: '开始练习' }).click();
  const scramble = page.locator('.practice-scramble code');
  await expect(scramble).toBeVisible();
  const before = await scramble.innerText();
  const session = (): Promise<PracticeSession> => page.evaluate(() => JSON.parse(localStorage.getItem('mofang.practice.v1')!));
  const saved = await session();
  expect(saved.poolIds).toHaveLength(72);
  expect(saved.poolIds.every(id => id.startsWith('zbll-t-'))).toBe(true);
  expect(saved.poolIds).toContain(saved.question.id);
  expect(saved.question.scramble).toBe(before);
  await page.reload();
  await expect(scramble).toHaveText(before);
  expect((await session()).question.id).toBe(saved.question.id);
});

test('切换阶数与离开页面后各自恢复公式组、分组、学习状态和手选情形', async ({ page }) => {
  await page.goto('/#/practice');
  await openPracticeRange(page);
  await set(page, 'PLL').click();
  await group(page, '只换棱').click();
  await status(page, '未学').click();
  await expectCount(page, 4);
  await chooseCases(page).click();
  await picked(page, 'Aa').click();
  await expectCount(page, 1);

  await size(page, '二阶').click();
  await expectCount(page, 126);
  await openPracticeRange(page);
  await expect(status(page, '全部')).toHaveAttribute('aria-pressed', 'true');
  await set(page, 'EG-1').click();
  await group(page, 'H').click();
  await status(page, '收藏').click();
  await expectCount(page, 0);
  await chooseCases(page).click();
  await picked(page, 'EG-1 H 1').click();
  await picked(page, 'EG-1 H 2').click();
  await expectCount(page, 2);

  await size(page, '三阶').click();
  await openPracticeRange(page);
  await expect(set(page, 'PLL')).toHaveAttribute('aria-pressed', 'true');
  await expect(group(page, '只换棱')).toHaveAttribute('aria-pressed', 'true');
  await expect(status(page, '未学')).toHaveAttribute('aria-pressed', 'true');
  await expect(picked(page, 'Aa')).toHaveAttribute('aria-pressed', 'true');
  await expectCount(page, 1);
  await clearCases(page).click();
  await expectCount(page, 4);

  await size(page, '二阶').click();
  await page.getByRole('link', { name: '我的', exact: true }).click();
  await page.getByRole('link', { name: '练习', exact: true }).click();
  await expect(size(page, '二阶')).toHaveAttribute('aria-pressed', 'true');
  await openPracticeRange(page);
  await expect(set(page, 'EG-1')).toHaveAttribute('aria-pressed', 'true');
  await expect(group(page, 'H')).toHaveAttribute('aria-pressed', 'true');
  await expect(status(page, '收藏')).toHaveAttribute('aria-pressed', 'true');
  for (const name of ['EG-1 H 1', 'EG-1 H 2']) await expect(picked(page, name)).toHaveAttribute('aria-pressed', 'true');
  await expectCount(page, 2);
  await clearCases(page).click();
  await expectCount(page, 0);
  await status(page, '全部').click();
  await expectCount(page, 4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('组页直达只改对应阶数，详情返回保留后来切换的范围', async ({ page }) => {
  await page.goto('/#/practice');
  await size(page, '二阶').click();
  await openPracticeRange(page);
  await set(page, 'EG-1').click();
  await group(page, 'H').click();
  await chooseCases(page).click();
  await picked(page, 'EG-1 H 1').click();
  await expectCount(page, 1);

  await page.goto('/#/set/eolr');
  await page.getByRole('link', { name: '练习 EOLR', exact: true }).click();
  await expect(size(page, '三阶')).toHaveAttribute('aria-pressed', 'true');
  await openPracticeRange(page);
  await expect(set(page, 'EOLR')).toHaveAttribute('aria-pressed', 'true');
  await expectCount(page, 51);
  await size(page, '二阶').click();
  await openPracticeRange(page);
  await expect(set(page, 'EG-1')).toHaveAttribute('aria-pressed', 'true');
  await expect(group(page, 'H')).toHaveAttribute('aria-pressed', 'true');
  await expectCount(page, 1);

  await page.getByRole('button', { name: '开始练习', exact: true }).click();
  const practice = page.locator('.practice');
  await expect(practice).toHaveAttribute('data-phase', 'ready');
  await page.keyboard.press('Space');
  await expect(practice).toHaveAttribute('data-phase', 'running');
  await page.keyboard.press('Space');
  await expect(practice).toHaveAttribute('data-phase', 'done');
  await page.getByRole('link', { name: '查看详情', exact: true }).click();
  await expect(page).toHaveURL(/#\/case\/eg1-h-1$/);
  await page.getByRole('button', { name: '‹ 返回', exact: true }).click();
  await expect(practice).toHaveAttribute('data-phase', 'done');
  await page.getByRole('button', { name: '‹ 结束', exact: true }).click();
  await expect(size(page, '二阶')).toHaveAttribute('aria-pressed', 'true');
  await expect(picked(page, 'EG-1 H 1')).toHaveAttribute('aria-pressed', 'true');
  await expectCount(page, 1);
  await size(page, '三阶').click();
  await openPracticeRange(page);
  await expect(set(page, 'EOLR')).toHaveAttribute('aria-pressed', 'true');
  await expectCount(page, 51);
});
