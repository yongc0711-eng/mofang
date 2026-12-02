import { CubeSandbox } from '../components/CubeSandbox';
import type { PuzzleType, PuzzleFormula } from '../data/puzzleCatalog';
import { PuzzlePicker } from '../components/PuzzlePicker';
import { PuzzleViewer } from '../components/PuzzleViewer';
import './puzzleTrial.css';

export function PlayPage({ puzzle, startFormula, onPuzzleChange }: {
  puzzle: PuzzleType; startFormula?: PuzzleFormula; onPuzzleChange: (id: PuzzleType) => void;
}) {
  return <div className="page play-page">
    <header className="play-head">
      <div className="play-title-row">
        <h1 className="page-title">试转</h1>
        <PuzzlePicker context="试转" value={puzzle} onChange={onPuzzleChange} />
      </div>
    </header>
    {typeof puzzle === 'number' ? <CubeSandbox size={puzzle} /> : <div className="puzzle-trial">
      {startFormula && <p className="small muted">公式起手 · {startFormula.name}</p>}
      <PuzzleViewer puzzle={puzzle} trialAlg={startFormula?.alg} setupAlg={startFormula?.setupAlg} />
    </div>}
  </div>;
}
