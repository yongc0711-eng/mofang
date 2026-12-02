import { describe, expect, it } from 'vitest';
import { puzzles } from 'cubing/puzzles';
import { invertSquareMove, squareCanSlice, squareMove, squarePiece, squareSolved, squareSteps } from './squareOne';

describe('Square-1 物理状态', () => {
  it('标准持方的两条斜切边界都要避开角块', () => {
    for (const move of ['(1,0)', '(0,-1)', '(3,3)']) expect(squareCanSlice(squareMove(squareSolved(), move))).toBe(true);
    for (const move of ['(-1,0)', '(0,1)', '(2,0)', '(0,-2)']) {
      const blocked = squareMove(squareSolved(), move);
      expect(squareCanSlice(blocked)).toBe(false);
      expect(() => squareMove(blocked, '/')).toThrow('角块挡住');
    }
    expect(squareSteps('(1, 0)/(-3,3)/')).toEqual(['(1,0)', '/', '(-3,3)', '/']);
    expect(() => squareSteps('(7,0)/')).toThrow();
  });
  it('合法斜切交换六个 30° 位置并翻转中层，与独立的 cubing 模型逐步一致', async () => {
    const kp = await puzzles.square1.kpuzzle();
    let state = squareSolved(), reference = kp.defaultPattern();
    const path: string[] = [];
    let seed = 41;
    for (let i = 0; i < 250; i++) {
      seed = (seed * 48271) % 2147483647;
      const move = i % 2 && squareCanSlice(state) ? '/' : `(${seed % 12 - 5},${Math.floor(seed / 12) % 12 - 5})`;
      state = squareMove(state,move);
      reference = reference.applyAlg(move);
      expect(state.wedges).toEqual(reference.patternData.WEDGES.pieces);
      expect(state.middleFlipped).toBe(reference.patternData.EQUATOR.orientation[1] === 3);
      path.push(move);
      for (let j = 0; j < 24; j++) {
        const wedge = state.wedges[j];
        if (squarePiece(wedge) !== wedge) {
          const neighbor = (j < 12 ? 0 : 12) + (j % 12 + 11) % 12;
          expect(squarePiece(state.wedges[neighbor])).toBe(squarePiece(wedge));
        }
      }
    }
    expect(path.filter(m => m === '/').length).toBeGreaterThan(12);
    expect(path.reverse().map(invertSquareMove).reduce(squareMove, state)).toEqual(squareSolved());
  });
});
