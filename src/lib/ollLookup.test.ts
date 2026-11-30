import { expect, it } from 'vitest';
import { OLL_CASES } from '../data/oll';
import { caseState } from './cases';
import { applyMove, stickerAt, STICKERS, type Vec, type State } from './cube';
import { findOll, OLL_CENTER, type OllObservation, type OllSide } from './ollLookup';

// Read each face as a person facing it would, independently of the index's sticker ordering.
function observe(state: State) {
  const lit = (p: Vec, n: Vec) => Number(STICKERS[state[stickerAt(p, n)]].face === 'U');
  const xs = [-1, 0, 1];
  const top = xs.flatMap(z => xs.map(x => lit([x, 1, z], [0, 1, 0]))).reduce((v, n, i) => v + n * 2 ** i, 0);
  const row = (read: (x: number) => number) => xs.reduce((v, x, i) => v + read(x) * 2 ** i, 0);
  const sides = {
    F: row(x => lit([x, 1, 1], [0, 0, 1])), R: row(x => lit([1, 1, -x], [1, 0, 0])),
    B: row(x => lit([-x, 1, -1], [0, 0, -1])), L: row(x => lit([-1, 1, x], [-1, 0, 0])),
  };
  return { top, sides };
}

it('只点中心时用整行顶色的面数区分 OLL 1 和 2', () => {
  const dots = findOll(OLL_CENTER, []);
  expect(dots.cases.map(c => c.id)).toEqual(['oll-1', 'oll-2']);
  expect(dots.barOptions).toEqual([1, 2]);
  expect(findOll(OLL_CENTER, [{ bars: 2 }]).cases.map(c => c.id)).toEqual(['oll-1']);
  expect(findOll(OLL_CENTER, [{ bars: 1 }]).cases.map(c => c.id)).toEqual(['oll-2']);
  for (const top of [0, OLL_CENTER | 2, 511]) expect(findOll(top, []).cases).toEqual([]);
  // OLL 1 的两条整行相对。单独的观察都有解，相邻同时为整行则无解。
  expect(findOll(OLL_CENTER, [{ side: 'F', row: 7 }, { side: 'R', row: 7 }]).cases).toEqual([]);
});

it.each(OLL_CASES)('$id 的四种持方都能按屏幕追问唯一识别', c => {
  let state = caseState(c);
  for (let turn = 0; turn < 4; turn++) {
    const { top, sides } = observe(state);
    const observations: OllObservation[] = [];
    let match = findOll(top, observations);
    expect(match.cases).toContain(c);
    expect(new Set(match.cases).size).toBe(match.cases.length);
    const seen = new Set<OllSide>();
    while (match.nextSide) {
      const { side, options } = match.nextSide;
      expect(seen.has(side)).toBe(false);
      seen.add(side);
      expect(options).toContain(sides[side]);
      observations.push({ side, row: sides[side] });
      match = findOll(top, observations);
    }
    expect(match.cases).toEqual([c]);
    const bars = Object.values(sides).filter(row => row === 7).length;
    expect(findOll(top, [{ bars }, ...observations]).cases).toEqual([c]);
    state = applyMove(state, { base: 'y', amount: 1 });
  }
});
