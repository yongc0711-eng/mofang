import { expect, it } from 'vitest';
import { Alg } from 'cubing/alg';
import { COLLECTION_CASES } from '../data/formulaCollections';
import { CLOCK_FORMULAS } from '../data/clockFormulas';
import { SQUARE1_FORMULAS } from '../data/square1Cases';
import { applyClockMove, clockIsSolved, clockTimeline, parseClockAlg, solvedClock } from './clockPuzzle';
import { squareMove, squareSolved, squareSteps } from './squareOne';
import { caseState2 } from './cases2';
import { getPracticeCase } from './practiceCatalog';
import { compatiblePracticeSession } from './practiceRestore';
import type { PracticeSession } from './practiceSession';
import { solveTarget2 } from './practice2';
import { puzzleSetup } from './puzzleSetup';

it('every clock setup from a solved front face reaches both recorded dial faces, including flips and simultaneous turns', () => {
  for (const formula of CLOCK_FORMULAS) {
    const moves = parseClockAlg(puzzleSetup('clock', formula));
    const start = moves.reduce((state, move) => applyClockMove(state, move), solvedClock());
    const timeline = clockTimeline(formula.alg);
    expect(start, formula.id).toEqual(timeline.frames[0]);
    expect(clockIsSolved(timeline.moves.reduce((state, move) => applyClockMove(state, move), start)), formula.id).toBe(true);
  }
});

it('every Square-1 training setup is physically executable and preserves an authored start', () => {
  for (const formula of SQUARE1_FORMULAS) {
    const setup = puzzleSetup('square1', formula);
    const start = squareSteps(setup).reduce(squareMove, squareSolved());
    const end = squareSteps(formula.alg).reduce(squareMove, start);
    if (formula.setupAlg === undefined) expect(end, formula.id).toEqual(squareSolved());
    else expect(setup, formula.id).toBe(formula.setupAlg);
  }
});

it('solid collections keep explicit setups, including the empty string, or invert the original puzzle notation', () => {
  for (const { collection, formula } of COLLECTION_CASES) {
    if (collection.id === 'clock' || collection.id === 'square1' || collection.id === 'ortega') continue;
    const setup = puzzleSetup(collection.id, formula);
    expect(setup, formula.id).toBe(formula.setupAlg ?? new Alg(formula.alg).invert().toString());
  }
  expect(puzzleSetup('pyraminx', { alg: 'u', setupAlg: '' })).toBe('');
});

it('restores only the exact saved collection case and supports an Ortega question in a mixed two-layer pool', () => {
  const clock = CLOCK_FORMULAS[0];
  const clockId = 'clock:' + clock.id;
  const session: PracticeSession = {
    poolIds: [clockId], question: { id: clockId, alg: clock.alg, scramble: puzzleSetup('clock', clock) },
    phase: 'ready', count: 0, elapsedMs: 0, runningSince: null, docId: 'test', savedAt: 100,
  };
  expect(compatiblePracticeSession(session)).toBe(true);
  expect(compatiblePracticeSession({ ...session, poolIds: [clockId, 'pll-t'] })).toBe(false);
  expect(compatiblePracticeSession({ ...session, question: { ...session.question, scramble: 'ALL1+' } })).toBe(false);
  const c = getPracticeCase('ortega:sune')!;
  if (!('collection' in c)) throw new Error('Expected an Ortega case');
  const prepared = solveTarget2(caseState2({ algs: [c.formula.alg] }), { method: '2x2', bottom: 'green' });
  const ortega = { ...session, poolIds: ['cll-as-1', c.id], question: { id: c.id, alg: c.formula.alg, prepared, scramble: prepared.scramble } };
  expect(compatiblePracticeSession(ortega)).toBe(true);
  expect(compatiblePracticeSession({ ...ortega, poolIds: [c.id, clockId] })).toBe(false);
  expect(compatiblePracticeSession({ ...ortega, question: { ...ortega.question, prepared: undefined } })).toBe(false);
  expect(compatiblePracticeSession({ ...ortega, question: { ...ortega.question, alg: 'R U' } })).toBe(false);
});
