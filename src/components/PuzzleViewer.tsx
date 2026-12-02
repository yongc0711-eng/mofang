import { lazy, Suspense } from 'react';
import type { PuzzleId } from '../data/puzzleCatalog';

const PuzzleModel = lazy(() => import('./PuzzleModel').then(module => ({ default: module.PuzzleModel })));
const ClockModel = lazy(() => import('./ClockModel').then(module => ({ default: module.ClockModel })));

export function PuzzleViewer({ puzzle, alg, trialAlg, setupAlg }: { puzzle: PuzzleId; alg?: string; trialAlg?: string; setupAlg?: string }) {
  const demo = alg !== undefined;
  const loading = <div className={demo ? 'player' : 'sandbox-layout'} aria-busy="true">
    <div className={demo ? 'player-viewport' : 'sandbox-view'}>
      <div className={demo ? 'player-stage' : 'sandbox-stage model-loading'}>
        <span className="player-loading" role="status"><span className="spinner" aria-hidden="true" />正在载入模型…</span>
      </div>
    </div>
  </div>;
  return <Suspense fallback={loading}>
    {puzzle === 'clock' ? <ClockModel alg={alg} trialAlg={trialAlg} />
      : <PuzzleModel puzzle={puzzle} alg={alg} trialAlg={trialAlg} setupAlg={setupAlg} />}
  </Suspense>;
}
