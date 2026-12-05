import { test, expect, type Locator, type Page } from '@playwright/test';

const deck = (page: Page, method: 'cfop' | 'roux' | '2x2' | 'big-cubes' | 'side-events') => page.locator(`.home-method-deck[data-method="${method}"]`);
const front = (method: Locator) => method.locator('.home-deck-card[aria-hidden="false"]:not([hidden])');
const idle = (method: Locator) => expect(method).toHaveAttribute('data-motion', 'idle');
const expand = (method: Locator) => method.getByRole('button', { name: /展开全部分组$/ });
async function noOverflow(page: Page) {
  const widths = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  expect(widths.scroll).toBe(widths.client);
}
async function touchDrag(page: Page, origin: Locator, dx: number, dy: number, cancel = false, steps = 2) {
  const box = (await origin.boundingBox())!;
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const session = await page.context().newCDPSession(page);
  try {
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let step = 1; step <= steps; step++) {
      const fraction = step / steps;
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * fraction, y: y + dy * fraction }] });
    }
    await session.send('Input.dispatchTouchEvent', { type: cancel ? 'touchCancel' : 'touchEnd', touchPoints: [] });
  } finally { await session.detach(); }
}
async function swipe(page: Page, method: Locator, direction = 1, distance = 58, cancel = false) {
  await idle(method);
  await front(method).scrollIntoViewIfNeeded();
  await touchDrag(page, front(method), -direction * distance, 0, cancel);
  await idle(method);
}

async function pauseKeyboardFlip(page: Page, method: Locator, time: number) {
  await expand(method).focus();
  // 在首个动画帧暂停，避免测试进程再次读取页面时 220ms 动画已经结束。
  const sample = await method.evaluateHandle((el, time) => ({
    paused: new Promise<number>(resolve => el.addEventListener('keydown', () => requestAnimationFrame(() => {
      const animations = el.getAnimations({ subtree: true });
      for (const animation of animations) {
        animation.pause();
        animation.currentTime = time;
      }
      resolve(animations.length);
    }), { once: true })),
  }), time);
  await page.keyboard.press('ArrowRight');
  expect(await sample.evaluate(result => result.paused)).toBeGreaterThan(0);
  await sample.dispose();
  await expect(method).toHaveAttribute('data-motion', 'flip');
}

test('五个卡堆：浅深色起手图封面、卡内展开、全部二十四个入口与搜索行配色', async ({ page }) => {
  const width = page.viewportSize()!.width;
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });await page.goto('/');
    await expect(page.getByRole('heading', { name: '公式库', exact: true })).toHaveCount(1);
    await expect(page.locator('.home-decks .home-method-deck')).toHaveCount(5);
    const two = (await front(deck(page, '2x2')).boundingBox())!;
    const cfop = (await front(deck(page, 'cfop')).boundingBox())!;
    const roux = (await front(deck(page, 'roux')).boundingBox())!;
    const highOrder = (await front(deck(page, 'big-cubes')).boundingBox())!;
    const sideEvents = (await front(deck(page, 'side-events')).boundingBox())!;
    expect(two.y).toBe(cfop.y);
    expect(two.x + two.width).toBeLessThan(cfop.x);
    expect(roux.y).toBe(highOrder.y);
    expect(roux.x + roux.width).toBeLessThan(highOrder.x);
    expect(sideEvents.x).toBe(two.x);
    expect(roux.y + roux.height).toBeLessThan(sideEvents.y);
    expect(two.y + two.height).toBeLessThan(roux.y);
    await expect(deck(page, '2x2').locator('.home-deck-eyebrow')).toHaveText('2×2');
    await expect(deck(page, 'cfop').locator('.home-deck-eyebrow')).toHaveText('三阶');
    await expect(deck(page, 'roux').locator('.home-deck-eyebrow')).toHaveText('三阶');
    await expect(deck(page, 'big-cubes').locator('.home-deck-eyebrow')).toHaveText('4–7 阶');
    await expect(front(deck(page, 'big-cubes'))).toContainText('四阶 · 五阶 · 六阶 · 七阶');
    await expect(deck(page, 'side-events').locator('.home-deck-eyebrow')).toHaveText('WCA');
    await expect(page.locator('.home-method-deck')).toHaveCount(5);
    await expect(page.locator('.home-deck-cover .diagram')).toHaveCount(5);
    for (const cover of await page.locator('.home-cover-specimen').all()) {
      await cover.scrollIntoViewIfNeeded();
      await expect(cover.locator('svg').first()).toBeVisible();
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator('.set-card')).toHaveCount(24);
    await expect(page.locator('.set-card .diagram')).toHaveCount(24);
    const nav = (await page.locator('.nav').boundingBox())!;
    for (const method of [deck(page, '2x2'), deck(page, 'cfop'), deck(page, 'roux'), deck(page, 'big-cubes')]) {
      await expect(method).toHaveAttribute('data-index', '0');
      const card = (await front(method).boundingBox())!;
      expect(card.height).toBe(width === 320 ? 186 : 224);expect(card.height).toBeGreaterThan(card.width);
      expect(card.y + card.height).toBeLessThanOrEqual(nav.y);
      const button = (await expand(method).boundingBox())!;
      expect(await front(method).locator('.home-deck-footer').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      expect(button.width).toBeGreaterThanOrEqual(32);expect(button.height).toBeGreaterThanOrEqual(32);
      expect(button.x).toBeGreaterThanOrEqual(card.x);expect(button.x + button.width).toBeLessThanOrEqual(card.x + card.width);
      expect(button.y + button.height).toBeLessThanOrEqual(card.y + card.height);
    }
    const search = (await page.getByRole('searchbox', { name: '搜索公式' }).boundingBox())!;
    const palette = page.locator('#browse-colors'),paletteBox = (await palette.boundingBox())!;
    await expect(palette).toHaveCount(1);expect(paletteBox.width).toBe(44);expect(paletteBox.height).toBe(44);
    expect(paletteBox.y).toBe(search.y);expect(paletteBox.x).toBeGreaterThan(search.x + search.width);
    await noOverflow(page);
    await page.screenshot({ path: `ui-review.local/home-decks/after-${width}-${colorScheme}.png` });
    for (const method of ['cfop', 'roux', '2x2', 'big-cubes', 'side-events'] as const) await expand(deck(page, method)).click();
    await expect(page.locator('.set-card').filter({ visible: true })).toHaveCount(24);
    expect(await page.locator('.set-card').evaluateAll(links => links.map(link => link.getAttribute('href')))).toEqual([
      '#/set/cll', '#/set/eg1', '#/set/eg2', '#/set/puzzle/ortega',
      '#/set/f2l', '#/set/oll', '#/set/pll', '#/set/coll', '#/set/wv', '#/set/zbls', '#/set/zbll',
      '#/set/cmll', '#/set/lse', '#/set/sbls', '#/set/eolr', '#/set/4x4',
      '#/set/puzzle/5x5x5', '#/set/puzzle/6x6x6', '#/set/puzzle/7x7x7',
      '#/set/puzzle/pyraminx', '#/set/puzzle/skewb', '#/set/puzzle/megaminx', '#/set/puzzle/square1', '#/set/puzzle/clock',
    ]);
    for (const link of await page.locator('.set-card').all()) {
      await link.evaluate(el => el.scrollIntoView({ block: 'center' }));
      const box = (await link.boundingBox())!,bottomNav = (await page.locator('.nav').boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(32);expect(box.y + box.height).toBeLessThanOrEqual(bottomNav.y);
      if (await link.getAttribute('href') === '#/set/4x4') await expect(link).toContainText('已掌握 0 / 6');
      await expect(link.locator('.progress')).toBeVisible();
    }
    await noOverflow(page);
    await page.screenshot({ path: `ui-review.local/home-decks/expanded-${width}-${colorScheme}.png`, fullPage: true });
  }
});

test('展开与进入独立：直达原列表、返回保留位置和展开状态、键盘焦点', async ({ page }) => {
  await page.goto('/');const cfop = deck(page, 'cfop'),roux = deck(page, 'roux');
  await expand(cfop).focus();await page.keyboard.press('ArrowRight');
  await expect(cfop).toHaveAttribute('data-index', '1');
  await expect(front(cfop).locator('.set-card')).toBeFocused();
  await expand(cfop).click();await expect(cfop).toHaveAttribute('data-expanded', 'true');
  await expect(cfop.locator('.home-deck-close')).toBeFocused();await expect(page).toHaveURL(/\/$/);
  await cfop.locator('a[href="#/set/pll"]').click();await expect(page).toHaveURL(/#\/set\/pll$/);
  await expect(page.locator('.case-card')).toHaveCount(21);
  await page.goBack();await expect(cfop).toHaveAttribute('data-expanded', 'true');await expect(cfop).toHaveAttribute('data-index', '1');
  await cfop.locator('.home-deck-close').click();await expect(expand(cfop)).toBeFocused();
  await front(cfop).locator('.set-card').click();await expect(page).toHaveURL(/#\/set\/f2l$/);
  await expect(page.locator('.case-card')).toHaveCount(41);await page.locator('.set-back').click();
  await expect(cfop).toHaveAttribute('data-index', '1');await expect(cfop).toHaveAttribute('data-expanded', 'false');
  await expect(roux).toHaveAttribute('data-index', '0');
  await expand(cfop).focus();await page.keyboard.press('ArrowLeft');await expect(cfop).toHaveAttribute('data-index', '0');
  await expect(expand(cfop)).toBeFocused();await page.keyboard.press('ArrowLeft');await expect(cfop).toHaveAttribute('data-index', '7');
  await expect(front(cfop).locator('.set-card')).toBeFocused();await page.keyboard.press('ArrowRight');await expect(cfop).toHaveAttribute('data-index', '0');
  expect(await cfop.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
});

test('首页搜索、真实进度和方法配色继续工作，宽屏无溢出', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mofang.user.v1', JSON.stringify({ version: 1, cases: { 'pll-t': { status: 'mastered' } } })));
  await page.goto('/');await expect(page.locator('.home-head')).toContainText('已掌握 1 条');
  const cfop = deck(page, 'cfop'),roux = deck(page, 'roux');await expand(cfop).click();await expand(roux).click();
  await expect(cfop.locator('[data-set="pll"]')).toContainText('已掌握 1 / 21');
  const pll = cfop.locator('[data-set="pll"] .diagram'),cmll = roux.locator('[data-set="cmll"] .diagram');
  const beforeCfop = await pll.innerHTML(),beforeRoux = await cmll.innerHTML();
  await page.locator('#browse-colors').click();const dialog = page.getByRole('dialog', { name: '浏览配色' });
  await dialog.getByRole('tab', { name: 'Roux', exact: true }).click();
  await dialog.getByRole('button', { name: '底面黄色', exact: true }).click();
  await dialog.getByRole('button', { name: '关闭配色', exact: true }).click();await expect(page.locator('#browse-colors')).toBeFocused();
  expect(await pll.innerHTML()).toBe(beforeCfop);expect(await cmll.innerHTML()).not.toBe(beforeRoux);
  const query = page.getByRole('searchbox', { name: '搜索公式' });await query.fill('pll-t');
  await expect(page.locator('.home-results .case-card[href="#/case/pll-t"]')).toBeVisible();
  await expect(page.locator('.home-results')).toContainText('找到');await expect(page.locator('.home-method-deck')).toHaveCount(5);
  await query.fill('不存在的情形xyz123');await expect(page.locator('.home-results')).toContainText('没有匹配的公式');
  await query.fill('');await expect(page.locator('.home-results')).toHaveCount(0);await noOverflow(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect.poll(() => page.locator('.home-decks').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(5);
  const expandedCfop = (await cfop.boundingBox())!;
  const collapsedTwo = (await deck(page, '2x2').boundingBox())!;
  expect(expandedCfop.width).toBeGreaterThan(collapsedTwo.width * 4);
  await cfop.locator('.home-deck-close').click();
  await roux.locator('.home-deck-close').click();
  const [two, cfopBox, rouxBox, highOrder, sideEvents] = await page.locator('.home-method-deck').evaluateAll(elements => elements.map(el => el.getBoundingClientRect().toJSON()));
  expect(two.y).toBe(cfopBox.y);
  expect(cfopBox.y).toBe(rouxBox.y);
  expect(rouxBox.y).toBe(highOrder.y);
  expect(two.x + two.width).toBeLessThan(cfopBox.x);
  expect(cfopBox.x + cfopBox.width).toBeLessThan(rouxBox.x);
  expect(rouxBox.x + rouxBox.width).toBeLessThan(highOrder.x);
  expect(sideEvents.y).toBe(two.y);
  expect(highOrder.x + highOrder.width).toBeLessThan(sideEvents.x);
  await noOverflow(page);
});

test.describe('正常动效与触屏', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('高阶与异形可横滑开组，返回保留位置，进度使用对应器型的记录', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('mofang.user.v1', JSON.stringify({
      version: 1, cases: { 'last-edges': { status: 'mastered' }, 'pyraminx:pyra-tip': { status: 'mastered' } },
    })));
    await page.goto('/');
    await expect(page.locator('.home-head')).toContainText('共 1760 条公式，已掌握 2 条');
    for (const [method, index, path, progress] of [
      ['big-cubes', 1, '/set/4x4', '已掌握 1 / 6'],
      ['big-cubes', 2, '/set/puzzle/5x5x5', '已掌握 0 / 35'],
      ['side-events', 1, '/set/puzzle/pyraminx', '已掌握 1 / 38'],
    ] as const) {
      const pile = deck(page, method);
      await swipe(page, pile);
      await expect(pile).toHaveAttribute('data-index', String(index));
      const card = front(pile).getByRole('link');
      await expect(card).toHaveAttribute('href', `#${path}`);
      await expect(card).toContainText(progress);
      await card.tap();
      await expect(page).toHaveURL(new RegExp(`#${path}$`));
      await page.goBack();
      await expect(pile).toHaveAttribute('data-index', String(index));
      await expect(pile).toHaveAttribute('data-expanded', 'false');
    }
    const highOrder = deck(page, 'big-cubes');
    await swipe(page, highOrder, -1);
    await expect(highOrder).toHaveAttribute('data-index', '1');
    await expect(front(highOrder).getByRole('link')).toHaveAttribute('href', '#/set/4x4');
    await noOverflow(page);
  });
  test('从封面、分组或展开按钮上下滑动可滚页，斜滑按主方向响应', async ({ page }) => {
    for (const [index, target, dx, dy] of [
      [0, '.home-deck-cover-body', 0, -84],
      [1, '.set-card', 0, 84],
      [1, '.set-card', 60, -84],
      [1, '.set-card', -80, -80],
      [0, '.home-deck-expand', -60, 84],
    ] as const) {
      await page.goto('/');
      const cfop = deck(page, 'cfop'), roux = deck(page, 'roux');
      // 展开下方的桥式列表，使两种屏高都有足够的上下滚动空间。
      await expand(roux).click();
      await idle(roux);
      if (index === 1) await swipe(page, cfop);
      await page.evaluate(() => window.scrollTo(0, 100));
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(100);
      await touchDrag(page, front(cfop).locator(target), dx, dy);
      await expect.poll(() => page.evaluate(() => window.scrollY).then(y => (100 - y) * Math.sign(dy))).toBeGreaterThan(20);
      await expect(cfop).toHaveAttribute('data-index', String(index));
      await expect(cfop).toHaveAttribute('data-expanded', 'false');
      await expect(cfop.locator('[data-preview], [data-held], [data-leaving]')).toHaveCount(0);
      await expect(page).toHaveURL(/\/$/);
    }
    await page.goto('/');
    const cfop = deck(page, 'cfop'), roux = deck(page, 'roux');
    await expand(roux).click();
    await idle(roux);
    await page.evaluate(() => window.scrollTo(0, 100));
    // 第一小段横纵只差 4px，继续沿偏横的方向移动才翻卡。
    await touchDrag(page, front(cfop), -88, -68, false, 5);
    await expect(cfop).toHaveAttribute('data-index', '1');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(100);
    await expect(page).toHaveURL(/\/$/);
  });

  test('横滑展开按钮只翻卡，展开后从公式链接起手也能滚动', async ({ page }) => {
    await page.goto('/');
    const cfop = deck(page, 'cfop');
    await touchDrag(page, expand(cfop), -68, 12);
    await expect(cfop).toHaveAttribute('data-index', '1');
    await expect(cfop).toHaveAttribute('data-expanded', 'false');
    await idle(cfop);
    await expand(cfop).tap();
    await idle(cfop);
    await expect(cfop).toHaveAttribute('data-expanded', 'true');
    const link = cfop.locator('a[href="#/set/oll"]');
    await link.evaluate(el => el.scrollIntoView({ block: 'center' }));
    const before = await page.evaluate(() => window.scrollY);
    await touchDrag(page, link, 0, -80);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before + 20);
    await expect(cfop).toHaveAttribute('data-index', '1');
    await expect(cfop).toHaveAttribute('data-expanded', 'true');
    await expect(page).toHaveURL(/\/$/);
  });

  test('卡堆有焦点时上下方向键滚动页面，左右方向键翻卡', async ({ page }) => {
    await page.goto('/');
    const cfop = deck(page, 'cfop'), roux = deck(page, 'roux');
    await expand(roux).click();
    await idle(roux);
    await expand(cfop).focus();
    await page.evaluate(() => window.scrollTo(0, 0));
    // Arm the listener before the real keypress. A pending scroll from focusing the deck
    // can also end here, so only accept the downward scroll checked below.
    const downScroll = await page.evaluateHandle(() => ({
      ended: new Promise<void>(resolve => {
        function onEnd() {
          if (window.scrollY <= 15) return;
          document.removeEventListener('scrollend', onEnd);
          resolve();
        }
        document.addEventListener('scrollend', onEnd);
      }),
    }));
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(15);
    await downScroll.evaluate(scroll => scroll.ended);
    await downScroll.dispose();
    await expect(cfop).toHaveAttribute('data-index', '0');
    await page.keyboard.press('ArrowUp');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect(cfop).toHaveAttribute('data-index', '0');
    await page.keyboard.press('ArrowRight');
    await expect(front(cfop).locator('.set-card')).toBeFocused();
    await expect(cfop).toHaveAttribute('data-index', '1');
    await page.keyboard.press('ArrowLeft');
    await expect(expand(cfop)).toBeFocused();
    await expect(cfop).toHaveAttribute('data-index', '0');
    const shortcutsKept = await expand(cfop).evaluate(button => {
      for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey']) {
        for (const key of ['ArrowLeft', 'ArrowRight']) {
          const event = new KeyboardEvent('keydown', { key, [modifier]: true, bubbles: true, cancelable: true });
          if (!button.dispatchEvent(event)) return false;
        }
      }
      return true;
    });
    expect(shortcutsKept).toBe(true);
    await expect(cfop).toHaveAttribute('data-index', '0');
  });

  test('鼠标在分组链接上拖动时锁定起手方向，松手不会误进公式', async ({ page }) => {
    await page.goto('/');
    const cfop = deck(page, 'cfop');
    await swipe(page, cfop);
    const box = (await front(cfop).locator('.set-card').boundingBox())!;
    const x = box.x + box.width / 2, y = box.y + 25;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 16);
    await page.mouse.move(x - 70, y + 18);
    await page.mouse.up();
    await expect(cfop).toHaveAttribute('data-index', '1');
    await expect(page).toHaveURL(/\/$/);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 60, y + 8, { steps: 3 });
    await page.mouse.up();
    await expect(cfop).toHaveAttribute('data-index', '2');
    await expect(page).toHaveURL(/\/$/);
  });

  test('展开和收起时卡堆高度一次就位，下方卡堆从原位置平滑移动', async ({ page }) => {
    await page.goto('/');
    const cfop = deck(page, 'cfop');
    for (const opening of [true, false]) {
      const toggle = opening ? expand(cfop) : cfop.locator('.home-deck-close');
      const frames = await toggle.evaluate(async button => {
        const below = document.querySelector<HTMLElement>('[data-method="roux"]')!;
        const pile = button.closest('.home-method-deck')!.querySelector<HTMLElement>('.home-deck-pile')!;
        const top = () => below.getBoundingClientRect().top + window.scrollY;
        const before = top();
        (button as HTMLButtonElement).click();
        await new Promise(requestAnimationFrame);
        const animations = document.querySelector('.home-library')!.getAnimations({ subtree: true });
        const heights: number[] = [], positions: number[] = [];
        for (const progress of [0, .5, 1]) {
          for (const animation of animations) {
            animation.pause();
            animation.currentTime = Number(animation.effect!.getTiming().duration) * progress;
          }
          heights.push(pile.offsetHeight);
          positions.push(top());
        }
        animations.forEach(animation => animation.finish());
        return { before, heights, positions };
      });
      expect(new Set(frames.heights).size).toBe(1);
      const [start, middle, end] = frames.positions;
      expect(start).toBeCloseTo(frames.before, 0);
      expect(middle).toBeGreaterThan(Math.min(start, end));
      expect(middle).toBeLessThan(Math.max(start, end));
      expect(opening ? end - start : start - end).toBeGreaterThan(100);
      await idle(cfop);
    }
  });
  test('左滑和右滑松手后沿原方向滑出，手指下露出正确的邻卡', async ({ page }) => {
    await page.goto('/');
    const method = deck(page, 'cfop');
    const session = await page.context().newCDPSession(page);
    try {
      for (const [dx, next] of [[-64, 1], [64, 0]] as const) {
        const box = (await method.locator('.home-deck-pile').boundingBox())!;
        const x = box.x + 70, y = box.y + 60;
        await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx, y }] });
        const neighbor = method.locator('.home-deck-card').nth(next);
        await expect(neighbor).toHaveAttribute('data-preview', '');
        await expect(neighbor.locator('.home-deck-position')).toHaveAttribute('aria-label', `第 ${next + 1} 张，共 8 张，循环翻阅`);
        const samples = await front(method).evaluateHandle(card => ({
          result: new Promise<number[]>(resolve => {
            document.addEventListener('pointerup', () => requestAnimationFrame(() => {
              const animation = card.getAnimations()[0];
              if (!animation) return resolve([]);
              animation.pause();
              const duration = Number(animation.effect!.getTiming().duration);
              const positions = [0, .2, .4].map(fraction => {
                animation.currentTime = fraction * duration;
                return new DOMMatrixReadOnly(getComputedStyle(card).transform).m41;
              });
              animation.play();
              resolve(positions);
            }), { once: true });
          }),
        }));
        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        const positions = await samples.evaluate(sample => sample.result);
        await samples.dispose();
        expect(positions).toHaveLength(3);
        expect(positions[0]).toBeCloseTo(dx, 0);
        expect((positions[1] - positions[0]) * Math.sign(dx)).toBeGreaterThan(1);
        expect((positions[2] - positions[1]) * Math.sign(dx)).toBeGreaterThan(1);
        await idle(method);
        await expect(method).toHaveAttribute('data-index', String(next));
        await expect(method.locator('[data-preview], [data-leaving], [data-held]')).toHaveCount(0);
      }
    } finally { await session.detach(); }
  });
  test('翻卡中途开启减少动效，封面保留原色并把焦点交给新卡', async ({ page }) => {
    await page.goto('/');
    const method = deck(page, 'cfop');
    const cover = method.locator('.home-deck-cover');
    const color = await cover.evaluate(el => getComputedStyle(el).backgroundColor);
    await pauseKeyboardFlip(page, method, 64);
    await expect(cover).toHaveCSS('background-color', color);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await idle(method);
    await expect(front(method).locator('.set-card')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#\/set\/f2l$/);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goBack();
    await expect(method).toHaveAttribute('data-index', '1');
    await expect(page.locator('.route')).toHaveCSS('animation-name', 'none');
  });
  test('滑动归位后第一次轻点即可进入，返回不产生重复历史', async ({ page }) => {
    const session = await page.context().newCDPSession(page);
    try {
      for (const reducedMotion of ['no-preference', 'reduce'] as const) {
        await page.emulateMedia({ reducedMotion });
        for (const entry of [{ method: 'cfop', set: 'f2l', cases: 41 }, { method: 'roux', set: 'cmll', cases: 42 }] as const) {
          await page.goto('/');await expect(page.locator('.route')).toHaveCSS('transform', 'none');
          const method = deck(page, entry.method);
          const box = (await method.locator('.home-deck-pile').boundingBox())!;
          const x = box.x + box.width * .36, y = box.y + 52;
          await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
          // 单个 move 可复现安卓触屏在归位后吞掉下一次轻点的问题。
          await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 58, y }] });
          await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
          await expect(method).toHaveAttribute('data-index', '1');await idle(method);
          await page.waitForTimeout(300);await expect(page).toHaveURL(/\/$/);
          await page.touchscreen.tap(x, y);
          await expect(page).toHaveURL(new RegExp(`#/set/${entry.set}$`));
          await expect(page.locator('.case-card')).toHaveCount(entry.cases);
          await page.goBack();await expect(page).toHaveURL(/\/$/);
          await expect(method).toHaveAttribute('data-index', '1');await noOverflow(page);
        }
      }
    } finally { await session.detach(); }
  });
  test('连续快滑：接管未结束的动画、1:1 跟手、逐次计数且不积压', async ({ page }) => {
    const errors: string[] = [];page.on('pageerror', error => errors.push(error.message));
    await page.goto('/');await expect(page.locator('.route')).toHaveCSS('transform', 'none');
    const cfop = deck(page, 'cfop'),roux = deck(page, 'roux');
    // 把动画停在中途，确保这次触摸确实发生在上一张尚未归位时。
    await pauseKeyboardFlip(page, cfop, 60);
    await expect(cfop).toHaveAttribute('data-index', '1');
    const before = (await front(cfop).boundingBox())!;
    const session = await page.context().newCDPSession(page);
    async function rawSwipe(method: Locator, direction: number) {
      const box = (await method.locator('.home-deck-pile').boundingBox())!;
      const x = box.x + box.width * .36,y = box.y + 52;
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - direction * 28, y }] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - direction * 58, y }] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    try {
      const pile = (await cfop.locator('.home-deck-pile').boundingBox())!;
      const x = pile.x + pile.width * .36,y = pile.y + 52;
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      const held = (await front(cfop).boundingBox())!;
      expect(Math.abs(held.x - before.x)).toBeLessThan(.5);
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 24, y }] });
      await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
      const dragged = (await front(cfop).boundingBox())!;
      expect(Math.abs(dragged.x - (held.x - 24))).toBeLessThan(1);
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 58, y }] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await expect(cfop).toHaveAttribute('data-index', '2');
      // 故意不等 idle：连续 10 次左滑、再 3 次右滑，每个手势都必须计入。
      for (let i = 0; i < 10; i += 1) {
        await rawSwipe(cfop, 1);await expect(cfop).toHaveAttribute('data-index', String((3 + i) % 8));
      }
      await expect(cfop).toHaveAttribute('data-index', '4');
      for (let i = 0; i < 3; i += 1) {
        await rawSwipe(cfop, -1);await expect(cfop).toHaveAttribute('data-index', String((3 - i) % 8));
      }
      await expect(cfop).toHaveAttribute('data-index', '1');
      for (let i = 0; i < 6; i += 1) {
        await rawSwipe(roux, 1);await expect(roux).toHaveAttribute('data-index', String((1 + i) % 5));
      }
      await expect(roux).toHaveAttribute('data-index', '1');await expect(cfop).toHaveAttribute('data-index', '1');
      await idle(cfop);await idle(roux);
      await page.waitForTimeout(260);
      await expect(cfop).toHaveAttribute('data-index', '1');await expect(roux).toHaveAttribute('data-index', '1');
      await expect(page).toHaveURL(/\/$/);await noOverflow(page);
      // 快滑后一个新的轻点立即进入当前分组。
      await rawSwipe(cfop, 1);await expect(cfop).toHaveAttribute('data-index', '2');
      const tap = (await cfop.locator('.home-deck-pile').boundingBox())!;
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: tap.x + tap.width * .36, y: tap.y + 52 }] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await expect(page).toHaveURL(/#\/set\/oll$/);
      expect(errors).toEqual([]);
    } finally { await session.detach(); }
  });

  test('两堆首尾双向循环，动效不透明且不超过 220ms，无自动导航', async ({ page }) => {
    await page.goto('/');const cfop = deck(page, 'cfop'),roux = deck(page, 'roux');
    for (const index of [1, 2, 3, 4, 5, 6, 7, 0]) { await swipe(page, cfop);await expect(cfop).toHaveAttribute('data-index', String(index)); }
    await swipe(page, cfop, -1);await expect(cfop).toHaveAttribute('data-index', '7');
    await swipe(page, cfop);await expect(cfop).toHaveAttribute('data-index', '0');
    for (const index of [1, 2, 3, 4, 0]) { await swipe(page, roux);await expect(roux).toHaveAttribute('data-index', String(index)); }
    await swipe(page, roux, -1);await expect(roux).toHaveAttribute('data-index', '4');await expect(cfop).toHaveAttribute('data-index', '0');
    await pauseKeyboardFlip(page, cfop, 0);
    const timings = await cfop.evaluate(el => el.getAnimations({ subtree: true }).map(animation => ({ duration: animation.effect!.getTiming().duration, frames: (animation.effect as KeyframeEffect).getKeyframes() })));
    expect(timings.length).toBe(8);
    for (const timing of timings) { expect(timing.duration).toBe(220);expect(timing.frames.every(frame => !('opacity' in frame))).toBe(true); }
    await cfop.evaluate(el => el.getAnimations({ subtree: true }).forEach(animation => animation.play()));
    await idle(cfop);await expect(front(cfop).locator('.set-card')).toBeFocused();await expect(page).toHaveURL(/\/$/);await noOverflow(page);
  });

  test('轻微拖动/取消不翻卡，滑动松手不误进，独立轻点仍可进入', async ({ page }) => {
    await page.goto('/');const cfop = deck(page, 'cfop');await swipe(page, cfop);await expect(cfop).toHaveAttribute('data-index', '1');
    await swipe(page, cfop, 1, 13);await expect(cfop).toHaveAttribute('data-index', '1');await expect(page).toHaveURL(/\/$/);
    await swipe(page, cfop, 1, 58, true);await expect(cfop).toHaveAttribute('data-index', '1');await expect(page).toHaveURL(/\/$/);
    await expand(cfop).click();await idle(cfop);await expect(page).toHaveURL(/\/$/);await expect(cfop).toHaveAttribute('data-expanded', 'true');
    await cfop.locator('.home-deck-close').click();await idle(cfop);await expect(expand(cfop)).toBeFocused();
    await front(cfop).locator('.set-card').click();await expect(page).toHaveURL(/#\/set\/f2l$/);
    await page.goBack();await expect(cfop).toHaveAttribute('data-index', '1');await expect(cfop).toHaveAttribute('data-expanded', 'false');
    await page.emulateMedia({ reducedMotion: 'reduce' });await expand(cfop).focus();await page.keyboard.press('ArrowLeft');
    await expect(cfop).toHaveAttribute('data-index', '0');await expect(cfop).toHaveAttribute('data-motion', 'idle');
    expect(await cfop.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    await expand(cfop).click();await expect(cfop).toHaveAttribute('data-expanded', 'true');await expect(cfop).toHaveAttribute('data-motion', 'idle');
    expect(await cfop.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  });
});
