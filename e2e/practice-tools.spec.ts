import { openPracticeRange } from './practice-range';
import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const savedSession = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mofang.practice.v1')!));

for (const [size, path] of [[2, 'case/cll-as-1'], [3, 'case/pll-t'], [4, 'set/4x4/pll-parity']] as const) {
  test(`${size} 阶从中间一步接手试转、撤销，返回同一帧继续播放`, async ({ page }) => {
    await page.goto('/#/' + path);
    await button(page, '下一步').click();
    await expect(button(page, '播放')).toBeVisible();
    const progress = page.getByRole('slider', { name: '播放进度' });
    const at = await progress.inputValue();
    expect(Number(at)).toBeGreaterThan(0);
    const stage = (await page.locator('.player-stage canvas').boundingBox())!;
    await page.mouse.move(stage.x + stage.width / 2, stage.y + stage.height / 2);
    await page.mouse.down();
    await page.mouse.move(stage.x + stage.width / 2 + 50, stage.y + stage.height / 2 + 10);
    await page.mouse.up();
    await button(page, '从这一步试转').click();
    const dialog = page.getByRole('dialog', { name: '第 1 步后试转' });
    await expect(dialog.locator(`.sandbox-layout[data-size="${size}"] canvas`)).toBeVisible();
    await expect(button(page, '撤销最后一转')).toBeDisabled();
    await button(page, '转动 U').click();
    await expect(dialog.getByLabel('最近转动')).toHaveText('U');
    await button(page, '撤销最后一转').click();
    await expect(dialog.locator('.sandbox-queue')).toHaveText('待转 0 / 16');
    await button(page, '返回公式').click();
    await expect(dialog).toHaveCount(0);
    await expect(progress).toHaveValue(at);
    await button(page, '下一步').click();
    await expect(button(page, '播放')).toBeVisible();
    expect(Number(await progress.inputValue())).toBeGreaterThan(Number(at));
  });
}

test('分段第 2 至 3 步实际回绕，退出后可播到公式终点', async ({ page }) => {
  await page.goto('/#/set/4x4/pll-parity');
  await button(page, '2x').click();
  await button(page, '分段循环').click();
  const dialog = page.getByRole('dialog', { name: '分段循环' });
  await dialog.getByRole('button', { name: '第 2 步 U2', exact: true }).click();
  await dialog.getByRole('button', { name: '第 3 步 2R2', exact: true }).click();
  await dialog.getByRole('button', { name: '循环播放' }).click();
  await expect(page.locator('.move-track [data-loop]')).toHaveText(['U2', '2R2']);
  const samples = await page.locator('.player-scrubber').evaluate((el: HTMLInputElement) => new Promise<{ low: number; high: number; wraps: number }>(resolve => {
    let prev = el.valueAsNumber, low = prev, high = prev, wraps = 0;
    const start = performance.now();
    function sample() {
      const value = el.valueAsNumber;
      if (value < prev) wraps++;
      prev = value; low = Math.min(low, value); high = Math.max(high, value);
      if (wraps === 2 || performance.now() - start > 10000) resolve({ low, high, wraps });
      else requestAnimationFrame(sample);
    }
    sample();
  }));
  expect(samples.wraps).toBe(2);
  expect(samples.low).toBeGreaterThanOrEqual(938);
  expect(samples.high).toBeLessThanOrEqual(3 * 938);
  await button(page, '暂停').click();
  await button(page, '分段循环').click();
  await button(page, '退出循环').click();
  await expect(page.locator('.move-track [data-loop]')).toHaveCount(0);
  await button(page, '跳到结尾').click();
  await expect(button(page, '下一步')).toBeDisabled();
});

test('四阶状态、收藏、定点计时及收藏练习共享同一条记录', async ({ page }) => {
  await page.goto('/#/set/4x4/adjacent-parity');
  await button(page, '☆ 收藏').click();
  await button(page, '学习中').click();
  await page.getByRole('link', { name: '练这题', exact: true }).click();
  const practice = page.locator('.practice');
  await expect(practice).toHaveAttribute('data-size', '4');
  const setup = await practice.locator('.practice-scramble code').innerText();
  expect(setup).toContain('2R2');
  const pad = practice.locator('.practice-pad');
  await pad.press('Enter');
  await expect(practice).toHaveAttribute('data-phase', 'running');
  await page.reload();
  await expect(practice).toHaveAttribute('data-phase', 'paused');
  await expect(practice.locator('.practice-scramble code')).toHaveText(setup);
  await pad.press('Enter'); await pad.press('Enter');
  await expect(practice).toHaveAttribute('data-phase', 'done');
  await button(page, '再练这题').click();
  await expect(practice).toHaveAttribute('data-phase', 'ready');
  await button(page, '‹ 结束').click();
  await page.getByRole('navigation').getByRole('link', { name: '我的', exact: true }).click();
  await page.getByRole('link', { name: '1 收藏', exact: true }).click();
  await expect(button(page, '四阶')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('link', { name: '练习收藏' }).click();
  await expect(button(page, '四阶')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.practice-pool')).toHaveText('范围内共 1 个情形');
  await button(page, '开始练习').click();
  await expect(practice.locator('.practice-scramble code')).toHaveText(setup);
});

test('手选按编号搜索，保存组合、刷新、编辑后可一键开练', async ({ page }) => {
  await page.goto('/#/practice');
  await button(page, '选择情形').click();
  const search = page.getByRole('searchbox', { name: '搜索练习情形' });
  expect(await page.getByRole('group', {name:'选择情形'}).getByRole('button').count()).toBeLessThan(100);
  await search.fill('zbll-t-72');
  await button(page, 'ZBLL T 72').click();
  await search.fill('pll-t'); await button(page, 'T').click();
  await page.getByLabel('练习单名称').fill('周末两题');
  await button(page, '保存练习单').click();
  await page.reload();
  await button(page, '编辑 周末两题').click();
  await expect(page.locator('.practice-pool')).toHaveText('范围内共 2 个情形');
  await search.fill('zbll-t-72');
  await expect(button(page, 'ZBLL T 72')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'ZBLL T 72').click();
  await page.getByLabel('练习单名称').fill('单练 T');
  await button(page, '保存修改').click();
  await button(page, '练习 单练 T').click();
  await expect(page.locator('.practice')).toHaveAttribute('data-phase','ready');
  expect((await savedSession(page)).poolIds).toEqual(['pll-t']);
  await button(page, '‹ 结束').click();
  await button(page, '编辑 单练 T').click(); await button(page, '删除').click();
  await expect(button(page, '练习 单练 T')).toHaveCount(0);
});

test('ZB 连练只摆一次起手，分段后刷新、停表、回看和重练', async ({ page }) => {
  await page.goto('/#/practice?set=zbls');
  await openPracticeRange(page);
  await button(page, '收藏').click();
  await expect(page.locator('.practice-pool')).toHaveText('范围内共 0 个情形');
  await page.goto('/#/set/zbls');
  await page.getByRole('link', {name:'ZBLS → ZBLL 连练'}).click();
  await openPracticeRange(page);
  await expect(page.getByRole('checkbox', {name:/ZBLS → ZBLL 连练/})).toBeChecked();
  await expect(page.locator('.practice-pool')).toHaveText('范围内共 302 个情形');
  await button(page, '开始练习').click();
  const practice = page.locator('.practice'), pad = practice.locator('.practice-pad');
  await expect(practice).toHaveAttribute('data-phase', 'ready');
  const before = await savedSession(page);
  expect(before.chain.secondId).toMatch(/^(zbll-|pll-)/);
  await pad.press('Space');
  await expect(practice).toHaveAttribute('data-phase', 'running');
  await pad.press('Space');
  await expect(practice.locator('.split-mark')).toBeVisible();
  await expect(practice.locator('.practice-scramble')).toHaveCount(0);
  const split = (await savedSession(page)).chain.splitMs;
  await page.reload();
  await expect(practice).toHaveAttribute('data-phase', 'paused');
  await pad.press('Space'); await pad.press('Space');
  await expect(practice).toHaveAttribute('data-phase', 'done');
  const after = await savedSession(page);
  expect(after.chain).toEqual({ secondId: before.chain.secondId, splitMs: split });
  const result = practice.locator('.chain-result');
  await expect(result).toContainText('总用时');
  await expect(result.getByRole('link')).toHaveAttribute('href', '#/case/' + after.chain.secondId);
  const times = await page.evaluate(() => JSON.parse(localStorage.getItem('mofang.user.v1')!).cases);
  expect(times[after.question.id].times).toEqual([split]);
  expect(times[after.chain.secondId].times).toEqual([after.elapsedMs - split]);
  await button(page, '再练这题').click();
  await expect(practice).toHaveAttribute('data-phase', 'ready');
  expect((await savedSession(page)).chain).toEqual(before.chain);
  await expect(practice.locator('.practice-scramble code')).toHaveText(before.question.scramble);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
