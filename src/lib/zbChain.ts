import { getSet } from '../data';
import type { AlgCase } from '../types';
import { caseState } from './cases';
import { compose } from './practiceTarget';

// 顶角已定向的顶层收录在 PLL，其余收录在 ZBLL。
export const ZB_FINISHES = [...getSet('zbll')!.cases, ...getSet('pll')!.cases];

/** 从指定顶层撤回首段，实物做完首段恰好到第二题的持方。 */
export function zbChainTarget(first: AlgCase, second: AlgCase) {
  if (first.set !== 'zbls' || (second.set !== 'zbll' && second.set !== 'pll')) throw new Error('连练需要 ZBLS 和顶层情形');
  return compose(caseState(second), caseState(first));
}
