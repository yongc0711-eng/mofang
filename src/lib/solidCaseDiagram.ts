import { Alg } from 'cubing/alg';
import { puzzles } from 'cubing/puzzles';
import type { PuzzleFormula } from '../data/puzzleCatalog';
import { puzzleAppearance, stickerColorVariable, type SolidPuzzleId } from './puzzleAppearance';

/** Build the projected polygons once per puzzle. A different case just recolors them. */
async function projectPuzzle(puzzle: SolidPuzzleId) {
  const loader = puzzles[puzzle];
  const [geometry, model] = await Promise.all([loader.pg!(), loader.kpuzzle()]);
  const { stickers, faces } = geometry.get3d();
  const { latitude, longitude } = puzzleAppearance(puzzle);
  const pitch = latitude * Math.PI / 180, yaw = longitude * Math.PI / 180;
  const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const visible = faces.map(({ coords }) => {
    let depth = 0;
    // For these regular convex solids the center of each face is its outward normal.
    for (let i = 0; i < coords.length; i += 3) depth += cp * (sy * coords[i] + cy * coords[i + 2]) + sp * coords[i + 1];
    return depth > 1e-6;
  });
  const colors: Record<string, string[][]> = {};
  for (const sticker of stickers) {
    const orbit = colors[sticker.orbit] ??= [];
    const piece = orbit[sticker.ord] ??= [];
    const color = stickerColorVariable(sticker.color);
    if (!color) throw new Error(`未知贴纸颜色 ${sticker.color}`);
    piece[sticker.ori] = color;
  }
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  const projected = stickers.filter(s => !s.isDup && visible[s.face]).map(sticker => {
    const points: [number, number][] = [];
    for (let i = 0; i < sticker.coords.length; i += 3) {
      const [x, y, z] = sticker.coords.slice(i, i + 3);
      const px = cy * x - sy * z, py = sp * (sy * x + cy * z) - cp * y;
      points.push([px, py]);
      left = Math.min(left, px); right = Math.max(right, px);
      top = Math.min(top, py); bottom = Math.max(bottom, py);
    }
    return { sticker, points };
  });
  const scale = 94 / Math.max(right - left, bottom - top);
  const polygons = projected.map(({ sticker, points }) => {
    const d = 'M' + points.map(([x, y]) => [
      (50 + (x - (right + left) / 2) * scale).toFixed(2),
      (50 + (y - (bottom + top) / 2) * scale).toFixed(2),
    ].join(',')).join('L') + 'Z';
    return { orbit: sticker.orbit, piece: sticker.ord, orientation: sticker.ori, d };
  });
  return { polygons, colors, model };
}

const geometries = new Map<SolidPuzzleId, ReturnType<typeof projectPuzzle>>();
export type StickerPath = { color: string; d: string };

export async function solidCaseDiagram(puzzle: SolidPuzzleId, formula: Pick<PuzzleFormula, 'alg' | 'setupAlg'>): Promise<StickerPath[]> {
  let geometry = geometries.get(puzzle);
  if (!geometry) {
    geometry = projectPuzzle(puzzle).catch(error => { geometries.delete(puzzle); throw error; });
    geometries.set(puzzle, geometry);
  }
  const { polygons, model, colors } = await geometry;
  const setup = formula.setupAlg ?? new Alg(formula.alg).invert();
  const start = model.defaultPattern().applyAlg(puzzleAppearance(puzzle).setup).applyAlg(setup);
  // Position i stores its source piece; subtract its twist to find the visible source sticker.
  const paths = new Map<string, string[]>();
  for (const { orbit, piece, orientation, d } of polygons) {
    const state = start.patternData[orbit];
    const source = colors[orbit][state.pieces[piece]];
    const index = (orientation - state.orientation[piece] + source.length) % source.length;
    const color = source[index];
    if (!paths.has(color)) paths.set(color, []);
    paths.get(color)!.push(d);
  }
  return [...paths].map(([color, subpaths]) => ({ color, d: subpaths.join('') }));
}
