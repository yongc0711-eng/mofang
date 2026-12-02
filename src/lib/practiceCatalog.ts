import { SETS } from '../data';
import { collectionCaseId, FORMULA_COLLECTIONS, type FormulaCollection } from '../data/formulaCollections';
import { FOUR_FORMULAS, type FourFormula } from '../data/fourByFour';
import { PUZZLE_CHOICES, type PuzzleFormula, type PuzzleType } from '../data/puzzleCatalog';
import type { AlgCase, SetId } from '../types';
import { is2x2Set } from './cases2';

export type PracticeSize = PuzzleType;
export type PracticeSetId = SetId | '4x4' | FormulaCollection['id'];
export interface FourPracticeCase {
  id: string;
  set: '4x4';
  name: string;
  group: string;
  formula: FourFormula;
}
export interface CollectionPracticeCase {
  id: string;
  set: FormulaCollection['id'];
  name: string;
  group: string;
  collection: FormulaCollection;
  formula: PuzzleFormula;
}
export type PracticeCase = AlgCase | FourPracticeCase | CollectionPracticeCase;
export const FOUR_CASES: FourPracticeCase[] = FOUR_FORMULAS.map(formula => ({
  id: formula.id, set: '4x4', name: formula.name, group: formula.stage, formula,
}));
export const PRACTICE_SETS: { id: PracticeSetId; name: string; cases: PracticeCase[] }[] = [
  ...SETS, { id: '4x4', name: '四阶降阶法', cases: FOUR_CASES },
  ...FORMULA_COLLECTIONS.map(collection => ({
    id: collection.id, name: collection.id === 'ortega' ? 'Ortega' : collection.name,
    cases: collection.formulas.map(formula => ({
      id: collectionCaseId(collection, formula), set: collection.id, name: formula.name,
      group: formula.stage, collection, formula,
    })),
  })),
];
export const ALL_PRACTICE_CASES = PRACTICE_SETS.flatMap(set => set.cases);
const byId = new Map(ALL_PRACTICE_CASES.map(c => [c.id, c]));
export const getPracticeCase = (id: string) => byId.get(id);

export const SIZE_NAME = Object.fromEntries(PUZZLE_CHOICES.map(p => [p.id, p.name])) as Record<PracticeSize, string>;
const sizesByParam = new Map(PUZZLE_CHOICES.map(p => [String(p.id), p.id]));
export function parsePracticeSize(value: string | null): PracticeSize | undefined {
  return value === null ? undefined : sizesByParam.get(value);
}
export function sizeOfSet(set: PracticeSetId): PracticeSize {
  if (set === 'ortega' || is2x2Set(set)) return 2;
  if (set === '4x4') return 4;
  return parsePracticeSize(set) ?? 3;
}
export function casePath(c: PracticeCase) {
  if ('collection' in c) return `/set/puzzle/${c.collection.id}/${c.formula.id}`;
  return c.set === '4x4' ? `/set/4x4/${c.id}` : `/case/${c.id}`;
}
