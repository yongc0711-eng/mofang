import { useContentReveal } from '../lib/useContentReveal';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useDialogClose } from '../lib/useDialogClose';
import { createPortal } from 'react-dom';
import { colorTabIndex, trappedFocusIndex } from '../lib/colorDialog';
import type { MethodId } from '../types';

type ColorMethodId = MethodId;
const DEFAULT_METHODS: ColorMethodId[] = ['cfop', 'roux'];

export function ColorDialog({ open, title, onClose, children, methods = DEFAULT_METHODS }: {
  open: boolean; title: string; onClose: () => void; children: (method: ColorMethodId) => ReactNode;
  methods?: ColorMethodId[];
}) {
  const [selected, setMethod] = useState<ColorMethodId>(methods[0]);
  const method = methods.includes(selected) ? selected : methods[0];
  const id = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const { closing, requestClose } = useDialogClose(dialog, onClose);
  const panel = useContentReveal<HTMLDivElement>(method);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.current?.querySelector<HTMLButtonElement>('[aria-label="关闭配色"]')?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); requestClose(); }
      if (e.key === 'Tab') {
        const controls = [...(dialog.current?.querySelectorAll<HTMLElement>('button:not([disabled]):not([tabindex="-1"]), a[href], input:not([disabled]), [tabindex="0"]') ?? [])];
        const target = trappedFocusIndex(controls.indexOf(document.activeElement as HTMLElement), controls.length, e.shiftKey);
        if (target !== null) { e.preventDefault(); controls[target].focus(); }
      }
    };
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('keydown', key);
      document.body.style.overflow = overflow;
      if (previous?.isConnected) previous.focus();
    };
  }, [open, requestClose]);
  if (!open) return null;
  const content = <div className="color-dialog-overlay" data-closing={closing} onClick={e => { if (e.target === e.currentTarget) requestClose(); }}>
    <div className="color-dialog" role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} ref={dialog}>
      <header className="color-dialog-head">
        <h2 id={`${id}-title`}>{title}</h2>
        <button type="button" className="color-dialog-close" aria-label="关闭配色" onClick={requestClose}>
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
            <path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </header>
      <div className="color-dialog-tabs" role="tablist" aria-label="配色方法">
        {methods.map((m, index) => <button type="button" className="chip" role="tab" key={m}
          id={`${id}-${m}`} aria-controls={`${id}-panel`} aria-selected={method === m} tabIndex={method === m ? 0 : -1}
          onClick={() => setMethod(m)} onKeyDown={e => {
            const next = colorTabIndex(index, e.key, methods.length);
            if (next === null) return;
            e.preventDefault();
            const target = methods[next]; setMethod(target);
            document.getElementById(`${id}-${target}`)?.focus();
          }}>{m === '2x2' ? '二阶' : m === 'cfop' ? 'CFOP' : 'Roux'}</button>)}
      </div>
      <div ref={panel} role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${method}`}>{children(method)}</div>
    </div>
  </div>;
  return typeof document === 'undefined' ? content : createPortal(content, document.body);
}
