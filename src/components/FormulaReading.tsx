import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AlgText } from './AlgText';
import { AppIcon } from './AppIcon';
import { PlayerDialog } from './PlayerTools';
import { displayAlg } from '../lib/algDisplay';
import './formulaReading.css';

function ReadingTools({ raw, children }: { raw: string; children?: ReactNode }) {
  const [result, setResult] = useState<'idle' | 'copied' | 'manual'>('idle');
  const manual = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (result === 'manual') {
      manual.current?.focus({ preventScroll: true });
      manual.current?.select();
    }
    if (result !== 'copied') return;
    const timeout = window.setTimeout(() => setResult('idle'), 2200);
    return () => clearTimeout(timeout);
  }, [result]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(raw);
      setResult('copied');
    } catch {
      setResult('manual');
    }
  }

  return <div className="reading-tools">
    <div className="reading-meta">{children}</div>
    <button className="reading-copy" type="button" onClick={copy}
      aria-label={result === 'copied' ? '已复制公式' : '复制公式'}>
      <AppIcon name={result === 'copied' ? 'check' : 'copy'} size={15} />
      <span>{result === 'copied' ? '已复制' : '复制'}</span>
    </button>
    <span className="sr-only" aria-live="polite">{result === 'copied' ? '公式已复制' : ''}</span>
    {result === 'manual' && <label className="reading-manual">
      请手动复制下方原文
      <textarea ref={manual} readOnly value={raw} aria-label="公式原文" />
    </label>}
  </div>;
}

export function FormulaReading({ raw, label, steps, active, children, actions }: {
  raw: string; label?: string; steps?: number; active?: boolean; children: ReactNode; actions?: ReactNode;
}) {
  return <div className="formula-reading" data-active={active || undefined}>
    <ReadingTools key={raw} raw={raw}>
      {label && <strong>{label}</strong>}
      {steps !== undefined && <span>{steps} 步</span>}
    </ReadingTools>
    {children}
    {actions && <div className="alg-actions">{actions}</div>}
  </div>;
}

export function FormulaFocus({ raw, caseId, puzzleNotation, title }: {
  raw: string; title: string; caseId?: string; puzzleNotation?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return <>
    <button className="reading-focus" type="button" aria-haspopup="dialog" onClick={e => {
      e.currentTarget.focus({ preventScroll: true });
      setOpen(true);
    }}>
      <AppIcon name="expand" size={15} />放大公式
    </button>
    {open && <PlayerDialog title={title} closeLabel="关闭" onClose={() => setOpen(false)}>
      <div className="reading-large">
        <AlgText text={caseId ? displayAlg(caseId, raw) : raw} puzzleNotation={puzzleNotation} />
        <ReadingTools key={raw} raw={raw} />
      </div>
    </PlayerDialog>}
  </>;
}
