import { Link } from 'react-router-dom';
import type { PuzzleFormula } from '../data/puzzleCatalog';
import { collectionCaseId, type FormulaCollection } from '../data/formulaCollections';
import { STATUS_LABEL, statusOf, useUserData } from '../store/userStore';
import { AlgText } from './AlgText';
import { PuzzleCaseDiagram } from './PuzzleCaseDiagram';

export function PuzzleFormulaLink({ puzzle, formula }: { puzzle: FormulaCollection; formula: PuzzleFormula }) {
  const user = useUserData();
  const id = collectionCaseId(puzzle, formula);
  const status = statusOf({ id }, user);
  return <Link className="case-card puzzle-formula-link" to={`/set/puzzle/${puzzle.id}/${formula.id}`} state={{ fromPuzzleList: true }}>
    <PuzzleCaseDiagram puzzle={puzzle} formula={formula} />
    <div className="case-card-body">
      <div className="case-card-title">
        <span className="case-name">{formula.name}</span>
        {user.cases[id]?.favorite && <span className="fav-mark" aria-label="已收藏">★</span>}
        {status !== 'none' && <span className={`case-state case-state-${status}`}>{STATUS_LABEL[status]}</span>}
        <span className="puzzle-card-meta">{puzzle.name} · {formula.stage}</span>
      </div>
      <AlgText text={formula.alg} puzzleNotation={puzzle.id !== 'ortega'} className="alg alg-small" />
    </div>
    <span className="case-card-arrow" aria-hidden="true">›</span>
  </Link>;
}
