import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { AppIcon } from './AppIcon';

export function PickerDisclosure({ className, label, value, children }: {
  className: string; label: string; value: string; children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const focusSelection = useRef(false);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    if (focusSelection.current) {
      panel.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
      focusSelection.current = false;
    }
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

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && open) {
      event.stopPropagation();
      closeAndFocus();
      return;
    }
    const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown';
    const backward = event.key === 'ArrowLeft' || event.key === 'ArrowUp';
    if (!forward && !backward) return;
    event.preventDefault();
    if (!open) {
      focusSelection.current = true;
      setOpen(true);
      return;
    }
    const buttons = Array.from(panel.current!.querySelectorAll('button'));
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    const next = index < 0 ? buttons.find(button => button.getAttribute('aria-pressed') === 'true')
      : buttons[(index + (forward ? 1 : -1) + buttons.length) % buttons.length];
    next?.focus({ preventScroll: true });
  }

  return <div className={className} ref={host} onKeyDown={navigate} onBlur={event => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <button ref={trigger} type="button" className={className + '-trigger'} aria-label={`选择${label}：${value}`}
      aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(previous => !previous)}>
      {value}<AppIcon name="chevron-down" size={16} />
    </button>
    <div ref={panel} id={panelId} className={className + '-options'} role="group" aria-label={label} hidden={!open}>
      {children(closeAndFocus)}
    </div>
  </div>;
}
