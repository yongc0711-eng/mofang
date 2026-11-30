import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { CaseDiagram, diagramColors, TopView } from './CaseDiagram';
import { SETS, getCase } from '../data';
import { caseState, displayMask } from '../lib/cases';
import { is2x2Set } from '../lib/cases2';
import { applyMoves } from '../lib/cube';
import { parseAlg } from '../lib/alg';
import { BOTTOM_COLORS, displayFace, ollTopMask } from '../store/devicePrefs';

it('T37 green-bottom PLL T diagram renders the actual U-prime terminal state', () => {
  const c = getCase('pll-t')!;
  const state = applyMoves(caseState(c), parseAlg("U'"));
  const actual = renderToStaticMarkup(createElement(CaseDiagram, { c, view: 'top', bottom: 'green', ...{ state } }));
  const expected = `<div class="diagram">${renderToStaticMarkup(createElement(TopView, { colors: state.map((id) => displayFace(id, 'green')) }))}</div>`;
  expect(actual).toBe(expected);
});

const sets3x3 = SETS.filter(set => !is2x2Set(set.id));
it('T37 diagram coverage includes every three-dimensional case', () => {
  expect(sets3x3.flatMap(set => set.cases)).toHaveLength(1211);
});

for (const set of sets3x3) {
  for (const group of new Set(set.cases.map(c => c.group))) {
    const cases = set.cases.filter(c => c.group === group);
    it.each(BOTTOM_COLORS)(`T37 actual state respects existing masks and palette / %s / ${set.id} / ${group}`, bottom => {
      if (set.view === 'top2' || set.view === 'both2') throw new Error(`unexpected 2x2 view: ${set.id}`);
      for (const c of cases) {
        const state = applyMoves(caseState(c), parseAlg(['oll', 'pll', 'cmll'].includes(c.set) ? 'U' : ''));
        const mask = c.set === 'oll' ? ollTopMask : displayMask(c);
        expect(diagramColors(c, undefined, bottom, state), c.id).toEqual(state.map((id) => mask(id) ? displayFace(id, bottom) : null));
        const props = { c, view: set.view, bottom };
        const base = renderToStaticMarkup(createElement(CaseDiagram, props));
        const explicit = renderToStaticMarkup(createElement(CaseDiagram, { ...props, state: caseState(c) }));
        expect(explicit, c.id).toBe(base);
      }
    });
  }
}
