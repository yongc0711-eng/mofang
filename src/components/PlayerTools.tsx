import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useDialogClose } from '../lib/useDialogClose';

export function PlayerDialog({ title, closeLabel = '返回公式', onClose, children }: {
  title: string; closeLabel?: string; onClose: () => void; children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { closing, requestClose } = useDialogClose(dialog, onClose);
  useEffect(() => {
    const el = dialog.current!;
    const trigger = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    el.showModal();
    return () => {
      el.close();
      document.body.style.overflow = overflow;
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);
  return <dialog ref={dialog} className="player-dialog category-dialog" aria-labelledby={titleId}
    data-closing={closing} onCancel={e => { e.preventDefault(); requestClose(); }}>
    <header className="category-dialog-head">
      <h2 id={titleId}>{title}</h2>
      <button className="chip" type="button" onClick={requestClose}>{closeLabel}</button>
    </header>
    {children}
  </dialog>;
}

export interface LoopRange { first: number; last: number }

export function LoopPicker({ tokens, initial, onStart, onClear }: {
  tokens: string[]; initial: LoopRange; onStart: (range: LoopRange) => void; onClear?: () => void;
}) {
  const [range, setRange] = useState(initial);
  const [edge, setEdge] = useState<'first' | 'last'>('first');
  const choose = (step: number) => {
    if (edge === 'first') {
      setRange({ first: step, last: Math.max(step, range.last) });
      setEdge('last');
    } else {
      setRange({ first: Math.min(range.first, step), last: step });
    }
  };
  return <>
    <div className="button-row" role="group" aria-label="选择循环端点">
      <button type="button" className="chip" aria-pressed={edge === 'first'} onClick={() => setEdge('first')}>起始 · 第 {range.first} 步</button>
      <button type="button" className="chip" aria-pressed={edge === 'last'} onClick={() => setEdge('last')}>结束 · 第 {range.last} 步</button>
    </div>
    <div className="loop-steps" role="group" aria-label="选择循环步骤">
      {tokens.map((token, i) => <button key={i} type="button" className="chip" aria-label={`第 ${i + 1} 步 ${token}`}
        aria-pressed={i + 1 >= range.first && i + 1 <= range.last} onClick={() => choose(i + 1)}>
        <small>{i + 1}</small><b>{token}</b>
      </button>)}
    </div>
    <div className="button-row">
      <button type="button" className="btn btn-primary" onClick={() => onStart(range)}>循环播放</button>
      {onClear && <button type="button" className="btn" onClick={onClear}>退出循环</button>}
    </div>
  </>;
}
