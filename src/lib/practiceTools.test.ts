import { expect, it } from 'vitest';
import { getSet } from '../data';
import { parseAlg } from './alg';
import { caseState } from './cases';
import { applyMoves, solved } from './cube';
import { applyMove2, solved2 } from './cube2';
import { applyMove4, fourSetup, parseAlg4, solved4 } from './cube4';
import { Sandbox } from './cubeSandbox';
import { FOUR_CASES, getPracticeCase } from './practiceCatalog';
import { compatiblePracticeSession } from './practiceRestore';
import { parseSession, type PracticeSession } from './practiceSession';
import { Timeline } from './timeline';
import { ZB_FINISHES, zbChainTarget } from './zbChain';

it('全部 302 种首段和 493 种接续均从同一个局面完成两段', () => {
  const starts = getSet('zbls')!.cases;
  expect(starts).toHaveLength(302);
  expect(ZB_FINISHES).toHaveLength(493);
  for (let i = 0; i < ZB_FINISHES.length; i++) {
    const first = starts[i % starts.length], second = ZB_FINISHES[i];
    const intermediate = applyMoves(zbChainTarget(first, second), parseAlg(first.algs[0]));
    expect(intermediate, first.id).toEqual(caseState(second));
    expect(applyMoves(intermediate, parseAlg(second.algs[0])), second.id).toEqual(solved());
  }
});

it('四阶会话只恢复对应阶数、公式和精确起手', () => {
  for (const c of FOUR_CASES) {
    const session: PracticeSession = {
      poolIds: FOUR_CASES.map(item => item.id), phase: 'ready', elapsedMs: 0, runningSince: null, savedAt: 100, count: 0,
      question: { id: c.id, alg: c.formula.alg, scramble: fourSetup(c.formula.alg) },
    };
    expect(compatiblePracticeSession(session)).toBe(true);
    expect(compatiblePracticeSession({ ...session, poolIds: ['pll-t', c.id] })).toBe(false);
    expect(compatiblePracticeSession({ ...session, question: { ...session.question, scramble: 'R' } })).toBe(false);
  }
});

it('分段刷新冻结总计时并保留首段，用时或题目标识损坏时不恢复', () => {
  const session: PracticeSession = {
    poolIds: ['zbls-1-1'], question: { id: 'zbls-1-1', alg: '', scramble: '' }, count: 0,
    phase: 'running', elapsedMs: 200, runningSince: 2500, savedAt: 3800, docId: 'old',
    chain: { secondId: 'zbll-t-1', splitMs: 800 },
  };
  const read = (s: PracticeSession) => parseSession(JSON.stringify(s), 4200, id => !!getPracticeCase(id), 'new');
  expect(read(session)).toMatchObject({ phase: 'paused', elapsedMs: 1500, chain: session.chain });
  expect(read({ ...session, chain: { secondId: 'bad-id', splitMs: 800 } })).toBeNull();
  expect(read({ ...session, chain: { secondId: 'zbll-t-1', splitMs: 1600 } })).toBeNull();
});

it.each([2, 3, 4] as const)('%i 阶从播放器当前步接手，撤销及复位均回到该步', size => {
  const engine = size === 2 ? { solved: solved2, applyMove: applyMove2 }
    : size === 4 ? { solved: solved4, applyMove: applyMove4, parse: parseAlg4 } : undefined;
  const timeline = new Timeline(size === 4 ? "2R Rw U R'" : "R U F R'", undefined, engine);
  const source = timeline.frameAt(timeline.starts[1] + 90).state;
  const box = new Sandbox(size, source);
  expect(box.state).toEqual(timeline.states[1]);
  expect(box.canUndo).toBe(false);
  box.press(size === 4 ? '2R' : 'R'); box.tick(200);
  expect(box.state).not.toEqual(source);
  box.undo(); box.tick(200);
  expect(box.state).toEqual(source);
  box.press('U'); box.tick(200); box.reset();
  expect(box.state).toEqual(timeline.states[1]);
  expect(box.pending).toBe(0);
});
