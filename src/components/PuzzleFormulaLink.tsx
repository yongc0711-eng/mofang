import { Link } from 'react-router-dom';
import type { PuzzleFormula } from '../data/puzzleCatalog';
import type { FormulaCollection } from '../data/formulaCollections';

export function PuzzleFormulaLink({ puzzle, formula }: { puzzle: FormulaCollection; formula: PuzzleFormula }) {
  return <Link className="case-card puzzle-formula-link" to={`/set/puzzle/${puzzle.id}/${formula.id}`} state={{ fromPuzzleList: true }}>
    <span><strong>{formula.name}</strong><small>{puzzle.name} · {formula.stage}</small></span>
    <span aria-hidden="true">›</span>
  </Link>;
}
