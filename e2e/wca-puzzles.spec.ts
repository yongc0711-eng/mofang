import { expect, test, type Locator, type Page } from '@playwright/test';
import type { TwistyPlayer } from 'cubing/twisty';
import { PUZZLES, type PuzzleId } from '../src/data/puzzleCatalog';

async function modelState(page: Page, puzzle: PuzzleId) {
  if (puzzle === 'clock') return page.locator('.clock-stage [data-hour]').evaluateAll(dials =>
    dials.map(el => el.getAttribute('data-hour')).join(','));
  if (puzzle === 'square1') return page.locator('.side-model [data-shape]').getAttribute('data-shape');
  return page.locator('twisty-player').evaluate(async el =>
    JSON.stringify((await (el as TwistyPlayer).experimentalModel.currentPattern.get()).patternData));
}

// A WebGL model can report the right state while a zero-height canvas draws nothing.
async function visibleModelFraction(stage: Locator) {
  const png = (await stage.screenshot()).toString('base64');
  return stage.evaluate(async (_, encoded) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + encoded;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(image, 0, 0);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const background = ctx.getImageData(8, 8, 1, 1).data;
    let colored = 0;
    for (let i = 0; i < data.length; i += 4) {
      const difference = Math.max(Math.abs(data[i] - background[0]), Math.abs(data[i + 1] - background[1]),
        Math.abs(data[i + 2] - background[2]));
      if (difference > 90) colored++;
    }
    return colored / (canvas.width * canvas.height);
  }, png);
}

for (const puzzle of PUZZLES) {
  test(`${puzzle.name}从目录演示公式、接手起手、撤销试转`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/');
    const method = ['5x5x5', '6x6x6', '7x7x7'].includes(puzzle.id) ? '高阶' : '异形';
    const deck = page.getByRole('region', { name: `${method}卡堆`, exact: true });
    await deck.getByRole('button', { name: `${method}，展开全部分组`, exact: true }).click();
    const entry = deck.locator(`a[href="#/set/puzzle/${puzzle.id}"]`);
    await expect(entry).toContainText(`已掌握 0 / ${puzzle.formulas.length}`);
    await entry.click();
    const links = page.locator('.puzzle-formula-link');
    await expect(links).toHaveCount(puzzle.formulas.length);
    await expect(links.first().locator('.diagram svg')).toBeVisible();
    await expect(links.first().locator('.alg')).toHaveText(puzzle.formulas[0].alg);
    await links.first().click();
    const next = page.getByRole('button', { name: '下一步', exact: true });
    await expect(next).toBeEnabled();
    await expect(page.locator('.player-controls .ctl')).toHaveCount(5);
    await expect(page.getByRole('group', { name: '播放速度' }).getByRole('button')).toHaveCount(4);
    await expect.poll(() => visibleModelFraction(page.locator('.player-stage'))).toBeGreaterThan(0.03);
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
    await expect.poll(() => visibleModelFraction(page.locator('.sandbox-stage'))).toBeGreaterThan(0.03);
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
  await page.getByRole('button', { name: '按分组筛选：全部分类' }).click();
  await page.getByRole('button', { name: '棱块排列 · EP，54 个情形' }).click();
  await expect(page.locator('.puzzle-formula-link')).toHaveCount(54);
  await page.locator('.puzzle-formula-link').first().click();
  await expect(page.getByRole('button', { name: '下一步', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: '‹ 返回', exact: true }).click();
  await expect(page.getByRole('button', { name: '按分组筛选：棱块排列 · EP' })).toBeVisible();
  await expect(page.locator('.puzzle-formula-link')).toHaveCount(54);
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
