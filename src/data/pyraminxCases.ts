import type { PuzzleFormula } from './puzzleCatalog';

// L4E 表中的五个末三棱和两个直接插棱情形已列于首层/L3E。
const entries = [
  ["sledge", "Sledge", "L U' R' L R L2'"],
  ["hedge", "Hedge", "R' U L R' L' R2"],
  ["clockwise", "Clockwise", "R U' R' U' L' U' L"],
  ["counterclockwise", "Counterclockwise", "U L' U L R' L R L'"],
  ["sexy", "Sexy", "U' R U R'"],
  ["left-sexy", "Left Sexy", "U L' U' L"],
  ["dr-flip", "DR Flip", "L R' L' R L' U L"],
  ["dl-flip", "DL Flip", "R' L R L' R U' R'"],
  ["db-flip", "DB Flip", "R U R' U L' U' L"],
  ["4-flip", "4 Flip", "L' U L R U' R' L' U L R U' R'"],
  ["right-polish-flip", "Right Polish Flip", "U L' U' L U R U' R'"],
  ["left-polish-flip", "Left Polish Flip", "U' R U R' U' L' U L"],
  ["sus", "SUS", "R U' R2' L R L2' U' L"],
  ["anti-sus", "Anti SUS", "L' U L2 R' L' R2 U R'"],
  ["good-niky", "Good Niky", "U R U R' L' U' L"],
  ["good-sochi", "Good Sochi", "U' L' U' L R U R'"],
  ["super-sledge", "Super Sledge", "U' L R' L' R2 U R'"],
  ["super-hedge", "Super Hedge", "U R' L R L2' U' L"],
  ["bad-niky", "Bad Niky", "R U' R' U' L' U L"],
  ["bad-sochi", "Bad Sochi", "L' U L U R U' R'"],
  ["right-spam", "Right Spam", "R U R' U R' L R L'"],
  ["left-spam", "Left Spam", "L' U' L U' L R' L' R"],
  ["bad-sledge", "Bad Sledge", "R U' R2' L R L2' U L"],
  ["bad-hedge", "Bad Hedge", "L' U L2 R' L' R2 U' R'"],
  ["bad-sexy", "Bad Sexy", "L' U' L U' R U' R'"],
  ["bad-ugly", "Bad Ugly", "R U R' U L' U L"],
  ["bad-righty", "Bad Righty", "L' U L U' R U R'"],
  ["bad-lefty", "Bad Lefty", "R U' R' U L' U' L"],
  ["double-sexy", "Double Sexy", "L' U' L U R' L R L'"],
  ["double-ugly", "Double Ugly", "R U R' U' L R' L' R"],
] as const;

export const PYRAMINX_L4E: PuzzleFormula[] = entries.map(([id, name, alg]) => ({
  id: 'pyra-l4e-' + id, stage: '末四棱 · L4E', name, alg,
  description: '先搭出两条已复原棱组成的 V，按模型识别剩余棱的位置和朝向，再用一条公式完成。',
  source: 'https://hcubist.com/learn/algorithms/pyraminx-l4e/',
}));
