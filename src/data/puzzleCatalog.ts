import { CLOCK_FORMULAS } from './clockFormulas';
import { MEGAMINX_FORMULAS } from './megaminxCases';
import { SQUARE1_FORMULAS } from './square1Cases';
import { bigCubeFormulas } from './bigCubeCases';
import { PYRAMINX_L4E } from './pyraminxCases';

export type PuzzleId = '5x5x5' | '6x6x6' | '7x7x7' | 'pyraminx' | 'skewb' | 'megaminx' | 'square1' | 'clock';
export type PuzzleType = 2 | 3 | 4 | PuzzleId;
export interface PuzzleFormula {
  id: string;
  name: string;
  stage: string;
  alg: string;
  setupAlg?: string;
  description: string;
  source: string;
}
export interface PuzzleEntry {
  id: PuzzleId;
  name: string;
  aliases: string;
  formulas: PuzzleFormula[];
}

const pyraminxBeginner = 'https://www.gancube.cn/en/gancube-tutorials-pyraminx/';
const l3e = 'https://cubingapp.com/algorithms/Pyraminx-Last-Layer';
const skewb = 'https://sarah.cubing.net/skewb/my-method';
const skewbFCN = 'https://cubingpro.com/skewb/sarah_beginner.html';
// Sarah 的短手法转写为本模型的固定角记号，第一层朝上，y 后补回观察方向。
const sledge = "R' B R B'";
const hedge = "B R' B' R";
const PYRAMINX: PuzzleFormula[] = [
  { id: 'pyra-tip', name: '尖角对色', stage: '尖角', alg: 'u', description: '只转最上端的小尖。先让它的三面与下方中心相配，再以相同办法处理另外三个尖角。', source: pyraminxBeginner },
  { id: 'pyra-right', name: '右插底棱', stage: '首层', alg: "R U' R'", description: '首层的三个中心先同色。目标棱位于右侧时，将它送入底层对应位置。', source: pyraminxBeginner },
  { id: 'pyra-left', name: '左插底棱', stage: '首层', alg: "L' U L", description: '与右插镜像，从左侧把目标棱送入底层。核对该棱的两个侧色。', source: pyraminxBeginner },
  { id: 'pyra-sune', name: '三棱循环 · Sune', stage: '末三棱 · L3E', alg: "R U R' U R U R'", description: '底层完成后，顶端三棱的朝向正确。对照两侧颜色判断循环方向。', source: l3e },
  { id: 'pyra-antisune', name: '反向三棱循环 · Antisune', stage: '末三棱 · L3E', alg: "R U' R' U' R U' R'", description: '顶端三棱朝向正确，排列与 Sune 的循环方向相反。', source: l3e },
  { id: 'pyra-two-flip', name: '两棱原地翻色', stage: '末三棱 · L3E', alg: "L R' L' R U' R U R'", description: '三个棱的位置都正确，其中两条棱需要在原位翻色。', source: l3e },
  { id: 'pyra-right-cycle', name: '带翻色三循环 · 右起手', stage: '末三棱 · L3E', alg: "R' U' L' U L R", description: '有两条棱翻色，同时要移动三条棱。先在实物上找到模型里朝向正确的棱。', source: l3e },
  { id: 'pyra-left-cycle', name: '带翻色三循环 · 左起手', stage: '末三棱 · L3E', alg: "L U R U' R' L'", description: '带翻色三循环的另一方向。比较已定向棱两侧的颜色，再做左手起手。', source: l3e },
];

const SKEWB: PuzzleFormula[] = [
  { id: 'skewb-sledge', name: '四角转向 · Sledge', stage: '末层角', alg: sledge, description: '先用中心与四个角做好第一面。本例将这面朝上，四步处理另一面的角朝向。', source: skewb },
  { id: 'skewb-hedge', name: '四角转向 · Hedge', stage: '末层角', alg: hedge, description: '观察错色角露在哪一侧，以 Sledge 的反向手法处理对应视角。', source: skewb },
  { id: 'skewb-two-corners', name: '两角转向', stage: '末层角', alg: `${sledge} y ${sledge} y'`, description: '两角已朝向正确。用两组短手法，中间换一次观察面。', source: skewb },
  { id: 'skewb-center-cycle', name: '三中心循环', stage: '中心排列', alg: `${sledge} y2 ${sledge} y2`, description: '角块都归位后，观察三个不同色的中心。两次短手法间转体半圈完成三循环。', source: skewb },
  { id: 'skewb-center-cycle-inverse', name: '三中心反循环', stage: '中心排列', alg: `y2 ${hedge} y2 ${hedge}`, description: '三个中心的归位方向与上一情形相反。用相反方向的手法还原。', source: skewb },
  { id: 'skewb-z', name: 'Z 型中心双换', stage: '中心排列', alg: "R L' U' L U L R L' R", description: '四个中心分成两对交换。与 H 型区分时，检查每个中心的目标面是相邻还是相对。', source: skewbFCN },
  { id: 'skewb-h', name: 'H 型中心双换', stage: '中心排列', alg: "L R' U R' L' U R' U", description: '两组相对的中心互换，两个中心和全部角均已归位。', source: skewbFCN },
];

export const PUZZLES: PuzzleEntry[] = [
  { id: '5x5x5', name: '五阶', aliases: '5阶 5x5 5×5 5x5x5 降阶', formulas: bigCubeFormulas(5) },
  { id: '6x6x6', name: '六阶', aliases: '6阶 6x6 6×6 6x6x6 降阶', formulas: bigCubeFormulas(6) },
  { id: '7x7x7', name: '七阶', aliases: '7阶 7x7 7×7 7x7x7 降阶', formulas: bigCubeFormulas(7) },
  { id: 'pyraminx', name: '金字塔', aliases: 'Pyraminx 金字塔魔方 三角魔方', formulas: [...PYRAMINX, ...PYRAMINX_L4E] },
  { id: 'skewb', name: '斜转', aliases: 'Skewb 斜转魔方 斜方', formulas: SKEWB },
  { id: 'megaminx', name: '五魔方', aliases: 'Megaminx 五魔 十二面体', formulas: MEGAMINX_FORMULAS },
  { id: 'square1', name: 'Square-1', aliases: 'SQ1 SQ-1 Square1 Square One 方形一号 扇形魔方', formulas: SQUARE1_FORMULAS },
  { id: 'clock', name: '魔表', aliases: 'Clock Rubik Clock 魔钟', formulas: CLOCK_FORMULAS },
];

export const PUZZLE_CHOICES: ReadonlyArray<{ id: PuzzleType; name: string }> = [
  { id: 2, name: '二阶' }, { id: 3, name: '三阶' }, { id: 4, name: '四阶' },
  ...PUZZLES.map(({ id, name }) => ({ id, name })),
];
