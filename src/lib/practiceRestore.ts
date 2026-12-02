import { getCase } from '../data';
import { algSolvesCase2, caseState2, is2x2Set } from './cases2';
import { verifySetup2 } from './practice2';
import type { PracticeSession } from './practiceSession';
import { getPracticeCase, sizeOfSet } from './practiceCatalog';
import { fourSetup } from './cube4';
import { puzzleSetup } from './puzzleSetup';
import { zbChainTarget } from './zbChain';

/** Reject mixed-size or mismatched 2×2 sessions; preserve the existing legacy 3×3 path. */
export function compatiblePracticeSession(session: PracticeSession): boolean {
  const c = getPracticeCase(session.question.id);
  if (!c) return false;
  const size = sizeOfSet(c.set);
  if (!session.poolIds.length || !session.poolIds.every(id => {
    const item = getPracticeCase(id);
    return item && sizeOfSet(item.set) === size;
  })) return false;
  if ('collection' in c) {
    const { alg, scramble, prepared } = session.question;
    if (session.chain || !session.poolIds.includes(c.id) || alg !== c.formula.alg) return false;
    if (c.set !== 'ortega') return !prepared && scramble === puzzleSetup(c.set, c.formula);
    if (!verifySetup2(prepared) || prepared.scramble !== scramble) return false;
    const target = caseState2({ algs: [alg] });
    return prepared.state.every((id, i) => id === target[i]);
  }
  if (c.set === '4x4') return !session.chain && !session.question.prepared &&
    session.poolIds.includes(c.id) &&
    session.question.alg === c.formula.alg && session.question.scramble === fourSetup(c.formula.alg);
  if (session.chain) {
    const second = getCase(session.chain.secondId);
    const prepared = session.question.prepared;
    if (session.singleCase || c.set !== 'zbls' || !second || (second.set !== 'zbll' && second.set !== 'pll') ||
        !session.poolIds.includes(c.id) || !session.poolIds.every(id => getCase(id)?.set === 'zbls') ||
        session.question.alg !== c.algs[0] || prepared?.version !== 2 || prepared.colors.method !== 'cfop') return false;
    const expected = zbChainTarget(c, second);
    return expected.every((id, i) => id === prepared.state[i]);
  }
  const two = is2x2Set(c.set);
  const prepared = session.question.prepared;
  if (!two) return prepared?.version !== 3;
  if (!session.poolIds.includes(c.id) || !verifySetup2(prepared) || prepared.scramble !== session.question.scramble ||
    !algSolvesCase2(c, session.question.alg)) return false;
  const expected = caseState2(c);
  return prepared.state.every((id, i) => id === expected[i]);
}
