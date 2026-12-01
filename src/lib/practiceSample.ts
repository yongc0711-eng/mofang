import { caseState } from './cases';
import { is2x2Set } from './cases2';
import { practiceAufs, scrambleFor } from './practice';
import { compose } from './practiceTarget';
import { applyMoves, type State } from './cube';
import { parseAlg } from './alg';
import { getCase } from '../data';
import type { AlgCase } from '../types';
import { EOLR_NUISANCE_ALGS } from '../data/eolr';
import { ZBLL_CASES } from '../data/zbll';
import { zbChainTarget } from './zbChain';
import { solved } from './cube';

export interface TargetSample { state: State; auf: string; variation: number }
/** Compatibility adapter: T33's reference string selects the view/AUF, never the output training string.
 * Move the selected AUF to the target's END (old prefix U is not an observation AUF).
 * OLL/CMLL also sample three legal Ua edge cycles, fixing all corners/F2L/Roux blocks.
 * This finite sampler is intentionally NOT a uniform random-state generator.
 */
export function sampleTarget(c: AlgCase, reference: string, rand = Math.random): TargetSample {
  if (is2x2Set(c.set)) throw new Error(`三阶出题器不接受二阶公式组：${c.set}`);
  const base = scrambleFor(c, () => 0);
  const auf = practiceAufs(c).find(turn => `${turn} ${base}`.trim() === reference);
  if (auf === undefined) throw new Error('目标参考与情形不一致');
  if (c.set === 'zbls') {
    // 从真实 ZBLL 局面撤回插槽动作，实物做完这一题恰好回到该顶层。
    const variation = Math.max(0, Math.min(ZBLL_CASES.length - 1, Math.floor(rand() * ZBLL_CASES.length)));
    const state = zbChainTarget(c, ZBLL_CASES[variation]);
    return { state, auf, variation };
  }
  const variation = c.set === 'eolr' ? Math.min(11,Math.max(0,Math.floor(rand() * 12))) : ['oll', 'cmll'].includes(c.set) ? Math.min(2, Math.floor(rand() * 3)) : 0;
  let state = caseState(c);
  if (c.set === 'eolr') {
    state = compose(applyMoves(solved(),parseAlg(EOLR_NUISANCE_ALGS[variation])),state);
    return {state:applyMoves(state,parseAlg(auf)),auf,variation};
  }
  // Source-label permutation preserves each selected corner orientation and all solved lower blocks.
  for (let i = 0; i < variation; i++) state = compose(caseState(getCase('pll-ua')!), state);
  return { state: applyMoves(state, parseAlg(auf)), auf, variation };
}
