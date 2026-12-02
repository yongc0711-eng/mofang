import { CubeSandbox } from '../components/CubeSandbox';
import { useEffect, useId, useRef, useState } from 'react';
import { AppIcon } from '../components/AppIcon';
import { PUZZLES, type PuzzleFormula, type PuzzleId } from '../data/puzzleCatalog';
import { PuzzleViewer } from '../components/PuzzleViewer';
import './puzzleTrial.css';

type TrialPuzzle = 2 | 3 | 4 | PuzzleId;
const choices = [
  { id: 2, name: '二阶' }, { id: 3, name: '三阶' }, { id: 4, name: '四阶' }, ...PUZZLES,
] as const;

function TrialPuzzlePicker({ value, onChange }: { value: TrialPuzzle; onChange: (id: TrialPuzzle) => void }) {
  const [open, setOpen] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const name = choices.find(choice => choice.id === value)!.name;
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !host.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss, true);
    return () => document.removeEventListener('pointerdown', dismiss, true);
  }, [open]);

  function closeAndFocus() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  return <div className="trial-picker" ref={host}
    onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}
    onKeyDown={event => {
      if (open && event.key === 'Escape') { event.stopPropagation(); closeAndFocus(); }
    }}>
    <button ref={trigger} type="button" className="trial-picker-trigger" aria-label={`选择试转器型：${name}`}
      aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(previous => !previous)}>
      {name}<AppIcon name="chevron-down" size={16} />
    </button>
    <div id={panelId} className="trial-picker-options" role="group" aria-label="试转器型" hidden={!open}>
      {choices.map(choice => <button key={choice.id} type="button" aria-pressed={value === choice.id}
        title={choice.id !== value ? '切换后复原魔方' : undefined}
        onClick={() => { closeAndFocus(); if (choice.id !== value) onChange(choice.id); }}>
        {choice.name}{value === choice.id && <AppIcon name="check" size={13} />}
      </button>)}
    </div>
  </div>;
}

export function PlayPage({ puzzle, startFormula, onPuzzleChange }: {
  puzzle: TrialPuzzle; startFormula?: PuzzleFormula; onPuzzleChange: (id: TrialPuzzle) => void;
}) {
  return <div className="page play-page">
    <header className="play-head">
      <div className="play-title-row">
        <h1 className="page-title">试转</h1>
        <TrialPuzzlePicker value={puzzle} onChange={onPuzzleChange} />
      </div>
    </header>
    {typeof puzzle === 'number' ? <CubeSandbox size={puzzle} /> : <div className="puzzle-trial">
      {startFormula && <p className="small muted">公式起手 · {startFormula.name}</p>}
      <PuzzleViewer puzzle={puzzle} trialAlg={startFormula?.alg} setupAlg={startFormula?.setupAlg} />
    </div>}
  </div>;
}
