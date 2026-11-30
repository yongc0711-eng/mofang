import { describe, expect, it } from 'vitest';
import { ALL_CASES, getSet } from '../data';
import { caseState, SET_RULES } from './cases';
import { is2x2Set } from './cases2';
import { parseAlg } from './alg';
import { applyMoves, invertMoves, STICKERS, type State } from './cube';
import { scrambleFor } from './practice';
import { sampleTarget } from './practiceSample';

const CASES_3X3 = ALL_CASES.filter((c) => !is2x2Set(c.set));
const lower = STICKERS.filter(s => s.p[1] < 1);
const topEdges = STICKERS.filter(s => s.face === 'U' && s.p.filter(Boolean).length === 2);
const topCorners = STICKERS.filter(s => s.face === 'U' && s.p.every(Boolean));
function zblsRecognition(state: State) {
  return state.map(id => {
    const s = STICKERS[id];
    if (s.p[1] < 1) return id;
    return s.face === 'U' && s.p.filter(Boolean).length === 2 ? '顶棱顶色' : null;
  });
}

describe('T37 target sampler preserves selected stage and case, independently of solver', () => {
  it('keeps all 2x2 sets outside the 54-sticker sampler (they use their own sampler)', () => {
    expect(CASES_3X3).toHaveLength(1211);
    for (const setId of ['cll', 'eg1', 'eg2'] as const) {
      const sampleCase = getSet(setId)!.cases[0];
      expect(() => sampleTarget(sampleCase, '')).toThrow(`三阶出题器不接受二阶公式组：${setId}`);
    }
  });
  for (const c of CASES_3X3) {
    it(`${c.id}: AUF and allowed nuisance permutations preserve the case`, () => {
      for (const rand of [0, 0.3, 0.6, 0.9]) {
        for (const variation of [0, 0.4, 0.8]) {
          const sample = sampleTarget(c, scrambleFor(c, () => rand), () => variation);
          const unauf = applyMoves(sample.state, invertMoves(parseAlg(sample.auf)));
          const reference = caseState(c);
          if (c.set === 'zbls') {
            const followups = getSet('zbll')!.cases;
            expect(sample.auf).toBe('');
            expect(sample.variation).toBe(Math.floor(variation * followups.length));
            expect(zblsRecognition(sample.state)).toEqual(zblsRecognition(reference));
            const end = applyMoves(sample.state, parseAlg(c.algs[0]));
            expect(end).toEqual(caseState(followups[sample.variation]));
            expect(lower.every(s => end[s.id] === s.id)).toBe(true);
            expect(topEdges.every(s => STICKERS[end[s.id]].face === 'U')).toBe(true);
            expect(topCorners.some(s => STICKERS[end[s.id]].face !== 'U')).toBe(true);
            continue;
          }
          if (c.set === 'wv') expect(sample.variation).toBe(0);
          if (c.set === 'coll' || c.set === 'zbll') {
            expect(sample.variation).toBe(0);
            expect(sample.auf).toBe(['', 'U', "U'", 'U2'][[0, 0.3, 0.6, 0.9].indexOf(rand)]);
          }
          for (let i = 0; i < 54; i++) {
            if (c.set === 'eolr') {
              const p = STICKERS[reference[i]].p;
              const otherMEdge = p[0] === 0 && p[1] !== 0 && p[2] !== 0;
              if (otherMEdge) {
                expect(STICKERS[unauf[i]].p[0]).toBe(0);
                expect(STICKERS[unauf[i]].p[1]).not.toBe(0);expect(STICKERS[unauf[i]].p[2]).not.toBe(0);
                expect('UD'.includes(STICKERS[unauf[i]].face)).toBe('UD'.includes(STICKERS[reference[i]].face));
              } else expect(unauf[i]).toBe(reference[i]);
            } else if (c.set === 'oll') {
              // Exact U-color orientation category; entire F2L remains untouched.
              expect(STICKERS[unauf[i]].face === 'U').toBe(STICKERS[reference[i]].face === 'U');
              if (STICKERS[i].p[1] !== 1) expect(unauf[i]).toBe(reference[i]);
            } else if (c.set === 'cmll') {
              if (STICKERS[i].p.every(Boolean) || SET_RULES.cmll.preserve(i)) expect(unauf[i]).toBe(reference[i]);
            } else expect(unauf[i]).toBe(reference[i]);
          }
          if (c.set === 'f2l' || c.set === 'lse' || c.set === 'sbls' || c.set === 'wv') expect(sample.auf).toBe('');
        }
      }
    });
  }
  it('rejects an invalid reference rather than guessing a target', () => {
    expect(() => sampleTarget(ALL_CASES[0], 'broken')).toThrow('参考');
  });
});
