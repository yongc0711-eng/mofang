export const FOUR_FORMULAS = [
  {
    id: 'last-edges', name: '最后两组棱', stage: '配棱', aliases: 'L2E 最后两棱 合棱',
    cue: '还剩两组棱没有配好。把它们放在前左和前右，对照起手图摆好同色翼棱，再开始转。',
    alg: "Uw' R U R' F R' F' R Uw",
  },
  {
    id: 'oll-parity', name: 'OLL 特殊 · 单棱翻转', stage: '顶层朝向', aliases: 'OLL parity 单边翻棱 O特 单棱翻色',
    cue: '配棱完成后，如果只差一组棱翻色，把它放在顶层正前方（UF）。做完再检查顶面朝向。',
    alg: "Rw2 B2 U2 Lw U2 Rw' U2 Rw U2 F2 Rw F2 Lw' B2 Rw2",
  },
  {
    id: 'pll-parity', name: 'PLL 特殊 · 对棱互换', stage: '顶层排列', aliases: 'PLL parity 换棱 P特 对边互换',
    cue: '顶面颜色已统一，顶角也已归位。把需要互换的两组相对棱放在顶层的前方和后方（UF、UB）。',
    alg: '2R2 U2 2R2 Uw2 2R2 Uw2 U2',
  },
] as const;

export type FourFormula = typeof FOUR_FORMULAS[number];
