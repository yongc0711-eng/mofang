import { expect, test, type Page } from '@playwright/test';
import type { TwistyPlayer } from 'cubing/twisty';
import { PUZZLES, type PuzzleId } from '../src/data/puzzleCatalog';

async function modelState(page: Page, puzzle: PuzzleId) {
  if (puzzle === 'clock') return page.locator('.clock-stage [data-hour]').evaluateAll(dials =>
    dials.map(el => el.getAttribute('data-hour')).join(','));
  if (puzzle === 'square1') return page.locator('[data-shape]').getAttribute('data-shape');
  return page.locator('twisty-player').evaluate(async el =>
    JSON.stringify((await (el as TwistyPlayer).experimentalModel.currentPattern.get()).patternData));
}

for (const puzzle of PUZZLES) {
  test(`${puzzle.name}从目录演示公式、接手起手、撤销试转`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/');
    await page.locator(`.puzzle-directory a[href="#/set/puzzle/${puzzle.id}"]`).click();
    const links = page.locator('.puzzle-formula-link');
    await expect(links).toHaveCount(puzzle.formulas.length);
    await links.first().click();
    const next = page.getByRole('button', { name: '下一步', exact: true });
    await expect(next).toBeEnabled();
    const initial = await modelState(page, puzzle.id);
    expect(initial).toBeTruthy();
    await next.click();
    await expect.poll(() => modelState(page, puzzle.id)).not.toBe(initial);
    await page.getByRole('button', { name: '回到起手', exact: true }).click();
    await expect.poll(() => modelState(page, puzzle.id)).toBe(initial);
    await page.getByRole('link', { name: '从起手试转' }).click();
    const turn = puzzle.id === 'clock' ? page.getByRole('button', { name: '顺时针 +1', exact: true })
      : page.getByRole('button', { name: puzzle.id === 'square1' ? '转动 (1,0)' : '转动 R', exact: true });
    await expect(turn).toBeEnabled();
    await expect.poll(() => modelState(page, puzzle.id)).toBe(initial);
    await turn.click();
    await expect.poll(() => modelState(page, puzzle.id)).not.toBe(initial);
    await page.getByRole('button', { name: '撤销', exact: true }).click();
    await expect.poll(() => modelState(page, puzzle.id)).toBe(initial);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
    expect(errors).toEqual([]);
  });
}

test('搜索、收藏与学习进度能回到同一条异形公式', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox').fill('金字塔');
  const results = page.getByRole('region', { name: '搜索结果' });
  await results.getByRole('button', { name: '其他器型' }).click();
  const total = PUZZLES.find(p => p.id === 'pyraminx')!.formulas.length;
  await expect(results.getByRole('status')).toHaveText(`找到 ${total} 条`);
  if (total > 36) await results.getByRole('button', { name: /显示更多公式/ }).click();
  await expect(results.locator('.puzzle-formula-link')).toHaveCount(total);
  await results.locator('.puzzle-formula-link').first().click();
  const detail = page.url();
  await page.getByRole('button', { name: '☆ 收藏', exact: true }).click();
  await page.getByRole('button', { name: '已掌握', exact: true }).click();
  await page.getByRole('link', { name: '我的', exact: true }).click();
  await page.locator('a[href*="/me/favorites"]').click();
  await page.locator('.puzzle-formula-link').click();
  await expect(page).toHaveURL(detail);
  await expect(page.getByRole('button', { name: '已掌握', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('SQ-1 按解法阶段查看棱排列，详情返回保留筛选', async ({ page }) => {
  await page.goto('/#/set/puzzle/square1');
  const stage = page.getByRole('combobox', { name: '解法阶段' });
  await stage.selectOption('棱块排列 · EP');
  await expect(page.locator('.puzzle-formula-link')).toHaveCount(54);
  await page.locator('.puzzle-formula-link').first().click();
  await expect(page.getByRole('button', { name: '下一步', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: '‹ 返回', exact: true }).click();
  await expect(stage).toHaveValue('棱块排列 · EP');
});

test('Ortega 全十二式可打开，二阶实物模型与试转匹配', async ({ page }) => {
  await page.goto('/#/set/puzzle/ortega');
  await expect(page.locator('.puzzle-formula-link')).toHaveCount(12);
  await page.getByRole('link', { name: /上下对换/ }).click();
  await expect(page.locator('.puzzle-alg')).toHaveText('R2 F2 R2');
  const next = page.getByRole('button', { name: '下一步', exact: true });
  for (let turn = 0; turn < 3; turn++) await next.click();
  await expect(next).toBeDisabled();
  await page.getByRole('link', { name: '自由试转' }).click();
  await expect(page.locator('.sandbox-layout')).toHaveAttribute('data-size', '2');
  await page.getByRole('button', { name: '转动 R', exact: true }).click();
  await expect(page.locator('.sandbox-history')).toContainText('已转 1 步');
});

test.describe('离线器型', () => {
  test.use({ serviceWorkers: 'allow' });
  test('安装离线缓存后冷启动五魔模型', async ({ page, context }) => {
    await page.goto('/');
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await context.setOffline(true);
    await page.goto('/#/search?puzzle=megaminx');
    await page.reload();
    const turn = page.getByRole('button', { name: '转动 R', exact: true });
    await expect(turn).toBeEnabled();
    const initial = await modelState(page, 'megaminx');
    await turn.click();
    await expect.poll(() => modelState(page, 'megaminx')).not.toBe(initial);
  });
});
