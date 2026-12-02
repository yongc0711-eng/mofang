/** Each fixed face is indexed from its own printed 12, left to right. */
export type ClockSide = 0 | 1;
export type ClockCorner = 0 | 1 | 2 | 3; // UL, UR, DL, DR in the current view
export const clockCorners: readonly ClockCorner[] = [0, 1, 2, 3];
export const clockCornerNames = ['左上', '右上', '左下', '右下'] as const;
export interface ClockState {
  dials: [number[], number[]];
  side: ClockSide;
  pins: number; // four up-pin bits, relative to the visible face
}

export function solvedClock(side: ClockSide = 0): ClockState {
  return { dials: [Array(9).fill(0), Array(9).fill(0)], side, pins: 0 };
}
export const clockIsSolved = (state: ClockState) => state.dials.every(face => face.every(hour => hour === 0));
const opposite = (side: ClockSide): ClockSide => side === 0 ? 1 : 0;
const hourMod = (n: number) => ((n % 12) + 12) % 12;
const mirrorPins = (mask: number) => ((mask & 5) << 1) | ((mask & 10) >> 1);
const blocks = [[0, 1, 3, 4], [1, 2, 4, 5], [3, 4, 6, 7], [4, 5, 7, 8]];
const oppositeCorners = [2, 0, 8, 6];

export const flipClock = (state: ClockState): ClockState => ({
  ...state, side: opposite(state.side), pins: mirrorPins(15 ^ state.pins),
});
export const toggleClockPin = (state: ClockState, corner: ClockCorner): ClockState => ({
  ...state, pins: state.pins ^ (1 << corner),
});

/** Wheels next to equally raised pins share one drive. Down pins drive the
 * opposite face; the four corner axles always pass through to both faces. */
export function turnClockWheel(state: ClockState, wheel: ClockCorner, amount: number): ClockState {
  const direct = Boolean(state.pins & (1 << wheel));
  const drive = direct ? state.side : opposite(state.side);
  const mask = direct ? state.pins : mirrorPins(15 ^ state.pins);
  const turn = direct ? amount : -amount;
  const dials: ClockState['dials'] = [[...state.dials[0]], [...state.dials[1]]];
  const linked = new Set<number>();
  for (const corner of clockCorners) {
    if (!(mask & (1 << corner))) continue;
    for (const index of blocks[corner]) linked.add(index);
    const other = oppositeCorners[corner];
    dials[opposite(drive)][other] = hourMod(dials[opposite(drive)][other] - turn);
  }
  for (const index of linked) dials[drive][index] = hourMod(dials[drive][index] + turn);
  return { ...state, dials };
}

const notationMasks: Record<string, number> = { UL: 1, UR: 2, DL: 4, DR: 8, U: 3, R: 10, D: 12, L: 5, ALL: 15 };
const simulMasks: Record<string, number> = { ...notationMasks, ul: 14, ur: 13, dl: 11, dr: 7, '/': 6, '\\': 9 };
// Simul notation gives the left hand first. With these pin settings the
// left hand operates a raised-pin wheel; otherwise it drives the back.
const leftUp = new Set(['DL', 'UL', 'U', 'L', 'ur', 'dr', '\\']);
type ClockMove = { type: 'flip'; text: string } | {
  type: 'turn'; text: string; pins: number; amount: number; downAmount?: number;
};
const signedTurn = (turn: string) => Number(turn[0]) * (turn[1] === '+' ? 1 : -1);
export function parseClockAlg(alg: string): ClockMove[] {
  if (!alg.trim()) return [];
  return alg.trim().split(/\s+/).map(text => {
    if (text === 'y2') return { type: 'flip', text };
    const simul = /^(UL|UR|DL|DR|ul|ur|dl|dr|U|R|D|L|\/|\\)\(([0-6][+-]),([0-6][+-])\)$/.exec(text);
    if (simul) {
      const upFirst = leftUp.has(simul[1]);
      return {
        type: 'turn', text, pins: simulMasks[simul[1]],
        amount: signedTurn(simul[upFirst ? 2 : 3]), downAmount: signedTurn(simul[upFirst ? 3 : 2]),
      };
    }
    const match = /^(UL|UR|DL|DR|U|R|D|L|ALL)([0-6][+-])$/.exec(text);
    if (!match) throw new Error(`无效的魔表记号 ${text}`);
    return { type: 'turn', text, pins: notationMasks[match[1]], amount: signedTurn(match[2]) };
  });
}

export function applyClockMove(state: ClockState, move: ClockMove, inverse = false): ClockState {
  // In official notation all pins are down after a turn or a y2.
  if (move.type === 'flip') return { ...flipClock(state), pins: 0 };
  const wheel = clockCorners.find(corner => move.pins & (1 << corner))!;
  const sign = inverse ? -1 : 1;
  let result = turnClockWheel({ ...state, pins: move.pins }, wheel, move.amount * sign);
  if (move.downAmount !== undefined) {
    const downWheel = clockCorners.find(corner => !(move.pins & (1 << corner)))!;
    result = turnClockWheel(result, downWheel, move.downAmount * sign);
  }
  return { ...result, pins: 0 };
}

export function clockTimeline(alg: string) {
  const moves = parseClockAlg(alg);
  const endSide = (moves.filter(move => move.type === 'flip').length % 2) as ClockSide;
  let start = solvedClock(endSide);
  for (const move of [...moves].reverse()) start = applyClockMove(start, move, true);
  let state = start;
  const frames = [state];
  for (const move of moves) {
    state = applyClockMove(state, move);
    frames.push(state);
  }
  return { moves, frames };
}

/** The teaching view raises the next turn's pins before the wheel moves.
 * A handoff must preserve these pins as well as both faces' dial readings. */
export function clockPreparedFrame(timeline: ReturnType<typeof clockTimeline>, step: number): ClockState {
  const next = timeline.moves[step];
  const frame = timeline.frames[step];
  return next?.type === 'turn' ? { ...frame, pins: next.pins } : frame;
}
