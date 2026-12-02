import type { PuzzleFormula } from './puzzleCatalog';

const beginner = 'https://speedcubing.org/pages/how-to-solve-a-megaminx';
const fourLook = 'https://www.cubeskills.com/uploads/pdf/tutorials/intermediate-megaminx-techniques.pdf';

function lastLayer(prefix: string, stage: string, cue: string, algs: string[]): PuzzleFormula[] {
  return algs.map((alg, index) => ({
    id: `mega-${prefix}-${index + 1}`, stage,
    name: `${stage} ${String(index + 1).padStart(2, '0')}`,
    alg, description: cue, source: fourLook,
  }));
}

export const MEGAMINX_FORMULAS: PuzzleFormula[] = [
  { id: 'mega-first-corner', stage: '底层', name: '五角星旁插角', alg: "R U R' U'", description: '五条底棱先与侧面中心对色，再将目标角放在右前槽上方，分次插入。', source: beginner },
  { id: 'mega-right-slot', stage: '配对入槽', name: '右侧插棱', alg: "U R U' R' U' F' U F", description: '先匹配工作棱的前侧颜色，再将它送进右侧槽。逐面扩展时可重复使用。', source: beginner },
  { id: 'mega-left-slot', stage: '配对入槽', name: '左侧插棱', alg: "U' L' U L U F U' F'", description: '右侧插棱的左右镜像。留出最后一槽做周转，配好最后一对后再收槽。', source: beginner },
  ...lastLayer('eo', '顶棱朝向', '观察有几条顶棱露出顶色，以及它们在五角星上的间隔；先对齐模型的顶面。', [
    "F R U R' U' F'", "F U R U' R' F'", "F R U2 R2' F R F' U2' F'",
  ]),
  ...lastLayer('co', '顶角朝向', '五条顶棱已经朝上，对照角上的顶色分别朝顶面、左侧还是右侧。', [
    "R U R' U R U R' U2' R U' R'", "F R U2 R' U' R U' R' F'",
    "R U2 R' U R U2 R'", "R U R' U' R' F R U R U' R' F'",
    "R U R' U R U2' R'", "R' U' R U' R' U2 R",
    "R U2 R' U' R U' R'", "R U R' U2 R U2 R'",
    "R U2 R' U' R U R' U' R U' R'", "R U R' U R U' R' U R U2' R'",
    "R U R' U R U R' U' R U2' R'", "R U2 R' U' R U' R2' U' R U' R' U2 R",
    "R U2 R2' U' R2 U' R2' U2 R", "R' U2' R2 U R2' U R2 U2' R'",
    "R U R' U2 R U2' R' U R U2' R'", "R U2 R' U' R U2 R' U2' R U' R'",
  ]),
  ...lastLayer('ep', '顶棱排列', '顶色已经统一。查看五条顶棱的侧色，按模型所示的位置对齐已匹配的棱。', [
    "R2 U2' R2' U' R2 U2' R2'", "R2 U2 R2' U R2 U2 R2'",
    "R U R' F' R U R' U' R' F R2 U' R'",
    "R U R' U R' U' R2 U' R' U R' U R U2'",
    "L R U2 L' U R' L U' R U2 L' U2 R'",
  ]),
  ...lastLayer('cp', '顶角排列', '顶棱已经归位。按两侧的颜色判断每个错位角的目标槽，沿模型所示的方向循环。', [
    "R' BR' R BR R' F' R BR' R' BR F R", "R' F' BR' R BR R' F R BR' R' BR R",
    "BR' R' U L U' R' U L' U' R2 BR", "BR' R2' U L U' R U L' U' R BR",
    "y L' R U2 R' U' R U R' U' R U R' U' R U' R' L y'",
    "R U R' U R' U' R F' R U R' U' R' F R2 U' R2' U R U'",
    "R2 U R' U' y R U R' U' R U R' U' R U R' y' R U' R2'",
    "F R U2 R' U' R U' R' F' R' y' R' U' R U' R' U2 R BR U' y",
    "(R U R' U R' U' R2 U' R' U R' U R U)2",
    "R2 U2 R2' U' R2 U' R2' y' R2' U' R2 U' R2' U2 R2 U' y",
    "R2' U2' R2 U R2' U R2 y R2 U R2' U R2 U2' R2' U y'",
    "R2 U2' R2' U' R2 U2' R' U R' U' R' F R2 U' R' U' R U R' F'",
    "R' U2 R U' R' U2 R U2' R' U' R U2' R' U R U2' R' U R",
    "R2 U2' R2' U' R2 U R2' U' R2 U R2' U' R2 U2' R2'",
    "R2 U2 R2' U R2 U' R2' U R2 U' R2' U R2 U2 R2'",
  ]),
];
