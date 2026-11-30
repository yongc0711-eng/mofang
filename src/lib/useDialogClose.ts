import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

/** 退出动效结束才卸载弹窗，让遮罩、滚动锁和键盘焦点同时释放。 */
export function useDialogClose(dialog: RefObject<HTMLElement | null>, onClose: () => void) {
  const [closing, setClosing] = useState(false);
  const close = useRef(onClose);
  close.current = onClose;
  const requestClose = useCallback(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) close.current();
    else setClosing(true);
  }, []);
  useEffect(() => {
    if (!closing) return;
    const el = dialog.current;
    const finish = () => {
      setClosing(false);
      close.current();
    };
    const ended = (event: AnimationEvent) => {
      if (event.target === el && event.animationName === 'category-out') finish();
    };
    el?.addEventListener('animationend', ended);
    el?.addEventListener('animationcancel', ended);
    const fallback = window.setTimeout(finish, 200);
    return () => {
      el?.removeEventListener('animationend', ended);
      el?.removeEventListener('animationcancel', ended);
      window.clearTimeout(fallback);
    };
  }, [closing, dialog]);
  return { closing, requestClose };
}
