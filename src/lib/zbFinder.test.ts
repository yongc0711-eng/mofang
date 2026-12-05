import { expect, it } from 'vitest';
import { ZBLL_CASES } from '../data/zbll';
import { ZBLS_CASES } from '../data/zbls';
import { parseAlg } from './alg';
import { applyMoves, invertMoves, normalizeRotation, solved, STICKERS, type State } from './cube';
import { findZb, type ZbAnswer, type ZbSet } from './zbFinder';

const turn = ['', 'U', 'U2', "U'"].map(parseAlg);
const cornerCells = [0, 2, 6, 8];
const edgeCells = [1, 3, 5, 7];
const readMask = (state: State, cells: number[]) => String(cells.reduce((n, id, bit) =>
  n + (STICKERS[state[id]].face === 'U' ? 2 ** bit : 0), 0));

function readColors(state: State): ZbAnswer[] {
  const visible = STICKERS.filter(s => s.p[1] === 1 && (s.face !== 'U' || cornerCells.includes(s.id)));
  return [
    { field: 'cornersUp', value: readMask(state, cornerCells) },
    ...visible.map(s => ({ field: s.id, value: STICKERS[state[s.id]].face })),
  ];
}

// Read pieces as a person would: identify them using their two or three colors,
// then read the direction of the relevant sticker at their current location.
function readPair(state: State): ZbAnswer[] {
  const pieces = new Map<string, typeof STICKERS>();
  for (const sticker of STICKERS) {
    const coords = sticker.p.join(',');
    if (!pieces.has(coords)) pieces.set(coords, []);
    pieces.get(coords)!.push(sticker);
  }
  const block = (colors: string, marked: string) => {
    const piece = [...pieces.values()].find(stickers => stickers.map(s => STICKERS[state[s.id]].face).sort().join('') === colors)!;
    const location = ['U', 'D', 'F', 'B', 'R', 'L'].filter(f => piece.some(s => s.face === f)).join('');
    return { location, direction: piece.find(s => STICKERS[state[s.id]].face === marked)!.face };
  };
  const corner = block('DFR', 'D'), edge = block('FR', 'F');
  return [
    { field: 'cornerAt', value: corner.location }, { field: 'bottomFaces', value: corner.direction },
    { field: 'edgeAt', value: edge.location }, { field: 'frontFaces', value: edge.direction },
    { field: 'edgesUp', value: readMask(state, edgeCells) },
  ];
}

function followQuestions(set: ZbSet, actual: ZbAnswer[]) {
  const answers: ZbAnswer[] = [];
  let result = findZb(set, answers);
  while (result.field !== undefined) {
    const next = actual.find(a => a.field === result.field)!;
    expect(result.options).toContain(next.value);
    expect(answers).not.toContainEqual(next);
    answers.push(next);
    result = findZb(set, answers);
  }
  return result.cases.map(c => c.id);
}

it('全部 472 个 ZBLL 保留原编号，能读出不同起手与收尾 U 调整的实物颜色', () => {
  for (const [i, c] of ZBLL_CASES.entries()) {
    const inverse = invertMoves(parseAlg(c.algs[0]));
    for (let u = 0; u < 4; u++) {
      const state = normalizeRotation(applyMoves(solved(), [...turn[(i + u) % 4], ...inverse, ...turn[u]]));
      expect(findZb('zbll', readColors(state)).cases.map(c => c.id), c.id).toEqual([c.id]);
    }
  }
});

it('全部 302 个 ZBLS 可在四种顶层位置认出最后一对，允许其他顶角和顶棱排列变化', () => {
  for (const [i, c] of ZBLS_CASES.entries()) {
    const scrambledTop = invertMoves(parseAlg(ZBLL_CASES[(i * 13) % ZBLL_CASES.length].algs[0]));
    const start = applyMoves(normalizeRotation(applyMoves(solved(), scrambledTop)), invertMoves(parseAlg(c.algs[0])));
    for (const u of turn) {
      expect(findZb('zbls', readPair(applyMoves(start, u))).cases.map(c => c.id), c.id).toEqual([c.id]);
    }
  }
});

it('按引导逐步消歧，含对称 H、角棱均在槽内及不能出自同一持方的输入', () => {
  for (const set of ['zbll', 'zbls'] as const) {
    const pool = set === 'zbll' ? ZBLL_CASES : ZBLS_CASES;
    for (const group of new Set(pool.map(c => c.group))) {
      const c = pool.find(c => c.group === group)!;
      const state = normalizeRotation(applyMoves(solved(), [...invertMoves(parseAlg(c.algs[0])), ...turn[3]]));
      expect(followQuestions(set, set === 'zbll' ? readColors(state) : readPair(state))).toEqual([c.id]);
    }
  }
  for (const mask of ['7', '15']) expect(findZb('zbll', [{ field: 'cornersUp', value: mask }]).cases).toEqual([]);
  expect(findZb('zbls', [{ field: 'cornerAt', value: 'DFR' }, { field: 'bottomFaces', value: 'U' }]).cases).toEqual([]);
});
