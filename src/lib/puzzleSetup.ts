import { Alg } from 'cubing/alg';
import type { PuzzleFormula, PuzzleId } from '../data/puzzleCatalog';
import { parseClockAlg } from './clockPuzzle';
import { invertSquareMove, squareSteps } from './squareOne';

/** Build the same physical starting position for practice, the diagram and the player. */
export function puzzleSetup(puzzle: PuzzleId, formula: Pick<PuzzleFormula, 'alg' | 'setupAlg'>): string {
  if (formula.setupAlg !== undefined) return formula.setupAlg;
  if (puzzle === 'square1') return squareSteps(formula.alg).reverse().map(invertSquareMove).join(' ');
  if (puzzle === 'clock') {
    const moves = parseClockAlg(formula.alg);
    // The clock demo starts facing front. An odd number of flips means its solved end faces back.
    const setup = moves.filter(move => move.type === 'flip').length % 2 ? ['y2'] : [];
    for (const move of moves.reverse()) {
      setup.push(move.text.replace(/[+-]/g, sign => sign === '+' ? '-' : '+'));
    }
    return setup.join(' ');
  }
  return new Alg(formula.alg).invert().toString();
}
