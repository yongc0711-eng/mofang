import { lazy, Suspense } from 'react';
import type { PuzzleId } from '../data/puzzleCatalog';

const PuzzleModel = lazy(() => import('./PuzzleModel').then(module => ({ default: module.PuzzleModel })));
const ClockModel = lazy(() => import('./ClockModel').then(module => ({ default: module.ClockModel })));

export function PuzzleViewer({ puzzle, alg, trialAlg, setupAlg }: { puzzle: PuzzleId; alg?: string; trialAlg?: string; setupAlg?: string }) {
  return <Suspense fallback={<p className="muted model-loading" role="status">正在载入模型…</p>}>
    {puzzle === 'clock' ? <ClockModel alg={alg} trialAlg={trialAlg} />
      : <PuzzleModel puzzle={puzzle} alg={alg} trialAlg={trialAlg} setupAlg={setupAlg} />}
  </Suspense>;
}
