import { OLL_CASES } from '../data/oll';
import type { AlgCase } from '../types';
import { caseState } from './cases';
import { applyMove, STICKERS, type State } from './cube';

// Each side's stickers are ordered left to right when facing that side.
export const OLL_SIDES = ['F', 'R', 'L', 'B'] as const;
export type OllSide = (typeof OLL_SIDES)[number];
export type OllObservation = { bars: number } | { side: OllSide; row: number };
export const OLL_CENTER = 1 << 4;
const topCells = STICKERS.filter(s => s.face === 'U');
const sideCells = (side: OllSide) => STICKERS.filter(s => s.face === side && s.p[1] === 1);
const rows = { F: sideCells('F'), R: sideCells('R'), L: sideCells('L'), B: sideCells('B') };

export function ollPattern(state: State) {
  const mask = (cells: typeof topCells) => cells.reduce((bits, cell, i) =>
    STICKERS[state[cell.id]].face === 'U' ? bits | (1 << i) : bits, 0);
  const sides = { F: mask(rows.F), R: mask(rows.R), L: mask(rows.L), B: mask(rows.B) };
  return { top: mask(topCells), sides, bars: OLL_SIDES.filter(side => sides[side] === 7).length };
}

type Hold = ReturnType<typeof ollPattern> & { c: AlgCase };
let holds: Hold[] | undefined;
function ollHolds(): Hold[] {
  return holds ??= OLL_CASES.flatMap(c => {
    const start = caseState(c);
    return [start, ...([1, 2, 3] as const).map(amount => applyMove(start, { base: 'U', amount }))]
      .map(state => ({ c, ...ollPattern(state) }));
  });
}

export function findOll(top: number, observations: readonly OllObservation[]) {
  const matches = ollHolds().filter(hold => hold.top === top && observations.every(obs =>
    'bars' in obs ? hold.bars === obs.bars : hold.sides[obs.side] === obs.row));
  const cases = [...new Set(matches.map(hold => hold.c))];
  const barOptions = [...new Set(matches.map(hold => hold.bars))].sort((a, b) => a - b);
  // Prefer the face with the fewest possible remaining cases in its worst branch.
  let nextSide: { side: OllSide; options: number[]; worst: number } | undefined;
  if (cases.length > 1) {
    for (const side of OLL_SIDES) {
      const byRow = new Map<number, Set<AlgCase>>();
      for (const hold of matches) {
        const row = hold.sides[side];
        const group = byRow.get(row) ?? new Set();
        group.add(hold.c);
        byRow.set(row, group);
      }
      const worst = Math.max(...Array.from(byRow.values(), group => group.size));
      if (byRow.size > 1 && (!nextSide || worst < nextSide.worst)) {
        nextSide = { side, options: [...byRow.keys()].sort((a, b) => a - b), worst };
      }
    }
  }
  return { cases, barOptions, nextSide };
}
