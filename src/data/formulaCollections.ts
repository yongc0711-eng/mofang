import { PUZZLES, type PuzzleEntry, type PuzzleFormula } from './puzzleCatalog';

const oll = '顶面定向 · OLL';
const pbl = '两层排列 · PBL';
const source = 'https://cubersden.com/2x2/ortega';
function ortega(id: string, name: string, stage: string, alg: string, description: string): PuzzleFormula {
  return { id, name, stage, alg, description, source };
}
const ORTEGA = {
  id: 'ortega' as const, name: '二阶 Ortega', aliases: '2阶 2×2 2x2 面先法',
  formulas: [
    ortega('sune', 'Sune · 小鱼', oll, "R U R' U R U2 R'", '先直观拼成底面。顶面只有一个角朝上时，对照前侧贴纸分辨小鱼和反小鱼。'),
    ortega('antisune', 'Antisune · 反小鱼', oll, "R U2 R' U' R U' R'", '一个顶角朝上，其余三个角的扭转方向与小鱼相反。按模型对齐再起手。'),
    ortega('h', 'H 型', oll, 'R2 U2 R U2 R2', '四个顶角的顶色都在侧面，两对同色贴纸相对。'),
    ortega('pi', 'Pi 型', oll, "F R U R' U' R U R' U' F'", '顶面没有顶色，侧面只有一对同色贴纸并排。'),
    ortega('u', 'U 型', oll, "F R U R' U' F'", '两个已定向顶角相邻，另外两个角的顶色朝向同一侧。'),
    ortega('t', 'T 型', oll, "R U R' U' R' F R F'", '两个已定向顶角相邻，另外两个角的顶色朝向相反的侧面。'),
    ortega('l', 'L 型', oll, "F R U' R' U' R U R' F'", '两个已定向的角落在顶面对角线上。'),
    ortega('adjacent', '上邻换 · 下层完成', pbl, "R U R' U' R' F R2 U' R' U' R U R' F'", '上下两面已经定向。底层侧色两两相同，顶层只有一侧成对。'),
    ortega('diagonal', '上对换 · 下层完成', pbl, "F R U' R' U' R U R' F' R U R' U' R' F R F'", '底层完成，顶层四个侧面均没有同色对。'),
    ortega('both-adjacent', '上下邻换', pbl, "R2 U' B2 U2 R2 U' R2", '上下两层各有一侧同色对，把两层分别对到示范位置。'),
    ortega('both-diagonal', '上下对换', pbl, 'R2 F2 R2', '上下两层都没有同色对，三次半圈同时处理两层。'),
    ortega('mixed', '上邻换 · 下对换', pbl, "R U' R F2 R' U R'", '顶层有一侧同色对，底层没有。若出现在相反层，先把实物翻面。'),
  ],
};

export type FormulaCollection = PuzzleEntry | typeof ORTEGA;
export const FORMULA_COLLECTIONS: FormulaCollection[] = [ORTEGA, ...PUZZLES];
export const collectionCaseId = (collection: FormulaCollection, formula: PuzzleFormula) => `${collection.id}:${formula.id}`;
export const COLLECTION_CASES = FORMULA_COLLECTIONS.flatMap(collection =>
  collection.formulas.map(formula => ({ id: collectionCaseId(collection, formula), collection, formula })));
