import { expect, test, type Page } from '@playwright/test';
import { getCase } from '../src/data';
import { caseState } from '../src/lib/cases';
import { caseState2 } from '../src/lib/cases2';
import type { PracticeSession } from '../src/lib/practiceSession';

const savedSession = (page: Page): Promise<PracticeSession | null> => page.evaluate(() =>
  JSON.parse(localStorage.getItem('mofang.practice.v1') ?? 'null'));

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

test('按图查 OLL 能按侧面区分、撤销，详情返回保留输入', async ({ page }) => {
  await page.emulateMedia({ colorScheme: page.viewportSize()!.width === 320 ? 'dark' : 'light' });
  await page.goto('/');
  await page.locator('#browse-colors').click();
  await page.getByRole('tab', { name: 'CFOP', exact: true }).click();
  await page.getByRole('button', { name: '底面绿色', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: '按图查 OLL' }).click();
  await expect(page.getByRole('heading', { name: '顶面哪些格子是蓝色？' })).toBeVisible();
  const results = page.getByRole('region', { name: '匹配情形' });
  const grid = page.getByRole('group', { name: '顶面九格' });
  await expect(grid.getByRole('button')).toHaveCount(9);
  await expect(grid.getByRole('button', { name: '中心' })).toBeDisabled();
  const corner = grid.getByRole('button', { name: '左后角' });
  expect((await corner.boundingBox())!.width).toBeGreaterThanOrEqual(32);
  await expect(results.locator('.case-card')).toHaveCount(2);
  await page.getByRole('button', { name: '2 面' }).click();
  await expect(results.locator('.case-card')).toHaveCount(1);
  await results.locator('a[href="#/case/oll-1"]').click();
  await page.goBack();
  await expect(results.locator('.case-card')).toHaveCount(1);
  await page.getByRole('button', { name: '撤销上一步' }).click();
  await corner.click();
  const front = page.getByRole('group', { name: '前面顶行' });
  await front.getByRole('button', { name: '左格和中格' }).click();
  await expect(results.locator('.case-card')).toHaveCount(1);
  await expect(results.locator('.case-name')).toHaveText('OLL 4');
  await corner.click();
  await expect(page.getByRole('button', { name: '撤销上一步' })).toHaveCount(0);
  const reset = page.getByRole('button', { name: '重置' });
  await expect(reset).toBeDisabled();
  await grid.getByRole('button', { name: '右前角' }).click();
  await expect(reset).toBeEnabled();
  await reset.click();
  await expect(results.locator('.case-card')).toHaveCount(2);
  await grid.getByRole('button', { name: '后棱' }).click();
  await expect(results.getByRole('status')).toHaveText('没有匹配的情形');
  for (const button of await grid.getByRole('button').all()) {
    if (await button.getAttribute('aria-pressed') === 'false') await button.click();
  }
  await expect(results.getByRole('status')).toHaveText('顶面已定向，OLL 已完成');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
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
  await expect(page.getByRole('button', { name: 'EG-1', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/范围内共 42 个情形/)).toBeVisible();
});
