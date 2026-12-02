import { expect, it } from 'vitest';
import { ALL_CASES } from '../data';
import { COLLECTION_CASES } from '../data/formulaCollections';
import { FOUR_FORMULAS } from '../data/fourByFour';
import { PUZZLE_CHOICES } from '../data/puzzleCatalog';
import { ALL_PRACTICE_CASES, casePath, getPracticeCase, parsePracticeSize, sizeOfSet } from './practiceCatalog';

it('公式库内每个既有 ID 唯一对应一个练习情形和原详情入口', () => {
  const expected = [
    ...ALL_CASES.map(c => [c.id, `/case/${c.id}`]),
    ...FOUR_FORMULAS.map(c => [c.id, `/set/4x4/${c.id}`]),
    ...COLLECTION_CASES.map(c => [c.id, `/set/puzzle/${c.collection.id}/${c.formula.id}`]),
  ];
  expect(ALL_PRACTICE_CASES).toHaveLength(expected.length);
  expect(new Set(ALL_PRACTICE_CASES.map(c => c.id)).size).toBe(expected.length);
  for (const [id, path] of expected) expect(casePath(getPracticeCase(id)!)).toBe(path);
  expect(getPracticeCase('unknown:id')).toBeUndefined();
});

it('练习器型与试转选项一一对应，Ortega 和 EG 同属二阶', () => {
  const sizes = new Set(ALL_PRACTICE_CASES.map(c => sizeOfSet(c.set)));
  expect(sizes).toEqual(new Set(PUZZLE_CHOICES.map(choice => choice.id)));
  for (const choice of PUZZLE_CHOICES) expect(parsePracticeSize(String(choice.id))).toBe(choice.id);
  expect(parsePracticeSize('extra')).toBeUndefined();
  expect(parsePracticeSize(null)).toBeUndefined();
  expect(sizeOfSet('ortega')).toBe(2);
  expect(sizeOfSet('eg1')).toBe(2);
  expect(ALL_PRACTICE_CASES.filter(c => sizeOfSet(c.set) === 2)).toHaveLength(138);
});
