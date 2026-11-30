import { expect, it } from 'vitest';
import { FOUR_FORMULAS } from '../data/fourByFour';
import { invertMoves } from './cube';
import { applyMove4, fourFrames, moveGeometry4, parseAlg4, solved4, STICKERS4 } from './cube4';
import { FOUR_KEYS, MAIN_KEYS } from './cubeSandbox';
import { Timeline } from './timeline';

it('所有四阶试转按键保留 96 张贴纸，动画选中的层与贴纸转动一致', () => {
  for (const base of [...MAIN_KEYS, ...FOUR_KEYS]) {
    const [move] = parseAlg4(base);
    const after = applyMove4(solved4(), move);
    expect(new Set(after).size).toBe(96);
    const {axis, layers} = moveGeometry4(move);
    for (const s of STICKERS4) expect(after[s.id] !== s.id).toBe(layers.includes(s.p[axis]));
    expect(applyMove4(after, invertMoves([move])[0])).toEqual(solved4());
  }
  const run = (alg: string) => parseAlg4(alg).reduce(applyMove4, solved4());
  expect(run('Rw')).toEqual(run('R 2R'));
  expect(run('x')).toEqual(run("Rw Lw'"));
  expect(run('y')).toEqual(run("Uw Dw'"));
  expect(run('z')).toEqual(run("Fw Bw'"));
});

it.each(FOUR_FORMULAS)('$name 的立体播放和六面展开图逐步吻合', c => {
  const timeline = new Timeline(c.alg, undefined, {parse:parseAlg4, solved:solved4, applyMove:applyMove4});
  expect(timeline.states.map(frame => frame.map(id => STICKERS4[id].face))).toEqual(fourFrames(c.alg));
  expect(timeline.frameAt(timeline.duration).state).toEqual(solved4());
});
