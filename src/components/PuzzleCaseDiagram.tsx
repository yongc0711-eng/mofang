import { memo, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { FormulaCollection } from '../data/formulaCollections';
import type { PuzzleFormula } from '../data/puzzleCatalog';
import { diagramColors2 } from '../lib/cases2';
import { clockCorners, clockPreparedFrame, clockTimeline } from '../lib/clockPuzzle';
import { browsePalette, type Palette } from '../lib/colorScheme';
import type { SolidPuzzleId } from '../lib/puzzleAppearance';
import type { StickerPath } from '../lib/solidCaseDiagram';
import { squareMove, squareSolved, squareSteps } from '../lib/squareOne';
import { puzzleSetup } from '../lib/puzzleSetup';
import { useDevicePrefs } from '../store/devicePrefs';
import { CaseDiagram2 } from './CaseDiagram2';
import { ClockDialInk } from './ClockDialInk';
import { SquareShape } from './SquareShape';
import './puzzleCaseDiagram.css';

interface Props { puzzle: FormulaCollection; formula: PuzzleFormula; size?: number; palette?: Palette; label?: string }

function OrtegaDiagram({ formula, size, palette }: Pick<Props, 'formula' | 'size' | 'palette'>) {
  const prefs = useDevicePrefs();
  const colors = useMemo(() => diagramColors2({ algs: [formula.alg] }, palette ?? browsePalette({ set: 'ortega' }, prefs)), [formula.alg, prefs, palette]);
  return <CaseDiagram2 colors={colors} view={formula.stage.includes('PBL') ? 'both2' : 'top2'} size={size} />;
}

function SquareDiagram({ formula }: { formula: PuzzleFormula }) {
  const state = useMemo(() => {
    const setup = squareSteps(puzzleSetup('square1', formula));
    return setup.reduce(squareMove, squareSolved());
  }, [formula]);
  return <SquareShape state={state} move="" fraction={0} staticPreview />;
}

function ClockDiagram({ alg }: { alg: string }) {
  const { dials, side, pins } = useMemo(() => clockPreparedFrame(clockTimeline(alg), 0), [alg]);
  const shellGradient = useId();
  return <svg viewBox="0 0 100 100" aria-hidden="true" data-face={side ? 'back' : 'front'} className="clock-case-preview">
    <defs><linearGradient id={shellGradient} x1="8%" y1="0%" x2="92%" y2="100%">
      <stop stopColor={side ? 'var(--cube-d)' : 'var(--clock-front-highlight)'} />
      <stop offset={side ? '100%' : '70%'} stopColor={side ? 'var(--clock-back-shadow)' : 'var(--puzzle-core)'} />
    </linearGradient></defs>
    <rect className="clock-preview-shell" x="4" y="4" width="92" height="92" rx="18.4" fill={`url(#${shellGradient})`} />
    {dials[side].map((hour, index) => <g key={index} transform={`translate(${23 + index % 3 * 27} ${23 + Math.floor(index / 3) * 27})`} data-hour={hour}>
      <circle r="12" fill="var(--cube-d)" stroke="var(--puzzle-core)" />
      <g transform="scale(.5) translate(-24 -24)"><ClockDialInk hour={hour} /></g>
    </g>)}
    {clockCorners.map(corner => <circle key={corner} cx={36.5 + corner % 2 * 27} cy={36.5 + Math.floor(corner / 2) * 27}
      r={pins & (1 << corner) ? 3.5 : 3} data-raised={!!(pins & (1 << corner))}
      fill={pins & (1 << corner) ? 'var(--cube-u)' : 'var(--cube-d)'} stroke="var(--puzzle-core)" />)}
  </svg>;
}

const images = new WeakMap<PuzzleFormula, Promise<StickerPath[]>>();
function SolidDiagram({ puzzle, formula }: { puzzle: SolidPuzzleId; formula: PuzzleFormula }) {
  const [paths, setPaths] = useState<StickerPath[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true;
    let image = images.get(formula);
    if (!image) {
      image = import('../lib/solidCaseDiagram').then(module => module.solidCaseDiagram(puzzle, formula));
      images.set(formula, image);
    }
    image.then(result => { if (current) setPaths(result); }).catch(() => {
      images.delete(formula);
      if (current) setFailed(true);
    });
    return () => { current = false; };
  }, [formula, puzzle]);
  return failed ? <span className="small muted">图解未载入</span> : <svg viewBox="0 0 100 100" aria-hidden="true" className="solid-case-preview">
    {paths.map(path => <path key={path.color} d={path.d} fill={`var(${path.color})`} />)}
  </svg>;
}

// Long lists (notably Square-1) share an observer; only cards near the viewport build a model snapshot.
let observer: IntersectionObserver | undefined;
const waiting = new WeakMap<Element, () => void>();
function VisibleDiagram({ puzzle, formula, size, label }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const element = host.current;
    if (!element || visible) return;
    observer ??= new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) waiting.get(entry.target)?.();
    }, { rootMargin: '160px' });
    waiting.set(element, () => setVisible(true));
    observer.observe(element);
    return () => { observer?.unobserve(element); waiting.delete(element); };
  }, [visible]);
  return <div ref={host} className="diagram puzzle-case-diagram" aria-label={label ?? `${formula.name}起手图解`} role="img"
    style={size === undefined ? undefined : { width: size, height: size }}>
    {visible && (puzzle.id === 'square1' ? <SquareDiagram formula={formula} /> : puzzle.id === 'clock' ? <ClockDiagram alg={formula.alg} />
      : puzzle.id !== 'ortega' && <SolidDiagram key={formula.id} puzzle={puzzle.id} formula={formula} />)}
  </div>;
}

export const PuzzleCaseDiagram = memo(function PuzzleCaseDiagram(props: Props) {
  return props.puzzle.id === 'ortega' ? <OrtegaDiagram formula={props.formula} size={props.size} palette={props.palette} /> : <VisibleDiagram {...props} />;
});
