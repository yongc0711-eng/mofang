import { expect, test, type Locator, type Page } from '@playwright/test';

const SCHEMES = ['light', 'dark'] as const;
type Scheme = (typeof SCHEMES)[number];

const screenshot = async (page: Page, name: string) => page.screenshot({ path: `ui-review.local/2x2-polish/after-${page.viewportSize()!.width}-${name}.png` });
async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
}
async function openDetail(page: Page, id: string) {
  await page.goto(`/#/case/${id}`);
  await expect(page.getByRole('button', { name: '播放', exact: true })).toBeEnabled();
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.route')!).transform === 'none');
  // 浏览器回到已访问的 hash 时可恢复滚动；首屏预算必须从顶部测量。
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.locator('.case-page > .back')).toBeInViewport();
  expect((await page.locator('.case-head').boundingBox())!.y).toBeGreaterThanOrEqual(0);
}
async function fitsWithin(inner: Locator, outer: Locator) {
  const i = (await inner.boundingBox())!, o = (await outer.boundingBox())!;
  expect(i.x).toBeGreaterThanOrEqual(o.x);
  expect(i.y).toBeGreaterThanOrEqual(o.y);
  expect(i.x + i.width).toBeLessThanOrEqual(o.x + o.width);
  expect(i.y + i.height).toBeLessThanOrEqual(o.y + o.height);
}

test('二阶首页：展开和翻卡的简短说明、掌握数与进度都在卡片内', async ({ page }) => {
  for (const colorScheme of SCHEMES) {
    await page.emulateMedia({ colorScheme });
    await page.goto('/');
    const deck = page.locator('.home-method-deck[data-method="2x2"]');
    await deck.getByRole('button', { name: '二阶，展开全部分组', exact: true }).click();
    for (const card of await deck.locator('.set-card').all()) {
      await fitsWithin(card.locator('.set-body'), card);
      await expect(card.locator('.set-title > .small')).toHaveAttribute('title', /二阶/);
      const ortega = await card.getAttribute('href') === '#/set/puzzle/ortega';
      await expect(card).toContainText(ortega ? '已掌握 0 / 12' : '已掌握 0 / 42');
    }
    await deck.scrollIntoViewIfNeeded();
    await screenshot(page, `home-${colorScheme}`);
    await deck.getByRole('button', { name: '二阶，收起卡片', exact: true }).click();
    await deck.getByRole('button', { name: '二阶，展开全部分组', exact: true }).first().focus();
    await page.keyboard.press('ArrowRight');
    const current = deck.locator('.home-deck-card[aria-hidden="false"] .set-card');
    await expect(current).toHaveCount(1);
    await fitsWithin(current.locator('.set-body'), current);
    const footer = deck.locator('.home-deck-card[aria-hidden="false"] .home-deck-position');
    const body = (await current.locator('.set-body').boundingBox())!, f = (await footer.boundingBox())!;
    expect(body.y + body.height).toBeLessThanOrEqual(f.y);
    await noOverflow(page);
  }
});

for (const set of ['eg1', 'eg2'] as const) {
  for (const scheme of SCHEMES) {
    test(`二阶列表 ${set}（${scheme}）：双图各64px，标明顶底，公式完整收在卡片里`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(`/#/set/${set}`);
      const cards = page.locator('.case-card');
      await expect(cards).toHaveCount(42);
      for (const card of await cards.all()) {
        await expect(card.locator('.diagram svg')).toHaveCount(2);
        await expect(card.locator('figcaption')).toHaveText(['顶视', '底视']);
      }

      // Read the geometry in one layout snapshot after the cards and captions are ready.
      const layouts = await cards.evaluateAll(elements => {
        const box = (el: Element) => {
          const { left, right, top, bottom, width, height } = el.getBoundingClientRect();
          if (!width || !height || getComputedStyle(el).visibility !== 'visible') {
            throw new Error('Missing visible layout box: ' + el.tagName);
          }
          return { left, right, top, bottom, width, height };
        };
        return elements.map(card => ({
          card: box(card),
          diagrams: Array.from(card.querySelectorAll('.diagram svg'), box),
          formulas: Array.from(card.querySelectorAll('.alg'), box),
        }));
      });
      expect(layouts).toHaveLength(42);
      for (const { card, diagrams, formulas } of layouts) {
        expect(diagrams).toHaveLength(2);
        for (const diagram of diagrams) {
          expect(diagram.width).toBe(64);
          expect(diagram.height).toBe(64);
        }
        expect(diagrams[0].right).toBeLessThanOrEqual(diagrams[1].left);
        expect(formulas).toHaveLength(1);
        expect(formulas[0].left).toBeGreaterThanOrEqual(card.left);
        expect(formulas[0].top).toBeGreaterThanOrEqual(card.top);
        expect(formulas[0].right).toBeLessThanOrEqual(card.right);
        expect(formulas[0].bottom).toBeLessThanOrEqual(card.bottom);
      }
      await noOverflow(page);
      await screenshot(page, `${set}-list-${scheme}`);
    });
  }
}

for (const scheme of SCHEMES) {
  test(`二阶 EG 长名称（${scheme}）：邻换和对角换首屏提示条不被底栏盖住`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    for (const id of ['eg1-adj-1', 'eg1-diag-1', 'eg2-adj-1', 'eg2-diag-1']) {
      await openDetail(page, id);
      const peek = (await page.locator('.peek-cue').boundingBox())!, nav = (await page.locator('.nav').boundingBox())!;
      expect(peek.y + peek.height).toBeLessThanOrEqual(nav.y - 4);
      await fitsWithin(page.locator('.case-title-row .page-title'), page.locator('.case-head'));
      await noOverflow(page);
      await screenshot(page, `${id}-${scheme}`);
    }
  });
}

const DETAIL_GROUPS = [
  ['cll-as-1', 'cll-adj-1', 'cll-diag-1'],
  ['eg1-h-1', 'eg2-h-1'],
] as const;

for (const scheme of SCHEMES) {
  DETAIL_GROUPS.forEach((ids, index) => {
    test(`二阶详情（${scheme} 第 ${index + 1} 组）：长标题不挤掉提示条，速度避开画布`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      for (const id of ids) {
        await openDetail(page, id);
        const nav = (await page.locator('.nav').boundingBox())!;
        const peek = (await page.locator('.peek-cue').boundingBox())!;
        expect(peek.y + peek.height).toBeLessThanOrEqual(nav.y - 4);
        const canvas = (await page.locator('.player-stage canvas').boundingBox())!;
        const speed = (await page.locator('.speed').boundingBox())!;
        expect(speed.y).toBeGreaterThanOrEqual(canvas.y + canvas.height);
        expect(canvas.height).toBeGreaterThanOrEqual(120);
        await expect(page.locator('.case-head figcaption')).toHaveText(id.startsWith('cll') ? ['顶视'] : ['顶视', '底视']);
        await fitsWithin(page.locator('.case-title-row .page-title'), page.locator('.case-head'));
        await noOverflow(page);
        await screenshot(page, `${id}-${scheme}`);
      }
    });
  });

  test(`二阶详情（${scheme}）键盘：仅提供合法面转`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await openDetail(page, 'cll-as-1');
    await page.getByRole('button', { name: '公式键盘', exact: true }).click();
    const keyboard = page.getByRole('group', { name: '公式键盘', exact: true });
    await expect(keyboard.locator('.alg-keyboard-moves button')).toHaveText(['R', 'L', 'U', 'D', 'F', 'B']);
    for (const button of await keyboard.getByRole('button').all()) {
      const b = (await button.boundingBox())!;
      expect(b.width).toBeGreaterThanOrEqual(32); expect(b.height).toBeGreaterThanOrEqual(32);
    }
    await keyboard.getByRole('button', { name: 'R', exact: true }).click();
    await keyboard.getByRole('button', { name: '2', exact: true }).click();
    await expect(page.getByRole('textbox', { name: '公式', exact: true })).toHaveValue('R2');
    await keyboard.getByRole('button', { name: '退格', exact: true }).click();
    await expect(page.getByRole('textbox', { name: '公式', exact: true })).toHaveValue('R');
    await keyboard.getByRole('button', { name: '清空', exact: true }).click();
    await expect(page.getByRole('textbox', { name: '公式', exact: true })).toBeEmpty();
    await page.getByRole('textbox', { name: '公式', exact: true }).fill('M');
    await page.getByRole('button', { name: '保存', exact: true }).click();
    await expect(page.locator('.form-msg')).toHaveText('二阶不支持此转法：M');
  });
}
