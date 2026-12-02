import { describe, expect, test } from 'vitest';
import { CLOCK_FORMULAS } from './clockFormulas';
import {
  applyClockMove, clockCorners, clockIsSolved, clockPreparedFrame, clockTimeline, flipClock, parseClockAlg,
  solvedClock, turnClockWheel,
} from '../lib/clockPuzzle';

describe('魔表齿轮与 WCA 读谱', () => {
  test('右上单销连接本面四盘和背面镜像角，官方动作结束后全销压下', () => {
    const state = applyClockMove(solvedClock(), parseClockAlg('UR3+')[0]);
    expect(state.dials[0]).toEqual([0, 3, 3, 0, 3, 3, 0, 0, 0]);
    expect(state.dials[1]).toEqual([9, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(state.pins).toBe(0);
  });

  test('右列双销保留左列，压下的拨轮驱动另一面的两列', () => {
    const raised = { ...solvedClock(), pins: 10 };
    const driven = turnClockWheel(raised, 1, 2);
    expect(driven.dials[0]).toEqual([0, 2, 2, 0, 2, 2, 0, 2, 2]);
    expect(driven.dials[1]).toEqual([10, 0, 0, 0, 0, 0, 10, 0, 0]);
    const hidden = turnClockWheel(raised, 0, 2);
    expect(hidden.dials[1]).toEqual([0, 10, 10, 0, 10, 10, 0, 10, 10]);
    expect(hidden.dials[0]).toEqual([2, 0, 0, 0, 0, 0, 2, 0, 0]);
  });

  test('手动翻面保留物理销的位置；记谱 y2 在新面压下全部销', () => {
    const state = { ...solvedClock(), pins: 1 };
    expect(flipClock(state).pins).toBe(13);
    expect(flipClock(flipClock(state))).toEqual(state);
    const turned = applyClockMove(state, parseClockAlg('y2')[0]);
    expect(turned.side).toBe(1);
    expect(turned.pins).toBe(0);
  });

  test('十六种销位、四个轮和正反两个方向的角轴互补且能还原', () => {
    for (const side of [0, 1] as const) {
      for (let pins = 0; pins < 16; pins++) {
        for (const wheel of clockCorners) {
          const state = { ...solvedClock(side), pins };
          const after = turnClockWheel(state, wheel, 5);
          expect(after.dials[side][[0, 2, 6, 8][wheel]]).toBe(5);
          for (const [front, back] of [[0, 2], [2, 0], [6, 8], [8, 6]]) {
            expect((after.dials[0][front] + after.dials[1][back]) % 12).toBe(0);
          }
          expect(turnClockWheel(after, wheel, 7)).toEqual(state);
        }
      }
    }
  });

  test('独立教程的整套打乱得到公布的九个时刻', () => {
    // Published example, "The example scramble":
    // https://thejokerhouse.com/en/module/jhcubo/page?b=rubiks-cube&s=rubiks-clock
    const scramble = 'UR2+ DR5- DL3+ UL1- U4+ R6+ D2- L5+ ALL3- y2 U1+ R4- D3+ L2- ALL6+';
    const state = parseClockAlg(scramble).reduce((s, m) => applyClockMove(s, m), solvedClock());
    expect(state.side).toBe(1);
    expect(state.dials[1]).toEqual([8, 1, 10, 8, 4, 6, 11, 3, 2]);
  });
  test('双拨的两只手分别驱动升销组和降销组', () => {
    const [move] = parseClockAlg('dl(2-,3+)');
    const together = applyClockMove(solvedClock(), move);
    const expected = turnClockWheel(turnClockWheel({ ...solvedClock(), pins: 11 }, 2, -2), 1, 3);
    expect(together.dials).toEqual(expected.dials);
    expect(together.dials[0]).toEqual([3, 3, 3, 3, 3, 3, 10, 3, 3]);
    expect(together.dials[1]).toEqual([9, 0, 9, 0, 2, 2, 9, 2, 2]);
  });

  test.each(['DR3', 'R7+', 'y', 'DOWN3-', '3+', 'R-3+'])('拒绝无效记号 %s', alg => {
    expect(() => parseClockAlg(alg)).toThrow();
  });
});

describe('魔表公式的起手与目标', () => {
  test('接手前准备下一拨的销，翻面前与末帧保留全销压下', () => {
    const timeline = clockTimeline('UL2+ y2 R1-');
    expect(timeline.frames.map(frame => frame.pins)).toEqual([0, 0, 0, 0]);
    const prepared = timeline.frames.map((_, step) => clockPreparedFrame(timeline, step));
    expect(prepared.map(frame => frame.pins)).toEqual([1, 0, 10, 0]);
    expect(prepared.map(frame => frame.dials)).toEqual(timeline.frames.map(frame => frame.dials));
    expect(prepared.map(frame => frame.side)).toEqual([0, 0, 1, 1]);
    expect(turnClockWheel(prepared[0], 0, 2).dials).toEqual(prepared[1].dials);
    expect(turnClockWheel(prepared[2], 1, -1).dials).toEqual(prepared[3].dials);
    expect(timeline.frames.map(frame => frame.pins)).toEqual([0, 0, 0, 0]);
  });
  for (const entry of CLOCK_FORMULAS) {
    test(entry.name, () => {
      const { moves, frames } = clockTimeline(entry.alg);
      expect(frames[0].side).toBe(0);
      expect(clockIsSolved(frames[0])).toBe(false);
      expect(frames).toHaveLength(moves.length + 1);
      expect(clockIsSolved(frames[frames.length - 1])).toBe(true);
    });
  }
  test.each([['ul', 0], ['ur', 2], ['dl', 6], ['dr', 8]] as const)('单角 %s 的起手只有一根贯穿角轴偏移', (name, index) => {
    const entry = CLOCK_FORMULAS.find(f => f.id === 'clock-corner-' + name)!;
    const { frames } = clockTimeline(entry.alg);
    expect(frames[0].dials[0].filter(Boolean)).toEqual([11]);
    expect(frames[0].dials[0][index]).toBe(11);
    expect(frames[0].dials[1].filter(Boolean)).toEqual([1]);
  });
  test('完整实例先完成一面十字，翻面后保留该十字并依次对齐第二面', () => {
    const entry = CLOCK_FORMULAS.find(f => f.id === 'clock-flip-solve')!;
    const { frames } = clockTimeline(entry.alg);
    const cross = [1, 3, 4, 5, 7];
    for (const frame of frames.slice(5)) {
      expect(cross.map(i => frame.dials[0][i])).toEqual([0, 0, 0, 0, 0]);
    }
    expect(new Set(cross.map(i => frames[10].dials[1][i])).size).toBe(1);
    expect(new Set(frames[frames.length - 2].dials[1]).size).toBe(1);
  });
  test('7-Simul 的七次双拨均保持正面朝前，使用两组独立销位', () => {
    const entry = CLOCK_FORMULAS.find(f => f.id === 'clock-seven-simul')!;
    const { moves, frames } = clockTimeline(entry.alg);
    expect(moves.map(move => move.type === 'turn' && move.downAmount !== undefined && move.pins)).toEqual([11, 10, 8, 9, 1, 5, 13]);
    expect(frames.every(frame => frame.side === 0)).toBe(true);
  });
});
