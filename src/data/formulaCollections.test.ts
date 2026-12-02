import { expect, it } from 'vitest';
import { parseAlg } from '../lib/alg';
import { applyMoves2, invertMoves2, solved2, STICKERS2, type State2 } from '../lib/cube2';
import { COLLECTION_CASES, FORMULA_COLLECTIONS } from './formulaCollections';

const ortega = FORMULA_COLLECTIONS.find(group => group.id === 'ortega')!;
const examples = ortega.formulas.map(formula => {
  const moves = parseAlg(formula.alg);
  return { formula, moves, start: applyMoves2(solved2(), invertMoves2(moves)) };
});
function bars(state: State2, height: number) {
  return ['F', 'R', 'B', 'L'].filter(face => {
    const pair = STICKERS2.filter(s => s.face === face && s.p[1] === height);
    return STICKERS2[state[pair[0].id]].face === STICKERS2[state[pair[1].id]].face;
  }).length;
}
it('每条附加公式的个人记录键唯一，链接片段可安全用于路由', () => {
  expect(new Set(COLLECTION_CASES.map(c => c.id)).size).toBe(COLLECTION_CASES.length);
  for (const { formula } of COLLECTION_CASES) expect(formula.id).toMatch(/^[\w-]+$/);
});
it('Ortega 的七种顶色图案旋转顶层后仍各不相同，五种 PBL 的上下同色对数与名称一致', () => {
  const expectedBars = [[1,4], [0,4], [1,1], [0,0], [1,0]];
  const patterns = new Set<string>();
  expect(examples).toHaveLength(12);
  for (const [i, { start, moves }] of examples.entries()) {
    expect(STICKERS2.filter(s => s.face === 'D').every(s => STICKERS2[start[s.id]].face === 'D')).toBe(true);
    expect(applyMoves2(start, moves)).toEqual(solved2());
    if (i < 7) {
      const variants = ['', 'U', 'U2', "U'"].map(auf => {
        const turned = applyMoves2(start, parseAlg(auf));
        return turned.map(id => STICKERS2[id].face === 'U' ? '1' : '0').join('');
      });
      patterns.add(variants.sort()[0]);
    } else {
      expect(STICKERS2.filter(s => s.face === 'U').every(s => STICKERS2[start[s.id]].face === 'U')).toBe(true);
      expect([bars(start, 1), bars(start, -1)]).toEqual(expectedBars[i - 7]);
    }
  }
  expect(patterns.size).toBe(7);
});
