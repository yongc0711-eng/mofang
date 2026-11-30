import { describe, expect, it } from 'vitest';
import type { AlgCase } from '../types';
import { algSolvesCase, caseFingerprint, caseState, displayColors, lintCase } from '../lib/cases';
import { STICKERS } from '../lib/cube';
import { F2L_CASES } from './f2l';
import { ZBLS_CASES } from './zbls';

// 对照 ZBTrain 的 zblsScrambles，每个编号的全部参考打乱都得到相同的指纹。
// https://github.com/loltreeman/ZBTrain/blob/68a17622614e96face0bc5db1d43737893df466f/scripts/zblsData.js
// 对参考打乱的结果仅保留 F2L、顶面中心和四条顶棱的顶色；取四种 U 观察下最小的颜色串。
// 按组号、组内编号升序连接 302 段（用换行分隔），摘要固定编号与局面的对应关系。
const referenceHash = '28769ce1f4a0a0dff32c56cf4f5e857a96f3c6664faacd2884e2fc882c92752a';

describe('ZBLS 的分组与局面', () => {
  it('每个编号匹配参考打乱，分组对应站内同号的标准 F2L', async () => {
    expect(ZBLS_CASES).toHaveLength(302);
    const byId = new Map(ZBLS_CASES.map(c => [c.id, c]));
    const fingerprints: string[] = [];
    for (let family = 1; family <= 41; family++) {
      const f2l = F2L_CASES.find(c => c.id === `f2l-${family}`)!;
      const pair = caseFingerprint(f2l);
      // 前 36 组由顶层中的角或棱固定观察方向；末五组角棱均在槽内，有旋转对称。
      const count = family <= 36 ? 8 : [2, 4, 4, 2, 2][family - 37];
      for (let number = 1; number <= count; number++) {
        const id = `zbls-${family}-${number}`;
        const c = byId.get(id)!;
        expect(c, id).toBeDefined();
        expect(c.name, id).toBe(`ZBLS ${family}-${number}`);
        expect(c.group, id).toBe(`F2L ${family}`);
        expect(caseFingerprint({ ...c, set: 'f2l' }), id).toBe(pair);
        fingerprints.push(caseFingerprint(c));
      }
    }
    expect(new Set(fingerprints).size).toBe(302);
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(fingerprints.join('\n')));
    expect(Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')).toBe(referenceHash);
  });
});

describe('ZBLS 只要求还原前两层和定向四条顶棱', () => {
  const insert = "U R U' R'";
  const example: AlgCase = { id: 'example', name: 'example', set: 'zbls', group: 'F2L 1', algs: [insert] };
  const flipEdges = "F R U R' U' F'";
  const sune = "R U R' U R U2 R'";
  const ua = "R U' R U R U R U' R' U' R2";

  it('完整显示 FR 对及前两层，顶层可见色只来自顶棱及中心', () => {
    const state = caseState(example);
    const expected = state.map(id => {
      const { face, p } = STICKERS[id];
      if (p[1] < 1) return face;
      return face === 'U' && p.filter(Boolean).length < 3 ? face : null;
    });
    expect(displayColors(example)).toEqual(expected);
  });

  it('拒绝仅插好最后一对，或只完成顶棱朝向的公式', () => {
    const insertOnly = `${insert} ${flipEdges}`;
    expect(algSolvesCase({ ...example, set: 'f2l' }, insertOnly)).toBe(true);
    expect(algSolvesCase(example, insertOnly)).toBe(false);
    expect(algSolvesCase(example, `${insert} D`)).toBe(false);
    expect(algSolvesCase(example, `U ${insert}`)).toBe(false);
  });

  it('允许留下顶角朝向、顶棱排列及末尾 U 调整', () => {
    expect(algSolvesCase(example, `${insert} ${ua} ${sune} U'`)).toBe(true);
  });

  it('起手保留底十字和三个已完成的槽，并排除已完成的右前槽', () => {
    expect(lintCase(example)).toEqual([]);
    expect(lintCase({ ...example, algs: ['D'] })).toContain('定义公式破坏了本该保持不动的块');
    expect(lintCase({ ...example, algs: [flipEdges] })).toContain('ZBLS 起手的右前槽已经还原');
  });
});
