import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'no-preference' });

test('详情进出场、系统返回和页内筛选各自更新，减少动效直接切换', async ({ page }) => {
  await page.goto('/#/set/pll');
  await page.evaluate(() => {
    document.addEventListener('animationstart', event => {
      if (event.animationName.startsWith('route-')) {
        document.body.dataset.routeMotion = [document.body.dataset.routeMotion, event.animationName].join(' ');
      }
    });
  });
  const card = page.locator('a[href="#/case/pll-t"]');
  await card.click();
  await expect(page.locator('body')).toHaveAttribute('data-route-motion', /route-out/);
  await page.evaluate(() => { delete document.body.dataset.routeMotion; });
  await page.goBack();
  await expect(page.locator('body')).toHaveAttribute('data-route-motion', /route-in/);
  const filter = page.getByRole('button', { name: '收藏', exact: true });
  await filter.focus();
  await filter.press('Enter');
  await expect(page.locator('.set-empty')).toBeVisible();
  await expect(filter).toBeFocused();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => { delete document.body.dataset.routeMotion; });
  await page.getByRole('navigation').getByRole('link', { name: '我的' }).click();
  await expect(page.locator('.profile-page')).toBeVisible();
  await expect(page.locator('body')).not.toHaveAttribute('data-route-motion', /route-/);
});

test('配色弹窗开关和切换面板后，Escape 恢复焦点与滚动', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: '浏览配色' });
  await trigger.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveCSS('animation-name', 'category-in');
  await dialog.getByRole('tab', { name: 'Roux' }).click();
  await expect(dialog.getByRole('tabpanel')).toContainText('桥色对');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
});

test('缺少视图过渡 API 时，连续切换主导航仍能进入最后选择的页', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(document, 'startViewTransition', { value: undefined }); });
  await page.goto('/');
  const nav = page.getByRole('navigation');
  await nav.getByRole('link', { name: '试转' }).click();
  await expect(page.locator('.route')).toHaveCSS('animation-name', 'route-in');
  await nav.getByRole('link', { name: '练习' }).click();
  await nav.getByRole('link', { name: '我的' }).click();
  await expect(page.locator('.profile-page')).toBeVisible();
  await expect(nav.getByRole('link', { name: '我的' })).toHaveAttribute('aria-current', 'page');
});
