import { expect, test, type Page } from '@playwright/test';
import { openPracticeRange } from './practice-range';
import { getCase } from '../src/data';
import { caseState } from '../src/lib/cases';
import { caseState2 } from '../src/lib/cases2';
import type { PracticeSession } from '../src/lib/practiceSession';

const savedSession = (page: Page): Promise<PracticeSession | null> => page.evaluate(() =>
  JSON.parse(localStorage.getItem('mofang.practice.v1') ?? 'null'));

test('查看打乱来源不会启动计时，收起后仍可用空格开练', async ({ page }) => {
  await page.goto('/#/practice?case=pll-t');
  const practice = page.locator('.practice');
  const source = practice.locator('.session-source');
  const summary = source.locator('summary');
  await expect(practice).toHaveAttribute('data-phase', 'ready');
  await summary.press('Space');
  await expect(source).toHaveAttribute('open', '');
  await expect(practice).toHaveAttribute('data-phase', 'ready');
  await summary.press('Enter');
  await expect(source.locator('p')).toBeHidden();
  await practice.locator('.practice-pad').press('Space');
  await expect(practice).toHaveAttribute('data-phase', 'running');
});

test('从搜索结果详情返回时保留关键词、阶数和离开位置', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('searchbox', { name: '搜索公式' });
  await search.fill('OLL 1');
  const results = page.getByRole('region', { name: '搜索结果' });
  const three = results.getByRole('button', { name: '三阶', exact: true });
  await three.click();
  const card = results.locator('a[href="#/case/oll-18"]');
  await card.evaluate(el => el.scrollIntoView({ block: 'center' }));
  const position = await page.evaluate(() => scrollY);
  expect(position).toBeGreaterThan(100);
  await card.click();
  await page.getByRole('button', { name: '‹ 返回' }).click();
  await expect(search).toHaveValue('OLL 1');
  await expect(three).toHaveAttribute('aria-pressed', 'true');
  await expect(results.locator('.case-card')).toHaveCount(11);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(position, 0);
  await card.click();
  await page.getByRole('navigation').getByRole('link', { name: '公式', exact: true }).click();
  await expect(search).toHaveValue('');
  await search.fill('pll-h');
  await results.locator('a[href="#/case/pll-h"]').click();
  await page.goBack();
  await expect(search).toHaveValue('pll-h');
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'OLL 18', exact: true })).toBeVisible();
  await page.goBack();
  await expect(search).toHaveValue('OLL 1');
  await expect(three).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(position, 0);
});

test('查图入口已移除，旧书签进入完整 OLL 列表并可正常返回', async ({ page }) => {
  await page.emulateMedia({ colorScheme: page.viewportSize()!.width === 320 ? 'dark' : 'light' });
  await page.goto('/');
  const lookup = page.getByRole('link', { name: '按图查 OLL' });
  await expect(page.getByRole('searchbox', { name: '搜索公式' })).toBeVisible();
  await expect(lookup).toHaveCount(0);
  await page.goto('/#/set/oll/lookup');
  await expect(page).toHaveURL(/#\/set\/oll$/);
  await expect(page.getByRole('status')).toHaveText('57 个情形');
  await expect(lookup).toHaveCount(0);
  await expect(page.locator('.case-grid .case-card')).toHaveCount(57);
  await page.locator('a[href="#/case/oll-1"]').click();
  await expect(page.getByRole('heading', { name: 'OLL 1', exact: true })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#\/set\/oll$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  await page.goBack();
  await expect(page.getByRole('searchbox', { name: '搜索公式' })).toBeVisible();
});

for (const { set, id } of [{ set: 'oll', id: 'oll-1' }, { set: 'eg1', id: 'eg1-h-1' }]) {
  test(`自己认题 ${set} 核对图解不触动计时，刷新、揭晓和重练都在正确阶段`, async ({ page }) => {
    await page.goto('/#/practice?set=' + set);
    const option = page.getByRole('checkbox', { name: /自己认题/ });
    await expect(option).not.toBeChecked();
    await option.check();
    await page.getByRole('button', { name: '选择情形' }).click();
    const c = getCase(id)!;
    await page.getByRole('button', { name: c.name, exact: true }).click();
    await page.getByRole('button', { name: '开始练习' }).click();
    const practice = page.locator('.practice');
    const time = practice.locator('.practice-time');
    const title = practice.locator('.practice-case strong');
    const diagram = practice.locator('.practice-case .diagram');
    const peek = practice.getByRole('button', { name: '核对图解' });
    await expect(practice).toHaveAttribute('data-phase', 'ready');
    await expect(title).toHaveCount(0);
    await expect(diagram).toHaveCount(0);
    await expect(practice.locator('.practice-scramble')).not.toContainText('对照图解');
    const scramble = await practice.locator('.practice-scramble code').innerText();
    await peek.press('Space');
    await expect(diagram).toBeVisible();
    await expect(title).toHaveCount(0);
    await expect(practice).toHaveAttribute('data-phase', 'ready');
    await time.tap();
    await expect(practice).toHaveAttribute('data-phase', 'running');
    await expect(diagram).toHaveCount(0);
    await page.reload();
    await expect(practice).toHaveAttribute('data-phase', 'paused');
    await expect(title).toHaveCount(0);
    await expect(diagram).toHaveCount(0);
    await time.tap();
    await expect(practice).toHaveAttribute('data-phase', 'running');
    await time.tap();
    await expect(practice).toHaveAttribute('data-phase', 'done');
    await expect(title).toHaveText(c.name);
    await expect(diagram).toBeVisible();
    await practice.getByText('识别提示', { exact: true }).tap();
    await expect(practice.locator('.practice-recognition .recognition')).toBeVisible();
    await practice.getByRole('button', { name: '再练这题' }).tap();
    await expect(practice).toHaveAttribute('data-phase', 'ready');
    await expect(diagram).toHaveCount(0);
    await expect(title).toHaveCount(0);
    await expect(practice.locator('.practice-scramble code')).toHaveText(scramble);
  });
}

for (const id of ['pll-aa', 'eg1-h-1']) {
  test(`详情单题开练 ${id} 沿用所选公式、起手和重载会话`, async ({ page }) => {
    const c = getCase(id)!;
    const selected = c.algs[1];
    expect(selected).toBeTruthy();
    await page.goto('/#/case/' + id);
    await page.locator('.alg-list .alg-play').nth(1).click();
    await page.getByRole('link', { name: '练这题', exact: true }).click();
    const practice = page.locator('.practice');
    await expect(practice).toHaveAttribute('data-phase', 'ready');
    await expect.poll(async () => (await savedSession(page))?.question.alg).toBe(selected);
    const original = (await savedSession(page))!;
    const view = { ...c, algs: [selected] };
    expect(original.poolIds).toEqual([id]);
    expect(original.question.prepared?.state).toEqual(c.set === 'eg1' ? caseState2(view) : caseState(view));
    await page.reload();
    await expect(practice).toHaveAttribute('data-phase', 'ready');
    expect((await savedSession(page))!.question).toEqual(original.question);
    await practice.locator('.practice-time').tap();
    await expect(practice).toHaveAttribute('data-phase', 'running');
    await practice.locator('.practice-time').tap();
    await expect(practice.locator('.practice-result code')).toHaveText(selected);
    await practice.getByRole('button', { name: '‹ 结束' }).click();
    await expect(page.getByRole('heading', { name: c.name, exact: true })).toBeVisible();
    expect(await savedSession(page)).toBeNull();
  });
}

test('EOLR 接续开练保留独立起手、完整公式和接续终点', async ({ page }) => {
  const c = getCase('eolr-3-1-1')!;
  await page.goto('/#/case/' + c.id);
  await page.getByRole('button', { name: '接续 4b', exact: true }).click();
  await page.getByRole('link', { name: '练这题', exact: true }).click();
  await expect(page.locator('.practice')).toHaveAttribute('data-phase', 'ready');
  await expect(page.locator('.practice-case')).toContainText('接续 4b · LR 与顶角归位');
  const session = (await savedSession(page))!;
  expect(session.question.alg).toBe(c.algs[0] + ' ' + c.continuationAlg);
  expect(session.question.prepared?.state).toEqual(caseState(c));
});

test('详情开练允许继续已有练习或明确换题，原有选题范围仍可用', async ({ page }) => {
  await page.goto('/#/practice?set=eg1');
  await page.getByRole('button', { name: '开始练习' }).click();
  await expect(page.locator('.practice')).toHaveAttribute('data-phase', 'ready');
  const original = (await savedSession(page))!;
  const openDrill = async () => {
    await page.goto('/#/case/oll-2');
    await page.getByRole('link', { name: '练这题', exact: true }).click();
    await expect(page.getByRole('heading', { name: '已有一轮练习' })).toBeVisible();
  };
  await openDrill();
  await page.getByRole('link', { name: '继续原练习' }).click();
  await expect(page.locator('.practice')).toHaveAttribute('data-phase', 'ready');
  expect((await savedSession(page))!.question).toEqual(original.question);
  await openDrill();
  await page.getByRole('button', { name: '结束原练习，练这题' }).click();
  await expect.poll(async () => (await savedSession(page))?.poolIds).toEqual(['oll-2']);
  await page.getByRole('button', { name: '‹ 结束' }).click();
  await page.getByRole('navigation').getByRole('link', { name: '练习' }).click();
  await expect(page.locator('.practice-scope-summary')).toHaveText('EG-1');
  await openPracticeRange(page);
  await expect(page.getByRole('button', { name: 'EG-1', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/范围内共 42 个情形/)).toBeVisible();
});
