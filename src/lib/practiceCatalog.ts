import { getCase, SETS } from '../data';
import { FOUR_FORMULAS, type FourFormula } from '../data/fourByFour';
import type { AlgCase, SetId } from '../types';
import { is2x2Set } from './cases2';

export type PracticeSize = 2 | 3 | 4;
export type PracticeSetId = SetId | '4x4';
export interface FourPracticeCase {
  id: string;
  set: '4x4';
  name: string;
  group: string;
  formula: FourFormula;
}
export type PracticeCase = AlgCase | FourPracticeCase;
export const FOUR_CASES: FourPracticeCase[] = FOUR_FORMULAS.map(formula => ({
  id: formula.id, set: '4x4', name: formula.name, group: formula.stage, formula,
}));
export const PRACTICE_SETS: { id: PracticeSetId; name: string; cases: PracticeCase[] }[] = [
  ...SETS, { id: '4x4', name: '四阶降阶法', cases: FOUR_CASES },
];
export const ALL_PRACTICE_CASES = PRACTICE_SETS.flatMap(set => set.cases);
export const sizeOfSet = (set: PracticeSetId): PracticeSize => set === '4x4' ? 4 : is2x2Set(set) ? 2 : 3;
export const SIZE_NAME = { 2: '二阶', 3: '三阶', 4: '四阶' } as const;
export const getPracticeCase = (id: string): PracticeCase | undefined => getCase(id) ?? FOUR_CASES.find(c => c.id === id);
export const casePath = (c: PracticeCase) => c.set === '4x4' ? `/set/4x4/${c.id}` : `/case/${c.id}`;
