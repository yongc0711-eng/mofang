import { describe, expect, it } from 'vitest';
import { getCase } from './index';
import { FOUR_LOOK, fourLookAlg } from './fourLook';
import { OLL_CASES } from './oll';
import { PLL_CASES } from './pll';
import { parseAlg } from '../lib/alg';
import { caseState } from '../lib/cases';
import { applyMoves, STICKERS, type State } from '../lib/cube';

const aufs = ['', 'U', 'U2', "U'"].map(parseAlg);
const top = STICKERS.filter(s => s.face === 'U');
const edges = top.filter(s => Math.abs(s.p[0]) + Math.abs(s.p[2]) === 1);
const below = STICKERS.filter(s => s.p[1] < 1);
const corners = STICKERS.filter(s => s.p[1] === 1 && s.p.every(Boolean));
const faceUp = (state: State, locations: typeof top) => locations.every(s => STICKERS[state[s.id]].face === 'U');
const cornersAligned = (state: State) => aufs.some(auf => {
  const adjusted = applyMoves(state, auf);
  return corners.every(s => adjusted[s.id] === s.id);
});
const solvedWithAuf = (state: State) => aufs.some(auf => applyMoves(state, auf).every((id, i) => id === i));

// Search only the U alignments and algorithms exposed in this particular look.
function doLook(state: State, examples: typeof FOUR_LOOK.oll[number]['examples'], done: (s: State) => boolean): State {
  if (done(state)) return state;
  for (const example of examples) {
    for (const auf of aufs) {
      const next = applyMoves(applyMoves(state, auf), parseAlg(fourLookAlg(example)));
      if (below.every(s => next[s.id] === s.id) && done(next)) return next;
    }
  }
  throw Error('本步没有可用公式');
}

describe('三阶四步顶层', () => {
  it('指向现有 10 个 OLL 与 6 个 PLL 详情，选用的转法属于该条目', () => {
    expect(FOUR_LOOK.oll.map(s => s.examples.length)).toEqual([3, 7]);
    expect(FOUR_LOOK.pll.map(s => s.examples.length)).toEqual([2, 4]);
    for (const [set, stages] of Object.entries(FOUR_LOOK)) {
      for (const { examples } of stages) {
        for (const example of examples) {
          const c = getCase(example.id)!;
          expect(c.set).toBe(set);
          expect(c.algs).toContain(fourLookAlg(example));
        }
      }
    }
  });
  it('57 种 OLL 从任一顶层朝向都能先做出十字，再定向角块', () => {
    for (const c of OLL_CASES) for (const auf of aufs) {
      const start = applyMoves(caseState(c), auf);
      const cross = doLook(start, FOUR_LOOK.oll[0].examples, s => faceUp(s, edges));
      const oriented = doLook(cross, FOUR_LOOK.oll[1].examples, s => faceUp(s, top));
      expect(faceUp(oriented, top), c.id).toBe(true);
    }
  });
  it('21 种 PLL 从任一顶层朝向都能先把角排对，再排棱复原', () => {
    for (const c of PLL_CASES) for (const auf of aufs) {
      const start = applyMoves(caseState(c), auf);
      const cornerState = doLook(start, FOUR_LOOK.pll[0].examples, s => cornersAligned(s) && faceUp(s, top));
      const finish = doLook(cornerState, FOUR_LOOK.pll[1].examples, solvedWithAuf);
      expect(solvedWithAuf(finish), c.id).toBe(true);
    }
  });
  it('顶棱的三种示范起手对应点、前右 L 和水平一字，邻换角示范车灯在左', () => {
    const starts = FOUR_LOOK.oll[0].examples.map(example => caseState({ set: 'oll', algs: [fourLookAlg(example)] }));
    expect(starts.map(s => edges.filter(e => STICKERS[s[e.id]].face === 'U').map(e => e.p))).toEqual([
      [], [[1, 1, 0], [0, 1, 1]], [[-1, 1, 0], [1, 1, 0]],
    ]);
    const cp = caseState(getCase('pll-t')!);
    const headlights = corners.filter(s => s.face === 'L');
    expect(headlights).toHaveLength(2);
    expect(STICKERS[cp[headlights[0].id]].face).toBe(STICKERS[cp[headlights[1].id]].face);
  });
});
