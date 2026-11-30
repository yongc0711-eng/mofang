import { useLayoutEffect, useRef } from 'react';

/** 只在同一页切换内容时播放；保留子树、焦点和滚动位置。 */
export function useContentReveal<T extends HTMLElement>(selection: string | number | boolean) {
  const ref = useRef<T>(null);
  const previous = useRef(selection);
  useLayoutEffect(() => {
    if (previous.current === selection) return;
    previous.current = selection;
    const node = ref.current;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!node?.animate || media.matches) return;
    const animation = node.animate([
      { opacity: .65, transform: 'translateY(3px)' },
      { opacity: 1, transform: 'none' },
    ], { duration: 140, easing: 'ease-out' });
    const cancel = () => animation.cancel();
    media.addEventListener('change', cancel);
    return () => {
      media.removeEventListener('change', cancel);
      cancel();
    };
  }, [selection]);
  return ref;
}
