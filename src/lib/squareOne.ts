/** WCA Square-1 notation. Each layer is indexed clockwise as seen from its own face.
 * Slots are 30° wide. A corner permanently joins two neighboring slots.
 * Slash exchanges the right six slots on each ring (the two winding orders are opposite).
 */
export interface SquareState {
  wedges: number[];
  middleFlipped: boolean;
}

export const squareSolved = (): SquareState => ({
  wedges: Array.from({ length: 24 }, (_, i) => i),
  middleFlipped: false,
});

export function squarePiece(wedge: number): number {
  const slot = wedge % 3;
  const first = wedge - slot;
  return wedge < 12 ? first + (slot === 2 ? 2 : 0) : first + (slot === 0 ? 0 : 1);
}

const tuple = /^\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)$/;
export function squareAmounts(move: string): [number, number] {
  const match = tuple.exec(move);
  if (!match) throw new Error(`无效的 Square-1 转法 ${move}`);
  const a = Number(match[1]), b = Number(match[2]);
  if (Math.abs(a) > 6 || Math.abs(b) > 6) throw new Error('上下层转量须在 -6 至 6 之间');
  return [a, b];
}

export function squareSteps(alg: string): string[] {
  const tokens = alg.match(/\([^()]*\)|\/|[^\s]/g) ?? [];
  return tokens.map(token => token === '/' ? token : `(${squareAmounts(token).join(',')})`);
}

export function invertSquareMove(move: string): string {
  if (move === '/') return move;
  const [a, b] = squareAmounts(move);
  return `(${-a},${-b})`;
}

export function squareCanSlice(state: SquareState): boolean {
  return [0, 6, 12, 18].every(i =>
    squarePiece(state.wedges[i]) !== squarePiece(state.wedges[i % 12 === 0 ? i + 11 : i - 1]));
}

export function squareMove(state: SquareState, move: string): SquareState {
  if (move === '/') {
    if (!squareCanSlice(state)) throw new Error('角块挡住了切线，请先转动上层或下层');
    const w = state.wedges;
    return { wedges: [...w.slice(0, 6), ...w.slice(12, 18), ...w.slice(6, 12), ...w.slice(18)], middleFlipped: !state.middleFlipped };
  }
  const [a, b] = squareAmounts(move);
  return { wedges: state.wedges.map((_, i) => {
    const base = i >= 12 ? 12 : 0;
    return state.wedges[base + (i - base - (base ? b : a) + 12) % 12];
  }), middleFlipped: state.middleFlipped };
}
