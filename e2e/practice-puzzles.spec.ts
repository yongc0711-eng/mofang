import { expect, test, type Page } from '@playwright/test';
import { FORMULA_COLLECTIONS, collectionCaseId } from '../src/data/formulaCollections';
import { applyClockMove, clockIsSolved, clockTimeline, parseClockAlg, solvedClock } from '../src/lib/clockPuzzle';
import type { PracticeSession } from '../src/lib/practiceSession';
import { squareMove, squareSolved, squareSteps } from '../src/lib/squareOne';
import { choosePracticePuzzle, openPracticeRange, practicePicker, practicePuzzles } from './practice-range';

const saved = (page: Page): Promise<PracticeSession | null> => page.evaluate(() =>
  JSON.parse(localStorage.getItem('mofang.practice.v1') ?? 'null'));

test('四阶和异形公式从成绩页打开可原路返回，直接打开则能回公式组', async ({ page }) => {
  for (const path of ['/set/4x4/last-edges', '/set/puzzle/square1/sq1-eo-2']) {
    await page.goto('/#' + path);
    await expect(page.getByRole('link', { name: /^‹ / })).toHaveAttribute('href', '#' + path.slice(0, path.lastIndexOf('/')));
    await page.getByRole('link', { name: '练这题', exact: true }).click();
    const session = page.locator('.practice-session');
    const pad = session.locator('.practice-pad');
    await pad.press('Enter');
    await pad.press('Enter');
    await expect(session).toHaveAttribute('data-phase', 'done');
    const result = (await saved(page))!;
    await session.getByRole('link', { name: '查看详情', exact: true }).click();
    await page.getByRole('button', { name: '‹ 返回', exact: true }).click();
    await expect(session).toHaveAttribute('data-phase', 'done');
    await expect.poll(async () => {
      const restored = await saved(page);
      return [restored?.question.id, restored?.elapsedMs, restored?.count];
    }).toEqual([result.question.id, result.elapsedMs, 1]);
    await session.getByRole('button', { name: '‹ 结束', exact: true }).click();
  }
});

test('练习器型菜单支持键盘、触屏和重复选择，切换后恢复各自的手选题目', async ({ page }) => {
  await page.goto('/#/practice');
  const picker = practicePicker(page);
  const choices = practicePuzzles(page);
  const start = page.getByRole('button', { name: '开始练习', exact: true });
  await expect(picker).toHaveAttribute('aria-expanded', 'false');
  await expect(choices).toBeHidden();
  const before = await start.boundingBox();
  await picker.press('Enter');
  await expect(choices.getByRole('button')).toHaveText([
    '二阶', '三阶', '四阶', '五阶', '六阶', '七阶', '金字塔', '斜转', '五魔方', 'Square-1', '魔表',
  ]);
  expect(await start.boundingBox()).toEqual(before);
  await expect(choices.getByRole('button', { pressed: true })).toHaveText('三阶');
  await page.keyboard.press('Tab');
  await expect(choices.getByRole('button').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(choices).toBeHidden();
  await expect(picker).toBeFocused();

  await choosePracticePuzzle(page, '金字塔');
  await expect(choices).toBeHidden();
  await expect(picker).toBeFocused();
  await page.getByRole('button', { name: '选择情形', exact: true }).click();
  await page.getByRole('group', { name: '选择情形', exact: true }).getByRole('button', { name: '尖角对色', exact: true }).click();
  await choosePracticePuzzle(page, '金字塔');
  await expect(page.locator('.practice-pool')).toHaveText('范围内共 1 个情形');
  await choosePracticePuzzle(page, '三阶');
  await expect(page.locator('.practice-pool')).toHaveText('范围内共 1211 个情形');
  await choosePracticePuzzle(page, '金字塔');
  await expect(page.locator('.practice-scope-summary')).toHaveText('手选 1 个情形');
  await expect(page.getByRole('group', { name: '选择情形', exact: true })
    .getByRole('button', { name: '尖角对色', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

for (const collection of FORMULA_COLLECTIONS) {
  test(`${collection.name}从完整公式组出题，可刷新恢复、停表记录及重练`, async ({ page }) => {
    await page.goto('/#/practice');
    await choosePracticePuzzle(page, collection.id === 'ortega' ? '二阶' : collection.name);
    if (collection.id === 'ortega') {
      await openPracticeRange(page);
      await page.getByRole('group', { name: '选择公式组' }).getByRole('button', { name: 'Ortega', exact: true }).click();
    }
    await expect(page.locator('.practice-pool')).toHaveText(`范围内共 ${collection.formulas.length} 个情形`);
    await page.getByRole('button', { name: '开始练习', exact: true }).click();
    const practice = page.locator('.practice');
    const pad = practice.locator('.practice-pad');
    const scramble = practice.locator('.practice-scramble code');
    await expect(practice).toHaveAttribute('data-phase', 'ready');
    await expect(practice.locator('.practice-case svg').first()).toBeVisible();
    const ids = collection.formulas.map(f => collectionCaseId(collection, f));
    await expect.poll(async () => (await saved(page))?.poolIds).toEqual(ids);
    const first = (await saved(page))!;
    const formula = collection.formulas.find(f => collectionCaseId(collection, f) === first.question.id)!;
    await expect(scramble).toHaveText(first.question.scramble);
    expect(first.question.scramble.trim()).not.toBe('');
    expect(first.question.alg).toBe(formula.alg);

    await pad.press('Enter');
    await expect(practice).toHaveAttribute('data-phase', 'running');
    await page.reload();
    await expect(practice).toHaveAttribute('data-phase', 'paused');
    await expect(scramble).toHaveText(first.question.scramble);
    await pad.press('Enter');
    await expect(practice).toHaveAttribute('data-phase', 'running');
    await pad.press('Enter');
    await expect(practice).toHaveAttribute('data-phase', 'done');
    await expect(practice.locator('.practice-result code').first()).toHaveText(formula.alg);
    await expect(practice.getByRole('link', { name: '查看详情' })).toHaveAttribute('href', `#/set/puzzle/${collection.id}/${formula.id}`);
    await expect.poll(() => page.evaluate(id => JSON.parse(localStorage.getItem('mofang.user.v1')!).cases[id].times.length, first.question.id)).toBe(1);
    await practice.getByRole('button', { name: '再练这题', exact: true }).click();
    await expect(practice).toHaveAttribute('data-phase', 'ready');
    await expect(scramble).toHaveText(first.question.scramble);
    expect((await saved(page))!.question.id).toBe(first.question.id);
  });
}

test('SQ-1 分组和单题入口给出合法切刀的起手，结束返回同一公式', async ({ page }) => {
  await page.goto('/#/set/puzzle/square1');
  await page.getByRole('button', { name: '按分组筛选：全部分类' }).click();
  await page.getByRole('button', { name: '棱块排列 · EP，54 个情形' }).click();
  await page.getByRole('link', { name: '练习本组', exact: true }).click();
  await expect(practicePicker(page)).toHaveAccessibleName('选择练习器型：Square-1');
  await expect(page.locator('.practice-scope-summary')).toContainText('Square-1');
  await expect(page.locator('.practice-scope-summary')).toContainText('棱块排列 · EP');
  await expect(page.locator('.practice-pool')).toHaveText('范围内共 54 个情形');
  await page.goBack();

  const total = FORMULA_COLLECTIONS.find(collection => collection.id === 'square1')!.formulas.length;
  await page.getByRole('button', { name: '按分组筛选：棱块排列 · EP' }).click();
  await page.getByRole('button', { name: `全部分类，${total} 个情形`, exact: true }).click();
  await page.getByRole('link', { name: '练习本组', exact: true }).click();
  await expect(practicePicker(page)).toHaveAccessibleName('选择练习器型：Square-1');
  await expect(page.locator('.practice-pool')).toHaveText(`范围内共 ${total} 个情形`);

  await page.goto('/#/set/puzzle/square1/sq1-eo-2');
  await page.getByRole('link', { name: '练这题', exact: true }).click();
  await expect(page.locator('.practice')).toHaveAttribute('data-phase', 'ready');
  const session = (await saved(page))!;
  expect(session.singleCase).toBe(true);
  expect(session.poolIds).toEqual(['square1:sq1-eo-2']);
  const setup = await page.locator('.practice-scramble code').innerText();
  const target = squareSteps(setup).reduce(squareMove, squareSolved());
  expect(target).not.toEqual(squareSolved());
  expect(squareSteps(session.question.alg).reduce(squareMove, target)).toEqual(squareSolved());
  await page.getByRole('button', { name: '‹ 结束', exact: true }).click();
  await expect(page).toHaveURL(/#\/set\/puzzle\/square1\/sq1-eo-2$/);
});

test('异形收藏可直接开练，也可保存题单在刷新后开练', async ({ page }) => {
  const id = 'pyraminx:pyra-tip';
  await page.goto('/#/set/puzzle/pyraminx/pyra-tip');
  await page.getByRole('button', { name: '☆ 收藏', exact: true }).click();
  await page.getByRole('navigation').getByRole('link', { name: '我的', exact: true }).click();
  await page.getByRole('link', { name: '1 收藏', exact: true }).click();
  await page.getByRole('link', { name: '练习本组：金字塔', exact: true }).click();
  await expect(practicePicker(page)).toHaveAccessibleName('选择练习器型：金字塔');
  await expect(page.locator('.practice-scope-summary')).toContainText('收藏');
  await expect(page.locator('.practice-pool')).toHaveText('范围内共 1 个情形');
  await page.getByRole('button', { name: '选择情形', exact: true }).click();
  await page.getByRole('searchbox', { name: '搜索练习情形' }).fill('pyra-tip');
  await page.getByRole('button', { name: '尖角对色', exact: true }).click();
  await page.getByLabel('练习单名称').fill('尖角一题');
  await page.getByRole('button', { name: '保存练习单', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: '练习 尖角一题', exact: true }).click();
  await expect.poll(async () => (await saved(page))?.poolIds).toEqual([id]);
  await expect(page.locator('.practice-scramble code')).toHaveText("u'");
});

for (const id of ['clock-flip-solve', 'clock-seven-simul']) {
  test(`魔表 ${id} 使用双面真实起手，自认题模式停表后揭晓`, async ({ page }) => {
    await page.goto('/#/practice');
    await page.getByRole('checkbox', { name: /自己认题/ }).check();
    await page.goto('/#/set/puzzle/clock/' + id);
    await page.getByRole('link', { name: '练这题', exact: true }).click();
    const practice = page.locator('.practice');
    await expect(practice).toHaveAttribute('data-phase', 'ready');
    await expect(practice.locator('.practice-case')).toHaveCount(0);
    const setup = await practice.locator('.practice-scramble code').innerText();
    const alg = (await saved(page))!.question.alg;
    const target = parseClockAlg(setup).reduce((s, m) => applyClockMove(s, m), solvedClock());
    expect(target).toEqual(clockTimeline(alg).frames[0]);
    expect(clockIsSolved(parseClockAlg(alg).reduce((s, m) => applyClockMove(s, m), target))).toBe(true);
    await practice.getByRole('button', { name: '核对图解', exact: true }).click();
    await expect(practice.locator('.practice-case svg').first()).toBeVisible();
    await expect(practice.locator('.practice-case strong')).toHaveCount(0);
    const pad = practice.locator('.practice-pad');
    await pad.press('Enter');
    await pad.press('Enter');
    await expect(practice).toHaveAttribute('data-phase', 'done');
    await expect(practice.locator('.practice-result code').first()).toHaveText(alg);
  });
}
