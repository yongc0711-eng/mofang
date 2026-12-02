import type { PuzzleFormula } from './puzzleCatalog';

const notation = 'https://www.worldcubeassociation.org/regulations/#12g';
const flipMethod = 'https://www.stefan-pochmann.info/spocc/speedsolving/clock/';
const cornerMethod = 'https://thejokerhouse.com/en/module/jhcubo/page?b=rubiks-cube&s=rubiks-clock';

// The pin orders follow the references; the hour values are our worked examples.
const faceCross = 'D2+ R4- U3+ L2+ ALL3+';
const reverseCross = 'D1+ R1+ U2- L2+';
const matchFourCorners = 'D1+ R1+ DR1- D3- L3- DL3+ U2+ R2+ UR2- U1+ L1+ UL1- ALL4-';

const pinGroups: [string, string, string, string][] = [
  ['ul', '左上单销', 'UL2+', '抬起左上销，顺时针两格。正面左上四盘一起转，背面的右上角向反方向转。'],
  ['ur', '右上单销', 'UR3-', '抬起右上销，逆时针三格。正面右上四盘联动。'],
  ['dl', '左下单销', 'DL4+', '抬起左下销，顺时针四格。观察左边、下边与中央的指针。'],
  ['dr', '右下单销', 'DR2-', '抬起右下销，逆时针两格。联动区覆盖右下四盘。'],
  ['u', '上排双销', 'U2+', '抬起上排两销，顺时针两格。上、中两排同步转动，下排静止。'],
  ['r', '右列双销', 'R3+', '抬起右列两销，顺时针三格。右、中两列一起转动。'],
  ['d', '下排双销', 'D1-', '抬起下排两销，逆时针一格。上边中盘可以用作对齐参照。'],
  ['l', '左列双销', 'L4-', '抬起左列两销，逆时针四格。右列保持当前位置。'],
  ['all', '四销全盘', 'ALL3+', '抬起四销。九盘已对齐在九点，此例顺时针三格回到十二点。'],
  ['flip', '翻面换手', 'U1+ y2 R2-', '保持十二点朝上，沿竖轴翻面。翻面后按眼前的左右选销，再拨右边两销对应的轮。'],
];

const cornerCases: [string, string, string][] = [
  ['ul', '左上', 'ALL1+ D1- R1- DR1+'],
  ['ur', '右上', 'ALL1+ D1- L1- DL1+'],
  ['dl', '左下', 'ALL1+ U1- R1- UR1+'],
  ['dr', '右下', 'ALL1+ U1- L1- UL1+'],
];

export const CLOCK_FORMULAS: PuzzleFormula[] = [
  ...pinGroups.map(([id, name, alg, description]) => ({
    id: 'clock-' + id, name, alg, description, stage: '销位与读谱', source: notation,
  })),
  ...cornerCases.map(([id, corner, alg]) => ({
    id: 'clock-corner-' + id, name: corner + '角单独调时', alg, stage: '角盘校正',
    description: `当只剩${corner}角差一格，先全盘顺转一格，再对其余八盘抵消一格。实物也可以在第二拨压下${corner}销、抬起另三销，逆转一格。`,
    source: cornerMethod,
  })),
  {
    id: 'clock-front-cross', name: '第一面十字对时', stage: '翻面法', alg: faceCross, source: flipMethod,
    description: '上、左、下、右依次选边盘作为参照。抬起对边双销，把中心调到参照时刻；四边和中心对齐后，用 ALL 转到十二点。格数取决于当前盘面。',
  },
  {
    id: 'clock-second-cross', name: '背面十字与四角收尾', stage: '翻面法',
    alg: reverseCross + ' ' + matchFourCorners, source: flipMethod,
    description: '从另一面十字已归十二点的局面开始。先对齐眼前的十字，再分别保留左上、右上、左下、右下角，让其余八盘转到该角时刻。最后全盘调到十二点。',
  },
  {
    id: 'clock-flip-solve', name: '双面完整复原实例', stage: '翻面法',
    alg: faceCross + ' y2 ' + reverseCross + ' ' + matchFourCorners, source: flipMethod,
    description: '先归第一面十字，再翻面归第二面十字与四角。演示按 WCA 记号拆开三销动作；实物上压住要保留的角销，另三销抬起即可一次拨完。',
  },
  {
    id: 'clock-seven-simul', name: '7-Simul 双手不翻面', stage: '竞速双拨',
    alg: 'dl(2-,3+) R(1+,4-) DR(3+,2+) \\(2+,1-) UL(4-,2+) L(3+,1-) ur(1+,2-)',
    description: '按 Tommy Cherry 的七组销位练习双手同时拨轮。括号内依次是左、右手格数，小写角表示只压下该销，反斜线表示左上和右下抬起。第一组左手拨左下轮，第三组右手拨右下轮。此例格数对应演示起手。',
    source: 'https://www.youtube.com/watch?v=ZX5ssGWUGb4',
  },
];
