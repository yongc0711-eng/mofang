import { expect, test } from '@playwright/test';

test('魔表公式接手保留左上销，两次顺拨按演示联动回到十二点', async ({ page }) => {
  await page.goto('/#/set/puzzle/clock/clock-ul');
  const board = page.locator('.clock-stage');
  const raisedPins = () => board.locator('[data-face="front"] [data-raised="true"]')
    .evaluateAll(pins => pins.map(pin => pin.getAttribute('data-corner')));
  const hours = () => board.locator('[data-hour]').evaluateAll(dials => dials.map(dial => Number(dial.getAttribute('data-hour'))));
  const start = [10, 10, 0, 10, 10, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0];
  await expect.poll(raisedPins).toEqual(['0']);
  await expect.poll(hours).toEqual(start);
  await page.getByRole('link', { name: '从起手试转' }).click();
  await expect.poll(raisedPins).toEqual(['0']);
  await expect.poll(hours).toEqual(start);
  const forward = page.getByRole('button', { name: '顺时针 +1', exact: true });
  await forward.click();
  await expect.poll(hours).toEqual([11, 11, 0, 11, 11, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]);
  await forward.click();
  await expect.poll(hours).toEqual(Array(18).fill(0));
  await page.getByRole('button', { name: '复原', exact: true }).click();
  await expect(board.locator('[data-face="front"] [data-raised="true"]')).toHaveCount(0);
  await page.getByRole('button', { name: '回到起手', exact: true }).click();
  await expect.poll(raisedPins).toEqual(['0']);
  await expect.poll(hours).toEqual(start);
});
