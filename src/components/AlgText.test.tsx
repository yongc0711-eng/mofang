import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AlgText, formatAlgToken } from './AlgText';

const stripTags = (html: string) => html.replace(/<[^>]+>/g, '').replaceAll('&#x27;', "'");

describe('AlgText 记号排版', () => {
  it.each([
    "R U R' U'",
    "R2 (U R' U R' U' R U') R2 D (U' R' U R) D'",
    "r' U (r2 U') (r2 U') r2 U r'",
    "（RwU2R'U'）2",
    "Rw2 B2 U2 Lw U2 Rw' U2 Rw U2 F2 Rw F2 Lw' B2 Rw2",
    "U2 Uw2 2R2 Uw2 2R2 U2 2R2",
    "M2' U M U2 M' U M2'",
  ])('完整保留公式原文字符：%s', (alg) => {
    const html = renderToStaticMarkup(createElement(AlgText, { text: alg }));
    expect(stripTags(html)).toBe(alg);
    expect(html).toContain('class="alg"');
    expect(html).toContain('class="alg-base"');
  });

  it('区分括号、宽转/内层前缀、基础字母与撇号/数字后缀', () => {
    const html = renderToStaticMarkup(createElement(AlgText, { text: "(Rw' U2) 2R2", className: 'alg alg-small' }));
    expect(html).toContain('class="alg alg-small"');
    expect(html).toContain('class="alg-phrase"');
    expect(html).toContain('<span class="alg-paren">(</span>');
    expect(html).toContain('<span class="alg-base">R</span><span class="alg-wide">w</span><span class="alg-mod">&#x27;</span>');
    expect(html).toContain('<span class="alg-wide">2</span><span class="alg-base">R</span><span class="alg-mod">2</span>');
    expect(stripTags(html)).toBe("(Rw' U2) 2R2");
  });

  it('对非标准符号直接原样回退', () => {
    const html = renderToStaticMarkup(createElement('span', null, formatAlgToken('+')));
    expect(stripTags(html)).toBe('+');
  });

  it.each([
    { text: '(-4, -2) / (2,1)', turns: 3 },
    { text: "BR' R++ D--", turns: 3 },
    { text: 'UL2+ y2 ALL4-', turns: 3 },
    { text: 'dl(2-,3+) R(1+,4-) DR(3+,2+) \\(2+,1-) UL(4-,2+) L(3+,1-) ur(1+,2-)', turns: 7 },
    { text: "3Rw 2R2 3Rw'", turns: 3 },
  ])('异形与高阶的每个转法完整换行和复制：$text', ({ text, turns }) => {
    const html = renderToStaticMarkup(createElement(AlgText, { text, puzzleNotation: true }));
    expect(html.match(/class="alg-turn"/g)).toHaveLength(turns);
    expect(stripTags(html)).toBe(text);
  });
});
