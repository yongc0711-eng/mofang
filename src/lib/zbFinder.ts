import { getSet } from '../data';
import type { AlgCase } from '../types';
import { caseState } from './cases';
import { applyMove, solved, STICKERS, stickerAt, type Face, type State, type Vec } from './cube';

export type ZbSet = 'zbll' | 'zbls';
type PairField = 'cornerAt' | 'bottomFaces' | 'edgeAt' | 'frontFaces';
export type ZbField = 'cornersUp' | 'edgesUp' | PairField | number;
export interface ZbAnswer { field: ZbField; value: string }
interface Hold { c: AlgCase; values: Partial<Record<ZbField, string>> }

export const TOP_CELLS = STICKERS.filter(s => s.face === 'U').map(s => s.id);
export const TOP_CORNERS = TOP_CELLS.filter(id => STICKERS[id].p[0] !== 0 && STICKERS[id].p[2] !== 0);
export const TOP_EDGES = TOP_CELLS.filter(id => Math.abs(STICKERS[id].p[0]) + Math.abs(STICKERS[id].p[2]) === 1);
const sideRow = (face: Face) => STICKERS.filter(s => s.face === face && s.p[1] === 1).map(s => s.id);
const nearCells = [...sideRow('F'), ...sideRow('R'), ...TOP_CORNERS];
const farCells = [...sideRow('L'), ...sideRow('B')];
const colorCells = [...nearCells, ...farCells];
const pairFields = ['cornerAt', 'bottomFaces', 'edgeAt', 'frontFaces', 'edgesUp'] as const;
const bottomSticker = stickerAt([1, -1, 1], [0, -1, 0]);
const frontSticker = stickerAt([1, 0, 1], [0, 0, 1]);

function topMask(state: State, cells: number[]): string {
  return String(cells.reduce((bits, id, i) => STICKERS[state[id]].face === 'U' ? bits | (1 << i) : bits, 0));
}

function slot([x, y, z]: Vec) {
  return (y === 1 ? 'U' : y === -1 ? 'D' : '') + (z === 1 ? 'F' : z === -1 ? 'B' : '') + (x === 1 ? 'R' : x === -1 ? 'L' : '');
}

function pairView(state: State): Hold['values'] {
  const corner = STICKERS[state.indexOf(bottomSticker)];
  const edge = STICKERS[state.indexOf(frontSticker)];
  return {
    cornerAt: slot(corner.p), bottomFaces: corner.face,
    edgeAt: slot(edge.p), frontFaces: edge.face, edgesUp: topMask(state, TOP_EDGES),
  };
}

function topTurns(state: State) {
  return [state, ...([1, 2, 3] as const).map(amount => applyMove(state, { base: 'U', amount }))];
}

const index: Partial<Record<ZbSet, Hold[]>> = {};
function holdsFor(set: ZbSet): Hold[] {
  const cached = index[set];
  if (cached) return cached;
  const holds: Hold[] = [];
  // A U turn of the solved layer before the inverse formula changes its side
  // colors; a U turn after the inverse changes the positions we observe.
  const finalAufs = topTurns(solved());
  for (const c of getSet(set)!.cases) {
    for (const state of topTurns(caseState(c))) {
      if (set === 'zbls') {
        holds.push({ c, values: pairView(state) });
      } else {
        const cornersUp = topMask(state, TOP_CORNERS);
        for (const auf of finalAufs) {
          const values: Hold['values'] = { cornersUp };
          for (const id of colorCells) values[id] = STICKERS[auf[state[id]]].face;
          holds.push({ c, values });
        }
      }
    }
  }
  index[set] = holds;
  return holds;
}

/** Prefer the sticker with the fewest remaining cases for its hardest answer.
 * Count different holds of one case only once, then break ties by hold count. */
function nextSticker(holds: Hold[], cells: number[]): number | undefined {
  let best: { id: number; cases: number; holds: number } | undefined;
  for (const id of cells) {
    const answers = new Map<string, { cases: Set<AlgCase>; holds: number }>();
    for (const hold of holds) {
      const color = hold.values[id]!;
      let bucket = answers.get(color);
      if (!bucket) {
        bucket = { cases: new Set(), holds: 0 };
        answers.set(color, bucket);
      }
      bucket.cases.add(hold.c);
      bucket.holds++;
    }
    if (answers.size < 2) continue;
    const buckets = [...answers.values()];
    const worstCases = Math.max(...buckets.map(b => b.cases.size));
    const worstHolds = Math.max(...buckets.map(b => b.holds));
    if (!best || worstCases < best.cases || (worstCases === best.cases && worstHolds < best.holds)) {
      best = { id, cases: worstCases, holds: worstHolds };
    }
  }
  return best?.id;
}

export function findZb(set: ZbSet, answers: readonly ZbAnswer[]) {
  const holds = holdsFor(set).filter(h => answers.every(a => h.values[a.field] === a.value));
  const cases = [...new Set(holds.map(h => h.c))];
  let field: ZbField | undefined;
  if (cases.length > 1) {
    if (set === 'zbls') {
      field = pairFields.find(f => holds.some(h => h.values[f] !== holds[0].values[f]));
    } else if (!answers.length) {
      field = 'cornersUp';
    } else {
      field = nextSticker(holds, nearCells) ?? nextSticker(holds, farCells);
    }
  }
  const options = field === undefined ? [] : [...new Set(holds.map(h => h.values[field]!))];
  return { cases, field, options };
}
