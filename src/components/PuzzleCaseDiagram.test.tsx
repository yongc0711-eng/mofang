import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PUZZLES } from '../data/puzzleCatalog';
import { clockTimeline } from '../lib/clockPuzzle';
import { solidCaseDiagram, type StickerPath } from '../lib/solidCaseDiagram';
import { invertSquareMove, squareMove, squareSolved, squareSteps } from '../lib/squareOne';
import { PuzzleCaseDiagram } from './PuzzleCaseDiagram';

const counts = (paths: StickerPath[]) => Object.fromEntries(paths.map(({ color, d }) => [color, d.split('M').length - 1]));

describe('WCA cards show the actual starting stickers', () => {
  for (const n of [5, 6, 7] as const) {
    it(`${n}×${n} matches the yellow-up, green-front, orange-right orientation and resolved slice width`, async () => {
      const puzzle = `${n}x${n}x${n}` as '5x5x5' | '6x6x6' | '7x7x7';
      expect(counts(await solidCaseDiagram(puzzle, { alg: '' }))).toEqual({
        '--cube-u': n*n, '--cube-f': n*n, '--cube-r': n*n,
      });
      const expected = { '--cube-u': n*(n-2), '--cube-f': n*n, '--cube-r': n*n, '--cube-d': 2*n };
      const explicit = await solidCaseDiagram(puzzle, { alg: '', setupAlg: 'Rw' });
      expect(counts(explicit)).toEqual(expected);
      expect(await solidCaseDiagram(puzzle, { alg: "Rw'" })).toEqual(explicit);
    });
  }
  it('skewb and pyraminx display the actual visible centers, corners, tips and edges', async () => {
    expect(counts(await solidCaseDiagram('skewb', { alg: '' }))).toEqual({ '--cube-u': 5, '--cube-f': 5, '--cube-r': 5 });
    expect(counts(await solidCaseDiagram('pyraminx', { alg: '' }))).toEqual({ '--cube-f': 9, '--cube-b': 9 });
    expect(await solidCaseDiagram('pyraminx', { alg: 'u' })).not.toEqual(await solidCaseDiagram('pyraminx', { alg: '' }));
  });
  it('megaminx draws the visible pentagonal faces with all eleven stickers each', async () => {
    const faces = counts(await solidCaseDiagram('megaminx', { alg: '' }));
    expect(Object.keys(faces)).toHaveLength(6);
    expect(Object.values(faces)).toEqual(Array(6).fill(11));
    expect(await solidCaseDiagram('megaminx', { alg: 'R' })).not.toEqual(await solidCaseDiagram('megaminx', { alg: '' }));
  });
  it('Square-1 thumbnails follow the wedge positions and flipped equator of the demonstration', () => {
    const puzzle = PUZZLES.find(p => p.id === 'square1')!;
    const formula = puzzle.formulas[0];
    const state = squareSteps(formula.alg).reverse().map(invertSquareMove).reduce(squareMove, squareSolved());
    const html = renderToStaticMarkup(<PuzzleCaseDiagram puzzle={puzzle} formula={formula} />);
    expect(html).toContain(`data-shape="${state.wedges.join(',')}"`);
    expect(html).toContain(`data-middle-flipped="${state.middleFlipped}"`);
    expect(html).toContain('class="square-case-preview"');
    expect(html).not.toContain('可拖动');
  });
  it('clock thumbnails show all nine hands and the four pin settings for the first turn', () => {
    const puzzle = PUZZLES.find(p => p.id === 'clock')!;
    for (const formula of puzzle.formulas) {
      const { frames, moves } = clockTimeline(formula.alg);
      const html = renderToStaticMarkup(<PuzzleCaseDiagram puzzle={puzzle} formula={formula} />);
      expect([...html.matchAll(/data-hour="(\d+)"/g)].map(match => +match[1])).toEqual(frames[0].dials[frames[0].side]);
      const raised = moves[0].type === 'turn' ? moves[0].pins : frames[0].pins;
      expect([...html.matchAll(/data-raised="(true|false)"/g)].map(match => match[1] === 'true')).toEqual(
        [0, 1, 2, 3].map(corner => Boolean(raised & (1 << corner))),
      );
    }
  });
});
