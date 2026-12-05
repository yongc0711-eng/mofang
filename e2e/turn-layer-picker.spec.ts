import { expect, test, type Page } from '@playwright/test';
import type { TwistyPlayer } from 'cubing/twisty';

const cubes = [
  { name: '五阶', id: '5x5x5', single: ['R', '2R', '3R'], wide: ['Rw', '3Rw', '4Rw'] },
  { name: '六阶', id: '6x6x6', single: ['R', '2R', '3R'], wide: ['Rw', '3Rw', '4Rw', '5Rw'] },
  { name: '七阶', id: '7x7x7', single: ['R', '2R', '3R', '4R'], wide: ['Rw', '3Rw', '4Rw', '5Rw', '6Rw'] },
];

function modelPattern(page: Page, move = '') {
  return page.locator('twisty-player').evaluate(async (element, token) => {
    const pattern = await (element as TwistyPlayer).experimentalModel.currentPattern.get();
    return JSON.stringify((token ? pattern.applyMove(token) : pattern).patternData);
  }, move);
}

for (const cube of cubes) {
  test(`${cube.name}每种选层都能带后缀转动模型，切层保留历史`, async ({ page }) => {
    await page.goto('/#/search?puzzle=' + cube.id);
    const tray = page.getByRole('group', { name: '转动层', exact: true });
    const trigger = page.getByRole('button', { name: /^选择转动层/ });
    const keys = page.locator('.sandbox-keys').getByRole('button');
    await expect(keys.first()).toBeEnabled();
    await expect(trigger).toHaveAccessibleName('选择转动层：外层');
    await expect(tray).toBeHidden();
    const initial = await modelPattern(page);
    const suffix = page.getByRole('button', { name: "后缀 '", exact: true });
    await suffix.click();
    const choices = [
      ...cube.single.map((move, i) => ({ label: i === 0 ? '外层' : `第 ${i + 1} 层`, move })),
      ...cube.wide.map((move, i) => ({ label: `${i + 2} 层宽转`, move })),
      { label: '整体转体', move: 'x' },
    ];
    const history: string[] = [];
    let selected = '外层';
    let current = initial;
    let beforeLastTurn = initial;
    for (const { label, move } of choices) {
      await trigger.click();
      const options = tray.getByRole('button');
      await expect(options).toHaveCount(choices.length);
      await expect(tray.getByRole('button', { pressed: true })).toHaveAccessibleName(selected);
      await tray.getByRole('button', { name: label, exact: true }).click();
      await expect(tray).toBeHidden();
      await expect(trigger).toHaveAccessibleName('选择转动层：' + label);
      await expect(trigger).toBeFocused();
      await expect(suffix).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.sandbox-history span')).toHaveText(`已转 ${history.length} 步`);
      expect(await modelPattern(page)).toBe(current);
      await expect(keys).toHaveText(move === 'x' ? ['x', 'y', 'z']
        : ['R', 'U', 'F', 'L', 'D', 'B'].map(face => move.replace('R', face)));

      beforeLastTurn = current;
      const token = move + "'";
      current = await modelPattern(page, token);
      expect(current).not.toBe(beforeLastTurn);
      await keys.first().click();
      history.push(token);
      await expect(page.getByLabel('最近转动')).toHaveText(history.slice(-4).join(' '));
      await expect.poll(() => modelPattern(page)).toBe(current);
      selected = label;
    }
    await trigger.click();
    await tray.getByRole('button', { name: selected, exact: true }).click();
    expect(await modelPattern(page)).toBe(current);
    await page.getByRole('button', { name: '撤销', exact: true }).click();
    await expect.poll(() => modelPattern(page)).toBe(beforeLastTurn);
    await page.getByRole('button', { name: '复原', exact: true }).click();
    await expect.poll(() => modelPattern(page)).toBe(initial);
    await expect(page.locator('.sandbox-history span')).toHaveText('已转 0 步');
  });
}

test('七阶选层贴在键盘旁，模型和按键仍可直接操作', async ({ page }) => {
  await page.goto('/#/search?puzzle=7x7x7');
  const trigger = page.getByRole('button', { name: /^选择转动层/ });
  const tray = page.getByRole('group', { name: '转动层', exact: true });
  const stage = page.locator('.sandbox-stage');
  const keys = page.locator('.sandbox-keys');
  const turn = keys.getByRole('button', { name: '转动 R', exact: true });
  await expect(turn).toBeEnabled();
  const stageBefore = (await stage.boundingBox())!;
  const keysBefore = (await keys.boundingBox())!;
  await trigger.tap();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(tray).toBeVisible();
  const box = (await tray.boundingBox())!;
  expect(box.height).toBeLessThanOrEqual(96);
  expect(box.y).toBeGreaterThanOrEqual(stageBefore.y + stageBefore.height);
  expect(box.y + box.height).toBeLessThanOrEqual(keysBefore.y);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(await stage.boundingBox()).toEqual(stageBefore);
  expect(await keys.boundingBox()).toEqual(keysBefore);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  for (const button of [trigger, ...await tray.getByRole('button').all()]) {
    const target = (await button.boundingBox())!;
    expect(target.width).toBeGreaterThanOrEqual(32);
    expect(target.height).toBeGreaterThanOrEqual(32);
    expect(await button.evaluate(el => {
      const rect = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
    })).toBe(true);
  }
  await stage.tap();
  await expect(tray).toBeHidden();
  await trigger.tap();
  await turn.tap();
  await expect(tray).toBeHidden();
  await expect(page.getByLabel('最近转动')).toHaveText('R');

  await trigger.focus();
  await page.keyboard.press('ArrowUp');
  await expect(tray.getByRole('button', { name: '外层' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAccessibleName('选择转动层：第 2 层');
  await page.keyboard.press('ArrowDown');
  await expect(tray.getByRole('button', { name: '第 2 层' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(tray).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(tray.getByRole('button', { name: '外层' })).toBeFocused();
  await tray.getByRole('button', { name: '整体转体' }).focus();
  await page.keyboard.press('Tab');
  await expect(tray).toBeHidden();
  await expect(keys.getByRole('button', { name: '转动 2R', exact: true })).toBeFocused();
});

test('短屏放大字号后也能看清模型并点到最宽的六层', async ({ page }) => {
  const width = page.viewportSize()!.width;
  await page.setViewportSize({ width, height: width === 320 ? 568 : 715 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/#/search?puzzle=7x7x7');
  await page.addStyleTag({ content: ':root { font-size: 150%; }' });
  await page.getByRole('button', { name: '后缀 2', exact: true }).tap();
  await page.getByRole('button', { name: '选择转动层：外层' }).tap();
  const tray = page.getByRole('group', { name: '转动层', exact: true });
  const menu = (await tray.boundingBox())!;
  const stage = (await page.locator('.sandbox-stage').boundingBox())!;
  const toolbar = (await page.locator('.sandbox-toolbar').boundingBox())!;
  expect(menu.x).toBeGreaterThanOrEqual(toolbar.x);
  expect(menu.x + menu.width).toBeLessThanOrEqual(toolbar.x + toolbar.width);
  expect(menu.y).toBeGreaterThanOrEqual(stage.y + stage.height);
  await tray.getByRole('button', { name: '6 层宽转', exact: true }).tap();
  await page.getByRole('button', { name: '转动 6Rw', exact: true }).tap();
  await expect(page.getByLabel('最近转动')).toHaveText('6Rw2');

  // Wider glyph spacing also reproduces the Linux font fallback on machines with narrower fonts.
  await page.addStyleTag({ content: '.turn-layer-picker-options :is(span, button) { letter-spacing: .12em; }' });
  await page.getByRole('button', { name: '选择转动层：6 层宽转' }).tap();
  const wide = tray.getByRole('group', { name: '宽转' }).getByRole('button');
  const tops = await wide.evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect().top));
  expect(tops).toHaveLength(5);
  expect(new Set(tops).size).toBe(1);
  const spacedMenu = (await tray.boundingBox())!;
  const currentStage = (await page.locator('.sandbox-stage').boundingBox())!;
  expect(spacedMenu.y).toBeGreaterThanOrEqual(currentStage.y + currentStage.height);
  await tray.getByRole('button', { name: '整体转体', exact: true }).tap();
  await expect(page.getByRole('button', { name: '转动 x', exact: true })).toBeEnabled();
});
