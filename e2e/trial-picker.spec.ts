import { expect, test } from '@playwright/test';
import { chooseTrialPuzzle, trialOptions, trialPicker } from './trial-picker';

test('默认折叠器型，点击或键盘展开；关闭时模型和键盘保持原位', async ({ page }) => {
  await page.goto('/#/search');
  const trigger = trialPicker(page);
  const options = trialOptions(page);
  const stage = page.locator('.sandbox-stage');
  const keys = page.locator('.sandbox-keys');
  await expect(page.getByRole('button', { name: '转动 R', exact: true })).toBeEnabled();
  await expect(trigger).toHaveAccessibleName('选择试转器型：三阶');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(options).toBeHidden();
  const stageBefore = await stage.boundingBox();
  const keysBefore = await keys.boundingBox();

  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  const buttons = options.getByRole('button');
  const names = ['二阶', '三阶', '四阶', '五阶', '六阶', '七阶', '金字塔', '斜转', '五魔方', 'Square-1', '魔表'];
  expect((await buttons.allTextContents()).sort()).toEqual(names.sort());
  await expect(options.getByRole('button', { pressed: true })).toHaveAccessibleName('三阶');
  await expect(options.getByRole('button', { pressed: false })).toHaveCount(10);
  for (const option of await buttons.all()) {
    const rect = (await option.boundingBox())!;
    expect(rect.width).toBeGreaterThanOrEqual(32);
    expect(rect.height).toBeGreaterThanOrEqual(32);
    expect(rect.x).toBeGreaterThanOrEqual(0);
    expect(rect.x + rect.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    expect(rect.y).toBeGreaterThanOrEqual(0);
    expect(rect.y + rect.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  }
  expect(await stage.boundingBox()).toEqual(stageBefore);
  expect(await keys.boundingBox()).toEqual(keysBefore);
  await page.keyboard.press('Tab');
  await expect(buttons.first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(options).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.click();
  await page.getByRole('heading', { name: '试转', exact: true }).click();
  await expect(options).toBeHidden();
  await trigger.click();
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(await stage.boundingBox()).toEqual(stageBefore);
  expect(await keys.boundingBox()).toEqual(keysBefore);
});

test('从公式接手后重选保留起手和当前转动，也能切换阶数和异形', async ({ page }) => {
  await page.goto('/#/search?puzzle=clock&case=clock-ul');
  const trigger = trialPicker(page);
  const options = trialOptions(page);
  const hours = () => page.locator('.clock-stage [data-hour]').evaluateAll(dials => dials.map(dial => dial.getAttribute('data-hour')));
  await expect(trigger).toHaveAccessibleName('选择试转器型：魔表');
  await expect(page.locator('.clock-stage [data-hour]')).toHaveCount(18);
  const initial = await hours();
  const fromFormula = page.url();
  await page.getByRole('button', { name: '顺时针 +1', exact: true }).click();
  await expect.poll(hours).not.toEqual(initial);
  const turned = await hours();
  await chooseTrialPuzzle(page, '魔表');
  await expect(options).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page).toHaveURL(fromFormula);
  expect(await hours()).toEqual(turned);
  await page.getByRole('button', { name: '撤销', exact: true }).click();
  await expect.poll(hours).toEqual(initial);

  await chooseTrialPuzzle(page, '二阶');
  await expect(trigger).toHaveAccessibleName('选择试转器型：二阶');
  await expect(options).toBeHidden();
  await expect(page.locator('.sandbox-layout[data-size="2"] canvas')).toBeVisible();
  await chooseTrialPuzzle(page, 'Square-1');
  await expect(trigger).toHaveAccessibleName('选择试转器型：Square-1');
  await expect(options).toBeHidden();
  await expect(page).toHaveURL(/#\/search\?puzzle=square1$/);
  await expect(page.getByRole('button', { name: '转动 (1,0)', exact: true })).toBeEnabled();
});
