import { getCase } from './index';

interface Example {
  id: string;
  label: string;
  alg?: string;
}
interface Stage {
  name: string;
  cue: string;
  examples: Example[];
}

// The first edge look ignores all four corners. OLL 2's fourth variant joins
// the same outer-front and wide-front triggers used for the line and L.
export const FOUR_LOOK: Record<'oll' | 'pll', Stage[]> = {
  oll: [
    {
      name: '顶棱定向',
      cue: '看顶色棱贴纸，角块可以是任意朝向。一字放横，L 形的两条顶色棱放在前、右。点形可从任一侧起手。十字完成后转到下一步。',
      examples: [
        { id: 'oll-2', label: '点', alg: "F R U R' U' F' f R U R' U' f'" },
        { id: 'oll-44', label: 'L 形' },
        { id: 'oll-45', label: '一字' },
      ],
    },
    {
      name: '顶角定向',
      cue: '保留顶面十字。先数朝上的顶色角，再看其余顶色角贴纸朝向哪一侧，转 U 对齐演示起手。',
      examples: [
        { id: 'oll-21', label: 'H 型' }, { id: 'oll-22', label: 'Pi 型' },
        { id: 'oll-23', label: '车灯' }, { id: 'oll-24', label: '变色龙' },
        { id: 'oll-25', label: '蝴蝶结' }, { id: 'oll-26', label: '反小鱼' },
        { id: 'oll-27', label: '小鱼' },
      ],
    },
  ],
  pll: [
    {
      name: '顶角排列',
      cue: '看同一侧顶行两端的角贴纸。同色的一对称为车灯。一面有车灯时将它放左做 T；四面均无车灯时做 Y；四面都有车灯时直接排棱。',
      examples: [{ id: 'pll-t', label: '相邻换角 · T' }, { id: 'pll-y', label: '对角换角 · Y' }],
    },
    {
      name: '顶棱排列',
      cue: '先转顶层让四角对齐侧面中心，再看棱的目标位置。三棱循环用 Ua 或 Ub，对棱两两互换用 H，相邻棱两两互换用 Z。',
      examples: [
        { id: 'pll-ua', label: 'Ua' }, { id: 'pll-ub', label: 'Ub' },
        { id: 'pll-h', label: 'H' }, { id: 'pll-z', label: 'Z' },
      ],
    },
  ],
};

export function fourLookAlg(example: Example): string {
  return example.alg ?? getCase(example.id)!.algs[0];
}
