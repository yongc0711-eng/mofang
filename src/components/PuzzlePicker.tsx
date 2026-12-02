import { useEffect, useId, useRef, useState } from 'react';
import { PUZZLE_CHOICES, type PuzzleType } from '../data/puzzleCatalog';
import { AppIcon } from './AppIcon';
import './puzzlePicker.css';

export function PuzzlePicker({ value, onChange, context }: {
  value: PuzzleType; onChange: (id: PuzzleType) => void; context: '练习' | '试转';
}) {
  const label = context + '器型';
  const [open, setOpen] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const name = PUZZLE_CHOICES.find(choice => choice.id === value)!.name;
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

  return <div className="puzzle-picker" ref={host}
    onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}
    onKeyDown={event => {
      if (open && event.key === 'Escape') { event.stopPropagation(); closeAndFocus(); }
    }}>
    <button ref={trigger} type="button" className="puzzle-picker-trigger" aria-label={`选择${label}：${name}`}
      aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(previous => !previous)}>
      {name}<AppIcon name="chevron-down" size={16} />
    </button>
    <div id={panelId} className="puzzle-picker-options" role="group" aria-label={label} hidden={!open}>
      {PUZZLE_CHOICES.map(choice => <button key={choice.id} type="button" aria-pressed={value === choice.id}
        title={context === '试转' && choice.id !== value ? '切换后复原魔方' : undefined}
        onClick={() => { closeAndFocus(); if (choice.id !== value) onChange(choice.id); }}>
        {choice.name}{value === choice.id && <AppIcon name="check" size={13} />}
      </button>)}
    </div>
  </div>;
}
