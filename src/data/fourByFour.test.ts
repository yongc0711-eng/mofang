import { expect, it } from 'vitest';
import { FOUR_FORMULAS } from './fourByFour';
import { fourFrames, fourSetup } from '../lib/cube4';
import { FACES, type Face } from '../lib/cube';

const examples = FOUR_FORMULAS.map(c => fourFrames(c.alg));
const faceOf = (state: Face[], face: Face) => state.slice(FACES.indexOf(face)*16, (FACES.indexOf(face)+1)*16);

it('邻棱特殊起手只交换前、右顶棱的翼棱', () => {
  const start = fourFrames(FOUR_FORMULAS.find(c => c.id === 'adjacent-parity')!.alg)[0];
  for (const face of FACES) {
    const expected = Array(16).fill(face);
    if (face === 'F' || face === 'R') expected[1] = expected[2] = face === 'F' ? 'R' : 'F';
    expect(faceOf(start, face)).toEqual(expected);
  }
});

it('每一步保留全部 96 张贴纸，起手中心符合所处阶段，最后回到六面同色', () => {
  for (const [i, frames] of examples.entries()) {
    expect(frames).toHaveLength(FOUR_FORMULAS[i].alg.split(' ').length + 1);
    for (const face of FACES) {
      const start = faceOf(frames[0], face);
      const centers = [5,6,9,10].map(pos => start[pos]).join('');
      const id = FOUR_FORMULAS[i].id;
      const expected = id === '4x4-center-single' ? { U: 'FUUU', F: 'FFFU' }
        : id === '4x4-center-bar' ? { U: 'FUFU', F: 'FUFU' } : undefined;
      expect(centers).toBe(expected && (face === 'U' || face === 'F') ? expected[face] : face.repeat(4));
      for (const frame of frames) expect(frame.filter(f => f === face)).toHaveLength(16);
      expect(faceOf(frames.at(-1)!, face)).toEqual(Array(16).fill(face));
    }
    expect(fourFrames(fourSetup(FOUR_FORMULAS[i].alg) + ' ' + FOUR_FORMULAS[i].alg)[0]).toEqual(frames.at(-1));
  }
});

it('配棱起手只有前左和前右仍各有两种翼棱', () => {
  const split = FACES.flatMap(face => {
    const side = faceOf(examples[0][0], face);
    return [[1,2],[7,11],[13,14],[4,8]].flatMap(([a,b]) => side[a] === side[b] ? [] : [face+a]);
  });
  expect(split.sort()).toEqual(['L7', 'R4']);
});

it('OLL 特殊在 UF 翻色，PLL 特殊只交换 UF 和 UB 的两对翼棱', () => {
  const top = faceOf(examples[1][0], 'U');
  expect([1,2,4,7,8,11,13,14].map(i => top[i])).toEqual(['U','U','U','U','U','U','F','F']);
  const pll = examples[2][0];
  for (const face of FACES) {
    const expected = Array(16).fill(face);
    if (face === 'F' || face === 'B') expected[1] = expected[2] = face === 'F' ? 'B' : 'F';
    expect(faceOf(pll, face)).toEqual(expected);
  }
});
