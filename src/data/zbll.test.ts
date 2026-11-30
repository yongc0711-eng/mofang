import { describe, expect, it } from 'vitest';
import { algSolvesCase, caseFingerprint, displayColors, lintCase } from '../lib/cases';
import { STICKERS } from '../lib/cube';
import { type AlgCase } from '../types';
import { OLL_CASES } from './oll';
import { ZBLL_CASES } from './zbll';

// 编号取自 SpeedCubeDB 七个分组的 setup，例如 https://speedcubedb.com/a/3x3/ZBLLT/ 。
// 对参考 setup 先转正六个中心，再取逆作为定义公式计算 caseFingerprint。
// 每组按编号 1..N 用换行连接指纹后取 SHA-256，固定编号对应的局面，同时允许替换手法与 AUF。
const families = [
  ['T', 'T', 72, 24, '4c56730daf9c95dad6dc1e917b69d6cb314318ae3550858276d8c6e7ef75308d'],
  ['U', 'U', 72, 23, 'c9f645822dfe7326995618092cc4f6b47fcded909c69c10456dcdde169603ab5'],
  ['L', 'L', 72, 25, 'a89b86067ff298d7b39a3f3c3142e9c89820b06f057700872ff752e7784052d3'],
  ['Pi', 'Pi', 72, 22, 'af7617e02eb386eb1222b8bc08ce0ef73719a3f92adb84e9b64c920cd0709315'],
  ['Sune', 'S', 72, 27, '714806e4fed9d974aa6161320fca1fad7a9c06a0c3284a248ca76abeb90cf880'],
  ['Antisune', 'AS', 72, 26, '3b374c0369e5c00e6d8ef7b3007ec50d0775aaa70ac766a64156a2eb3b2d1e5e'],
  ['H', 'H', 40, 21, 'c57ae55bf21032200ce0f4b9f1bde8cbcfa3cbae4f19a4417d20b369f82daf23'],
] as const;

describe('ZBLL 收录范围与独立编号', () => {
  it('共收录 472 个非 PLL 情形', () => {
    expect(ZBLL_CASES).toHaveLength(472);
  });

  for (const [group, prefix, count, oll, referenceHash] of families) {
    it(`${group} 组的编号、角朝向与完整顶层排列匹配`, async () => {
      const byId = new Map(ZBLL_CASES.filter((c) => c.group === group).map((c) => [c.id, c]));
      const orient = OLL_CASES.find((c) => c.id === `oll-${oll}`)!.algs[0];
      expect(byId.size).toBe(count);
      const fingerprints: string[] = [];
      for (let n = 1; n <= count; n++) {
        const id = `zbll-${prefix.toLowerCase()}-${n}`;
        const c = byId.get(id)!;
        expect(c, id).toBeDefined();
        expect(c.name, id).toBe(`ZBLL ${prefix} ${n}`);
        expect(algSolvesCase({ ...c, set: 'oll' }, orient), id).toBe(true);
        fingerprints.push(caseFingerprint(c));
      }
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(fingerprints.join('\n')));
      const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
      expect(hash).toBe(referenceHash);
    });
  }
});

describe('ZBLL 图解和复原判定', () => {
  const sune = "R U R' U R U2 R'";
  const ua = "R U' R U R U R U' R' U' R2";
  const example: AlgCase = { set: 'zbll', id: 'test', name: 'test', group: 'Sune', algs: [`${sune} ${ua}`] };

  it('图解显示顶面及四个侧面的顶行', () => {
    expect(displayColors(example).map((color) => color !== null)).toEqual(STICKERS.map((s) => s.p[1] === 1));
  });

  it('仅复原角块仍需解决棱排列，公式前后允许 AUF', () => {
    expect(algSolvesCase({ ...example, set: 'coll' }, sune)).toBe(true);
    expect(algSolvesCase(example, sune)).toBe(false);
    expect(algSolvesCase(example, `U' ${example.algs[0]} U2`)).toBe(true);
  });

  it('起手必须保留前两层、完成顶棱朝向且仍有未定向的顶角', () => {
    expect(lintCase(example)).toEqual([]);
    expect(lintCase({ ...example, algs: ['R'] })).toContain('定义公式破坏了本该保持不动的块');
    expect(lintCase({ ...example, algs: ["F R U R' U' F'"] })).toContain('ZBLL 起手必须已定向四条顶棱');
    expect(lintCase({ ...example, algs: [ua] })).toContain('顶角已全部定向的情形归入 PLL');
  });
});
