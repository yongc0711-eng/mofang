import { CubeSandbox } from '../components/CubeSandbox';
import { useState } from 'react';
import { PUZZLES, type PuzzleFormula, type PuzzleId } from '../data/puzzleCatalog';
import { PuzzleViewer } from '../components/PuzzleViewer';

interface PlayPageProps {
  puzzle?: PuzzleId;
  initialSize?: 2 | 3 | 4;
  startFormula?: PuzzleFormula;
  onPuzzleChange?: (id?: PuzzleId) => void;
}
export function PlayPage({ puzzle, initialSize = 3, startFormula, onPuzzleChange }: PlayPageProps = {}) {
  const [size, setSize] = useState<2 | 3 | 4>(initialSize);
  return <div className="page play-page">
    <header className="play-head">
      <div className="play-title-row">
        <h1 className="page-title">试转</h1>
        <div className="play-puzzle-controls">
          <div className="segmented sandbox-size" role="group" aria-label="魔方阶数">
            {!puzzle && <span className="seg-thumb" aria-hidden="true" style={{ transform: `translateX(${([3, 2, 4] as const).indexOf(size) * 100}%)` }} />}
            {([3, 2, 4] as const).map(n => <button type="button" key={n} className={!puzzle && size === n ? 'seg-on' : ''}
              aria-pressed={!puzzle && size === n} title="切换后复原魔方" onClick={() => { setSize(n); if (puzzle) onPuzzleChange?.(); }}>{n === 4 ? '四阶' : n === 2 ? '二阶' : '三阶'}</button>)}
          </div>
          <select className="puzzle-select" aria-label="更多试转器型" value={puzzle ?? ''}
            onChange={event => onPuzzleChange?.(PUZZLES.find(p => p.id === event.target.value)?.id)}>
            <option value="" disabled>更多</option>
            {PUZZLES.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      </div>
    </header>
    {puzzle ? <div className="puzzle-trial">
      <h2>{PUZZLES.find(item => item.id === puzzle)?.name}</h2>
      {startFormula && <p className="small muted">公式起手 · {startFormula.name}</p>}
      <PuzzleViewer puzzle={puzzle} trialAlg={startFormula?.alg} setupAlg={startFormula?.setupAlg} />
    </div> : <CubeSandbox size={size} />}
  </div>;
}
