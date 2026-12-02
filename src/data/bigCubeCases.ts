import type { PuzzleFormula } from './puzzleCatalog';

const reduction = 'https://www.cubeskills.com/uploads/pdf/tutorials/beginners-method-for-solving-the-5x5-cube.pdf';
const lastCenters = 'https://sarah.cubing.net/5x5x5/l2c';
const lastEdges = 'https://sarah.cubing.net/5x5x5/l2e';
const largeCube = 'https://speedcubing.org/pages/6x6x6-1';

// 按 Sarah Strong 图表中的非空情形排序。r2 在原表的 L2E 第四例指单内层。
const l2c = [
  "Rw U2 Rw' U' Rw U' Rw'", "Rw U M' U2 M U Rw'", "Rw U Rw'",
  "Rw U Rw' U' Rw U' Rw'", "Rw U' Rw' U' Rw U' Rw'", "Rw U2 Rw' U Rw U2 Rw'",
  "Rw U' Rw'", "Rw U' Rw' U Rw U Rw'", "Rw U Rw' U Rw U Rw'", "Rw U2 Rw' U' Rw U2 Rw'",
  "Rw U M' U2 M U' Rw'", "Rw U' Rw' U2 Rw U' Rw'", "Rw U2 Rw'", "Rw U Rw' U' Rw U2 Rw'",
  "Rw U' Rw' U Rw U2 Rw'", "Rw U' Rw' U Rw U' Rw'", "Rw U Rw' U' Rw U Rw'", "M' U2 M U Rw U2 Rw'",
];
const l2e = [
  "Rw' U' R' U R' F R F' Rw", "Lw U' R' U R' F R F' Lw'", "x' M' U' R' U R' F R F' M x",
  "Rw2 F2 U2 2R2 U2 F2 Rw2", "Rw U2 Rw U2 Rw' U2 Rw U2 Lw' U2 Rw U2 Rw' U2 x' Rw' U2 Rw' U2 M'",
  "Rw U2 Rw U2 Rw' U2 Rw U2 Lw' U2 Lw F2 Rw' F2 Rw' U2 Rw'",
  "Lw' U2 Lw' U2 F2 Lw' F2 Rw U2 Rw' U2 Lw2", "Lw2 F2 U2 Lw' U2 Lw2 F2 Lw' U2 Lw2 U2 F2 Lw'",
  "Rw2 F2 U2 Lw' U2 Lw2 F2 Lw' U2 Rw2 U2 F2 Rw", "Rw' U2 Rw2 U2 Rw U2 Rw' U2 Rw U2 Rw2 U2 Rw'",
  "Rw U2 Rw2 U2 Rw' U2 Rw U2 Rw' U2 Rw2 U2 Rw", "Rw' U2 Rw' U2 B2 Rw' B2 Rw' F2 Lw2 F2 Rw U2 Rw2",
];

// 同一翼轨的左右切片同步替换，可在更大阶数上隔离指定的一对翼棱。
const flipWings = (r: string, l: string) => `${r}2 B2 U2 ${l} U2 ${r}' U2 ${r} U2 F2 ${r} F2 ${l}' B2 ${r}2`;

export function bigCubeFormulas(size: 5 | 6 | 7): PuzzleFormula[] {
  const entry = (id: string, stage: string, name: string, alg: string, description: string, source: string): PuzzleFormula => ({
    id: `cube${size}-${id}`, name, stage, alg, description, source,
  });
  const flip = "R U R' F R' F' R";
  const formulas = [
    entry('center-bar', '拼中心', '中心条送入正面', "Rw U Rw'", '先在顶面做一条中心色条。在正面留出接收位置，借宽层送入再还原该层。', lastCenters),
    entry('insert', '配棱', '同向插入工作层', "R U' R'", '从顶前棱送到前右工作区，目标棱的朝向保持。', reduction),
    entry('insert-flip', '配棱', '翻向插入工作层', "F R' F' R", '从顶前棱送到前右工作区，同时改变其朝向。', reduction),
    entry('flip', '配棱', '翻转前右棱', flip, '将前右工作位的棱翻向，供下一组翼棱接入。留意顶层周转位。', reduction),
    entry('slice-flip', '配棱', '外翼切、翻、回切', `Uw' ${flip} Uw`, '把待配对的翼棱对到同一工作层，切出、翻棱，再把中心切回。', reduction),
  ];
  if (size === 5) {
    // 基础条插入与 L2C 03 是同一手法，在正式情形表中保留一份。
    formulas.shift();
    l2c.forEach((alg, i) => formulas.push(entry(`l2c-${i + 1}`, '最后两中心 · L2C', `末两中心 ${i + 1}`, alg,
      '正面已有 2×3 中心块。比较正面最后一列及顶面同色中心的位置，再对照起手模型。', lastCenters)));
    l2e.forEach((alg, i) => formulas.push(entry(`l2e-${i + 1}`, '最后两棱 · L2E', `末两棱 ${i + 1}`, alg,
      i === 4 || i === 5 ? '十一组棱已配好。最后一组的翼棱方向与中棱不一致，按起手模型定位这一组棱。'
        : '其余棱组已配好。观察两组未配棱的中棱颜色和两侧翼棱，按模型的握持方向开始。', lastEdges)));
  } else {
    formulas.push(
      entry('center-cycle', '拼中心', '跨轨中心三循环', "2R U' 3L' U 2R' U' 3L U",
        '用第二层和第三层的交点定位错色中心；一次循环三个位置，各切片依次归位。', largeCube),
      entry('inner-pair', '配棱', '内翼切、翻、回切', `3Uw' ${flip} 3Uw`,
        '已经配好的外翼跟随宽层一起移动，用较深的工作层接入内翼，再切回中心。', reduction),
      entry('inner-parity', '翼棱特殊', '内翼单独翻向', flipWings('3R', '3L'),
        '前上棱靠近中线的两个翼块互为错色。只转第三单层，保留另一轨翼棱的配对关系。', largeCube),
      entry('both-tracks', '翼棱特殊', size === 6 ? '整组棱翻向 · OLL 特殊' : '两轨翼棱同时翻向', flipWings('3Rw', '3Lw'),
        size === 6 ? '一整组四块棱呈反向。以三层宽转同时修正两条翼轨，再按三阶完成顶层。'
          : '中心棱作为参照，内外两轨的翼块同时反向。以三层宽转一起修复两轨。', largeCube),
    );
  }
  formulas.push(entry('wing-parity', '翼棱特殊', size === 5 ? '末棱两翼翻向' : '外翼单独翻向', flipWings('2R', '2L'),
    '将错色翼棱放在前上方。只转第二单层来修正外翼，较内侧的棱轨仍可作为配色参照。', largeCube));
  if (size === 6) {
    formulas.push(entry('pll-parity', '顶层排列', '两组对棱互换 · PLL 特殊',
      '3Rw2 R2 U2 3Rw2 R2 3Uw2 3Rw2 R2 3Uw2 U2',
      '六个中心和十二组棱均已配好，将互换的对棱置于顶前与顶后。整组换棱后顶角也归位。', largeCube));
  }
  return formulas;
}
