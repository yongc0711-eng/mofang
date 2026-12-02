import type { PuzzleId } from '../data/puzzleCatalog';

export type SolidPuzzleId = Exclude<PuzzleId, 'square1' | 'clock'>;

/** Shared observation frame for the sticker diagram, player and sandbox. */
export function puzzleAppearance(puzzle: SolidPuzzleId) {
  if (puzzle === 'pyraminx') return { setup: '', latitude: 20, longitude: 32 };
  if (puzzle === 'megaminx') return { setup: '', latitude: Math.atan(0.5) * 180 / Math.PI, longitude: 0 };
  // The library's white-up cube needs a half turn to present yellow up and green front.
  return { setup: 'z2', latitude: 32, longitude: 35.5 };
}

// Keys are the solved sticker colors reported by cubing's puzzle geometry.
const stickerColors: Readonly<Record<string, string>> = {
  '#ffffff': '--cube-d', '#f4f400': '--cube-u', '#ff8000': '--cube-r', '#ff0000': '--cube-l',
  '#44ee00': '--cube-f', '#008800': '--cube-f', '#2266ff': '--cube-b', '#0000ff': '--cube-b',
  '#8800dd': '--minx-purple', '#e8d0a0': '--minx-sand', '#3399ff': '--minx-sky',
  '#99ff00': '--minx-lime', '#ff66cc': '--minx-pink', '#888888': '--minx-gray',
};

export function stickerColorVariable(sourceHex: string): string | undefined {
  return stickerColors[sourceHex.toLowerCase()];
}
