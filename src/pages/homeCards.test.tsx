import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { METHODS, SETS } from '../data';
import { FORMULA_COLLECTIONS } from '../data/formulaCollections';
import { HomePage } from './HomePage';
vi.mock('../store/userStore', async original => ({ ...await original<typeof import('../store/userStore')>(), useUserData: () => ({ version: 1, cases: {} }) }));
vi.mock('../store/devicePrefs', async original => { const actual = await original<typeof import('../store/devicePrefs')>(); return { ...actual, useDevicePrefs: () => actual.getDevicePrefs() }; });
const render = (entry = '/') => renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [entry] }, createElement(HomePage)));

it('首页固定为五叠卡，旧的 ?cards / ?tone 实验开关不再生效', () => {
  const html = render();
  expect(html).not.toContain('data-cards');
  expect(html).not.toContain('data-card-tone');
  expect(render('/?cards=a&tone=mist')).toBe(html);
  expect(render('/?cards=b')).toBe(html);
  expect(render('/?cards=c')).toBe(html);
});

it('原十五组和新增九组都有入口、图解、说明、掌握数与进度', () => {
  const html = render();
  for (const id of ['f2l', 'oll', 'pll', 'coll', 'wv', 'zbls', 'zbll', 'cmll', 'lse', 'sbls', 'eolr', 'cll', 'eg1', 'eg2']) expect(html).toContain(`href="/set/${id}"`);
  const cards = html.match(/<a[^>]*class="set-card"[^>]*>[\s\S]*?<\/a>/g) ?? [];
  expect(cards).toHaveLength(24);
  const original = cards.filter(card => !card.includes('/set/puzzle/'));
  expect(original).toHaveLength(15);
  expect(original.join('').match(/class="diagram"/g)).toHaveLength(14);
  expect(original.join('').match(/class="diagram eolr-diagram"/g)).toHaveLength(1);
  for (const puzzle of FORMULA_COLLECTIONS) {
    const card = cards.filter(item => item.includes(`href="/set/puzzle/${puzzle.id}"`));
    expect(card).toHaveLength(1);
    expect(card[0]).toMatch(/class="[^"]*\bdiagram\b[^"]*"/);
    expect(card[0]).toContain(`已掌握 0 / ${puzzle.formulas.length}<`);
  }
  expect(html.match(/class="progress" aria-hidden="true"/g)).toHaveLength(24);
  expect(html.match(/已掌握 0 \/ /g)).toHaveLength(24);
  expect(html).toContain('已掌握 0 / 6<');
  expect(html.match(/class="home-deck-expand"/g)).toHaveLength(29);
  for (const set of SETS) {
    expect(html).toContain(set.name);
    expect(html).toContain(set.description);
  }
});

it('方法封面显示方法名和分组信息，不再显示两行箭头说明', () => {
  const html = render();
  for (const method of METHODS) expect(html).not.toContain(method.hint);
});

it('五个卡堆按二阶、CFOP、桥式、高阶、异形排入同一网格，封面带器型信息', () => {
  const html = render();
  expect(html.match(/id="home-library-title">公式库<\/h2>/g)).toHaveLength(1);
  expect(html).not.toContain('id="home-three-by-three-title"');
  expect(html.match(/class="home-decks"/g)).toHaveLength(1);
  expect(html.match(/class="home-method-deck"/g)).toHaveLength(5);
  expect(html.match(/data-cover="true"/g)).toHaveLength(5);
  const covers = [...html.matchAll(/<article[^>]*data-cover="true"[^>]*>([\s\S]*?)<\/article>/g)];
  expect(covers).toHaveLength(5);
  expect(covers[0][1]).toContain('2×2');
  expect(covers[0][1]).toContain('<h3>二阶</h3>');
  expect(covers[0][1]).toContain('4 组 · 138 个情形');
  expect(covers[0][1]).toContain('CLL · EG-1 · EG-2 · Ortega');
  expect(covers[1][1]).toContain('三阶');
  expect(covers[1][1]).toContain('<h3>CFOP</h3>');
  expect(covers[1][1]).toContain('7 组 · 960 个情形');
  expect(covers[1][1]).toContain('F2L · OLL · PLL · COLL · WV · ZBLS · ZBLL');
  expect(covers[2][1]).toContain('三阶');
  expect(covers[2][1]).toContain('<h3>桥式</h3>');
  expect(covers[2][1]).toContain('4 组 · 251 个情形');
  expect(covers[2][1]).toContain('CMLL · LSE · SBLS · EOLR');
  expect(covers[3][1]).toContain('4–7 阶');
  expect(covers[3][1]).toContain('<h3>高阶</h3>');
  expect(covers[3][1]).toContain('4 组 · 62 个情形');
  expect(covers[3][1]).toContain('四阶 · 五阶 · 六阶 · 七阶');
  const bigCubes = html.match(/<section class="home-method-deck" aria-label="高阶卡堆"[\s\S]*?<\/section>/)![0];
  expect([...bigCubes.matchAll(/<a[^>]*href="([^"]+)"/g)].map(match => match[1])).toEqual([
    '/set/4x4', '/set/puzzle/5x5x5', '/set/puzzle/6x6x6', '/set/puzzle/7x7x7',
  ]);
  expect(bigCubes).toContain('已掌握 0 / 6<');
  expect(covers[4][1]).toContain('<h3>异形</h3>');
  expect(covers[4][1]).toContain('5 组 · 349 个情形');
  expect(covers[4][1]).toContain('金字塔 · 斜转 · 五魔方 · Square-1 · 魔表');
  const decks = [...html.matchAll(/<section class="home-method-deck"[^>]*>([\s\S]*?)<\/section>/g)];
  for (const [i, [, body]] of covers.entries()) {
    expect(body).toContain('class="home-cover-specimen" aria-hidden="true"');
    const preview = body.match(/<svg\b[\s\S]*?<\/svg>/)?.[0];
    expect(preview).toBeTruthy();
    const firstCard = decks[i][1].match(/<a[^>]*class="set-card"[^>]*>([\s\S]*?)<\/a>/)![1];
    expect(firstCard).toContain(preview);
  }
});

it('原有十五组仍按二阶、CFOP、桥式、四阶排序；展开和进入是相邻独立控件', () => {
  const html = render();
  const links = [...html.matchAll(/href="\/set\/([a-z0-9]+)"/g)].map(match => match[1]);
  expect(links).toEqual(['cll', 'eg1', 'eg2', 'f2l', 'oll', 'pll', 'coll', 'wv', 'zbls', 'zbll', 'cmll', 'lse', 'sbls', 'eolr', '4x4']);
  expect([...html.matchAll(/<a[^>]*class="set-card"[^>]*>([\s\S]*?)<\/a>/g)]).toHaveLength(24);
  for (const [, content] of html.matchAll(/<a[^>]*class="set-card"[^>]*>([\s\S]*?)<\/a>/g)) expect(content).not.toContain('<button');
  expect(html.match(/inert=""/g)).toHaveLength(29); // 24 张未翻到的分组卡和 5 条收起标题
});
