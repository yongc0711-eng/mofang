import { describe, expect, it } from 'vitest';
import { Alg } from 'cubing/alg';
import { puzzles } from 'cubing/puzzles';
import type { KPattern } from 'cubing/kpuzzle';
import { PUZZLES } from './puzzleCatalog';

const positions = (state: KPattern, orbit: string, includeOrientation = true) => {
  const current = state.patternData[orbit], solved = state.kpuzzle.defaultPattern().patternData[orbit];
  return current.pieces.flatMap((piece, i) => piece !== solved.pieces[i] ||
    (includeOrientation && current.orientation[i] !== solved.orientation[i]) ? [i] : []);
};

const wedges = [0, 3, 6, 9, 13, 16, 19, 22];
const edges: Record<string, number> = { UR: 8, UF: 11, UL: 2, UB: 5, DR: 15, DF: 12, DL: 21, DB: 18 };
function layerShape(layer: number[]) {
  const widths = layer.map(x => wedges.includes(x) ? '2' : wedges.includes(x - 1) ? '' : '1').join('');
  return [...widths].map((_, i) => widths.slice(i) + widths.slice(0, i)).sort()[0];
}

function squareLayerCase(slots: number[]) {
  if (slots.length !== 2) return String(slots.length);
  return Math.abs(slots[1] - slots[0]) === 2 ? '对' : '邻';
}

function squareCornerSwap(layer: number[], offset: number) {
  const correct = wedges.filter(i => i >= offset && i < offset + 12);
  const current = layer.filter(i => wedges.includes(i));
  // CP 的顶、底层各自允许最后对齐。用错位最少的对齐方式分辨邻换或对换。
  const choices = current.map((_, rotation) =>
    correct.flatMap((piece, i) => current[(i + rotation) % 4] === piece ? [] : [i]));
  return squareLayerCase(choices.sort((a, b) => a.length - b.length)[0]);
}

describe('主流魔方公式库', () => {
  it('项目、情形键和资料链接可独立寻址', () => {
    const ids = PUZZLES.flatMap(p => p.formulas.map(f => f.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of PUZZLES) {
      expect(p.formulas.length).toBeGreaterThan(0);
      for (const f of p.formulas) expect(f.source).toMatch(/^https:\/\//);
    }
  });

  for (const puzzle of PUZZLES.filter(p => p.id !== 'clock')) {
    describe(puzzle.name, () => {
      it.each(puzzle.formulas)('$name 的起手、运动轨道与归位', async f => {
        const kp = await puzzles[puzzle.id].kpuzzle();
        const solved = kp.defaultPattern(), alg = new Alg(f.alg);
        const start = solved.applyAlg(alg.invert());
        expect(start.isIdentical(solved)).toBe(false);
        expect(start.applyAlg(alg).isIdentical(solved)).toBe(true);

        if (puzzle.id === 'square1') {
          // cubing 的基础置换把角表示为相邻的两块楔片。单测独立检查整段起手和演示，
          // 避免一个代数上可逆的转法在实体的切口处劈开宽角。
          let state = solved;
          for (const seq of [alg.invert(), alg]) {
            for (const move of seq.experimentalLeafMoves()) {
              state = state.applyMove(move);
              const p = state.patternData.WEDGES.pieces;
              expect(wedges.every(id => {
                const at = p.indexOf(id), base = at < 12 ? 0 : 12;
                return p[base + (at - base + 1) % 12] === id + 1;
              })).toBe(true);
            }
          }
          const p = start.patternData.WEDGES.pieces;
          if (f.stage === '复形') {
            const signature = layerShape(p.slice(0, 12)) + '-' + layerShape(p.slice(12));
            expect(signature).toBe(f.id === 'sq1-eight-edges' ? '1111111122-222222' : f.id.slice('sq1-cs-'.length));
          } else if (f.stage.includes('EP')) {
            const expected = Array.from({ length: 24 }, (_, i) => i);
            for (const cycle of f.name.matchAll(/\(([UD][FRBL](?: [UD][FRBL])+)\)/g)) {
              const ids = cycle[1].split(' ').map(label => edges[label]);
              ids.forEach((value, i) => { expected[value] = ids[(i + 1) % ids.length]; });
            }
            expect(p).toEqual(expected);
          } else if (f.stage.includes('CO') || f.stage.includes('EO')) {
            const isEdge = f.stage.includes('EO');
            const pieces = isEdge ? Object.values(edges) : wedges;
            const expected = isEdge ? ['11', '邻邻', '对对', '33', '对邻', '邻对', '44'] : ['邻邻', '对对', '11', '邻对', '对邻'];
            if (isEdge) expect(wedges.every(id => (p.indexOf(id) < 12) === (id < 12))).toBe(true);
            const layers = [p.slice(0, 12), p.slice(12)];
            expect(layers.map(layerShape)).toEqual(['12121212', '12121212']);
            const shape = layers.map((layer, side) => squareLayerCase(layer.filter(x => pieces.includes(x))
              .flatMap((x, slot) => Math.floor(x / 12) === side ? [] : [slot]))).join('');
            expect(shape).toBe(expected[Number(f.id.at(-1)) - 1]);
          } else if (f.stage.includes('CP')) {
            expect(p.every((v, i) => (v < 12) === (i < 12))).toBe(true);
            const swaps = squareCornerSwap(p.slice(0, 12), 0) + squareCornerSwap(p.slice(12), 12);
            expect(swaps).toBe(['邻0', '对0', '0邻', '0对', '邻邻', '邻对', '对邻', '对对'][Number(f.id.at(-1)) - 1]);
          } else if (f.id === 'sq1-equator') {
            expect(positions(start, 'WEDGES')).toEqual([]);
            expect(positions(start, 'EQUATOR')).toHaveLength(1);
          }
        }

        if (puzzle.id === 'megaminx' && /^mega-(eo|co|ep|cp)-/.test(f.id)) {
          const top = solved.applyMove('U');
          for (const orbit of ['CORNERS', 'EDGES']) {
            const topPositions = positions(top, orbit);
            expect(positions(start, orbit).every(i => topPositions.includes(i))).toBe(true);
          }
          if (f.id.includes('-co-') || f.id.includes('-ep-') || f.id.includes('-cp-'))
            expect(start.patternData.EDGES.orientation.every(x => x === 0)).toBe(true);
          if (f.id.includes('-ep-') || f.id.includes('-cp-'))
            expect(start.patternData.CORNERS.orientation.every(x => x === 0)).toBe(true);
          if (f.id.includes('-cp-')) expect(positions(start, 'EDGES')).toEqual([]);
        }
        if (puzzle.id === 'pyraminx') {
          const n = positions(start, 'EDGES').length;
          if (f.id === 'pyra-tip') expect(n).toBe(0);
          else if (f.stage.includes('L4E')) expect(n).toBeLessThanOrEqual(4);
          else if (f.stage.includes('L3E')) {
            expect(n).toBe(f.id === 'pyra-two-flip' ? 2 : 3);
            expect(positions(start, 'CORNERS')).toEqual([]);
            expect(positions(start, 'CORNERS2')).toEqual([]);
          }
        }
        if (puzzle.id === 'skewb' && f.stage === '中心排列') {
          expect(positions(start, 'CORNERS')).toEqual([]);
          expect(positions(start, 'CENTERS', false)).toHaveLength(f.id.includes('cycle') ? 3 : 4);
        }
        if (f.id.endsWith('wing-parity') || f.id.endsWith('inner-parity') || f.id.endsWith('pll-parity')) {
          expect(positions(start, 'CORNERS')).toEqual([]);
          const affectedEdges = Object.keys(start.patternData).filter(name => name.startsWith('EDGES'))
            .flatMap(name => positions(start, name));
          expect(affectedEdges).toHaveLength(f.id.endsWith('pll-parity') ? 8 : 2);
        }
        if (f.id.endsWith('center-cycle')) {
          const centers = Object.keys(start.patternData).filter(name => name.startsWith('CENTERS'));
          // Big-cube geometry may treat equal-color centers as indistinguishable.
          expect(centers.flatMap(name => positions(start, name, false))).toHaveLength(3);
        }
      });
    });
  }
});
