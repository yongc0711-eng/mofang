import { expect, test } from '@playwright/test';
import { getCase } from '../src/data';
import { parseAlg } from '../src/lib/alg';
import { applyMoves, invertMoves, normalizeRotation, solved, STICKERS, type Face } from '../src/lib/cube';

const faces: Record<Face, string> = { F: '前面', R: '右面', B: '后面', L: '左面', U: '顶面', D: '底面' };

test('ZBLL 从列表对照一颗实物逐步选色，打开唯一结果后返回原观察', async ({ page }) => {
  const c = getCase('zbll-h-40')!;
  const state = normalizeRotation(applyMoves(solved(), [
    ...parseAlg('U2'), ...invertMoves(parseAlg(c.algs[0])), ...parseAlg("U'"),
  ]));
  await page.goto('/#/set/zbll');
  await page.getByRole('link', { name: '按实物找公式' }).click();
  await expect(page.getByRole('heading', { name: 'ZBLL 实物查找' })).toBeVisible();
  const panel = page.locator('.zb-question');
  const count = panel.getByRole('status');
  await expect(count).toHaveText('剩余 472 个情形');
  const corners = panel.getByRole('group', { name: '顶面角块' });
  for (const [i, id] of [0, 2, 6, 8].entries()) {
    if (STICKERS[state[id]].face === 'U') await corners.getByRole('button').nth(i).click();
  }
  await panel.getByRole('button', { name: '确认顶面' }).click();
  const heading = panel.getByRole('heading');
  await expect(heading).toHaveText(/哪个中心同色/);
  for (let n = 0; n < 16 && (await heading.innerText()).includes('哪个中心同色'); n++) {
    const prompt = await heading.innerText();
    const face = (Object.keys(faces) as Face[]).find(f => prompt.startsWith(faces[f]))!;
    const square = await panel.locator('.zb-probe > span').evaluateAll(cells => cells.findIndex(cell => cell.hasAttribute('data-target')));
    expect(square).toBeGreaterThanOrEqual(0);
    const id = STICKERS.filter(s => s.face === face)[square].id;
    const value = STICKERS[state[id]].face;
    await panel.getByRole('button', { name: faces[value] + '中心', exact: true }).click();
    await expect(heading).not.toHaveText(prompt);
  }
  await expect(count).toHaveText('剩余 1 个情形');
  const hit = page.getByRole('region', { name: '候选公式' }).getByRole('link');
  await expect(hit).toHaveAttribute('href', '#/case/zbll-h-40');
  await hit.click();
  await expect(page.locator('.case-head .page-title')).toHaveText(c.name);
  await page.getByRole('button', { name: '‹ 返回' }).click();
  await expect(hit).toHaveAttribute('href', '#/case/zbll-h-40');
  await panel.getByRole('button', { name: '上一步' }).click();
  await expect(heading).toHaveText(/哪个中心同色/);
  await panel.getByRole('button', { name: '重新查找' }).click();
  await expect(count).toHaveText('剩余 472 个情形');
  await page.getByRole('button', { name: 'ZBLL 公式列表' }).click();
  await expect(page).toHaveURL(/#\/set\/zbll$/);
});

test('ZBLS 对照角棱与顶色，能改正矛盾观察并定位到原公式', async ({ page }) => {
  await page.goto('/#/set/zbls');
  await page.getByRole('link', { name: '按实物找公式' }).click();
  const panel = page.locator('.zb-question');
  await expect(panel.getByRole('status')).toHaveText('剩余 302 个情形');
  for (const pick of ['顶层右前角', '前面', '顶层右棱', '顶面']) {
    await panel.getByRole('button', { name: pick, exact: true }).press('Enter');
  }
  const edges = panel.getByRole('group', { name: '顶面棱块' });
  for (const name of ['后棱', '左棱', '右棱', '前棱']) {
    const cell = edges.getByRole('button', { name });
    const bounds = (await cell.boundingBox())!;
    expect(Math.min(bounds.width, bounds.height)).toBeGreaterThanOrEqual(32);
    await cell.click();
  }
  await panel.getByRole('button', { name: '确认顶面' }).click();
  await expect(panel.getByRole('heading')).toHaveText('没有匹配的情形');
  await panel.getByRole('button', { name: '上一步' }).click();
  await expect(edges.getByRole('button', { name: '右棱' })).toHaveAttribute('aria-pressed', 'true');
  await edges.getByRole('button', { name: '右棱' }).click();
  await panel.getByRole('button', { name: '确认顶面' }).click();
  await expect(panel.getByRole('status')).toHaveText('剩余 1 个情形');
  await expect(page.getByRole('region', { name: '候选公式' }).getByRole('link')).toHaveAttribute('href', '#/case/zbls-1-1');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
});

test.describe('离线实物查找', () => {
  test.use({ serviceWorkers: 'allow', colorScheme: 'dark' });
  test('离线打开查找、沿用非默认顶色，四角朝上可进入已有 PLL', async ({ page, context }) => {
    await page.addInitScript(() => localStorage.setItem('mofang.device.v1', JSON.stringify({ cfop: { bottomColor: 'yellow' } })));
    await page.goto('/');
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await context.setOffline(true);
    await page.goto('/#/set/zbll/find');
    await page.reload();
    const corners = page.getByRole('group', { name: '顶面角块' });
    const center = corners.locator('> *').nth(4);
    await expect(center).toHaveAttribute('style', /--cube-d/);
    for (const cell of await corners.getByRole('button').all()) await cell.click();
    await page.getByRole('button', { name: '确认顶面' }).click();
    await page.getByRole('link', { name: '查看 PLL 排列公式' }).click();
    await expect(page).toHaveURL(/#\/set\/pll$/);
    await expect(page.locator('.set-count')).toHaveText('21 个情形');
  });
});
