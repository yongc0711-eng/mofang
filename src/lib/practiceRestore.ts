import { getCase } from '../data';
import { algSolvesCase2, caseState2, is2x2Set } from './cases2';
import { verifySetup2 } from './practice2';
import type { PracticeSession } from './practiceSession';
import { getPracticeCase } from './practiceCatalog';
import { fourSetup } from './cube4';
import { zbChainTarget } from './zbChain';

/** Reject mixed-size or mismatched 2×2 sessions; preserve the existing legacy 3×3 path. */
export function compatiblePracticeSession(session: PracticeSession): boolean {
  const c = getPracticeCase(session.question.id);
  if (!c) return false;
  if (c.set === '4x4') return !session.chain && !session.question.prepared &&
    session.poolIds.includes(c.id) && session.poolIds.every(id => getPracticeCase(id)?.set === '4x4') &&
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
  if (!session.poolIds.length || session.poolIds.some(id => {
    const item = getCase(id);
    return !item || is2x2Set(item.set) !== two;
  })) return false;
  const prepared = session.question.prepared;
  if (!two) return prepared?.version !== 3;
  if (!session.poolIds.includes(c.id) || !verifySetup2(prepared) || prepared.scramble !== session.question.scramble ||
    !algSolvesCase2(c, session.question.alg)) return false;
  const expected = caseState2(c);
  return prepared.state.every((id, i) => id === expected[i]);
}
