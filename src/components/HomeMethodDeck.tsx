import { type CSSProperties, type PointerEvent, type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppIcon } from './AppIcon';
import { getUi, setUi } from '../lib/uiState';
import type { FormulaCollection } from '../data/formulaCollections';
import type { MethodId, SetId } from '../types';

type DeckMethod = MethodId | 'big-cubes' | 'side-events';

export interface HomeDeckItem {
  id: SetId | '4x4' | FormulaCollection['id'];
  to?: string;
  name: string;
  description: string;
  summary?: string;
  done?: number;
  total: number;
  diagram: ReactNode;
}

interface DeckView { index: number; expanded: boolean }
interface Gesture {
  id: number; index: number; x: number; y: number; dx: number; time: number;
  axis: 'pending' | 'page' | 'card'; base: string; preview?: HTMLElement;
}
interface Flip { old: number; before: string[]; token: number; keyboard: boolean; duration: number; exitX: number }

const DURATION = 220;
const easing = 'cubic-bezier(.2,.7,.2,1)';
const slideEasing = 'cubic-bezier(.22,.5,.36,1)';
const SIZE_BADGE: Record<DeckMethod, string> = {
  '2x2': '2×2',
  cfop: '三阶',
  roux: '三阶',
  'big-cubes': '4–7 阶',
  'side-events': 'WCA',
};
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const stackTransform = (depth: number) => `translateY(${-depth * 6}px) scale(${1 - depth * .03})`;
const atStackPosition = (transform: string, depth: number) => {
  const matrix = transform === 'none' ? new DOMMatrixReadOnly() : new DOMMatrixReadOnly(transform);
  const scale = 1 - depth * .03;
  return Math.abs(matrix.m11 - scale) < .0001 && Math.abs(matrix.m22 - scale) < .0001
    && Math.abs(matrix.m41) < .1 && Math.abs(matrix.m42 + depth * 6) < .1;
};

function Chevron({ up = false }: { up?: boolean }) {
  return <AppIcon name={up ? 'chevron-up' : 'chevron-down'} size={14} className="home-deck-toggle-icon" />;
}

/** 首页专用卡堆。只保存内存中的位置；实际入口仍是原来的 router Link。 */
export function HomeMethodDeck({ method, name, items }: { method: DeckMethod; name: string; items: HomeDeckItem[] }) {
  const key = `home-deck:${method}`;
  const count = items.length + 1;
  const [view, setView] = useState<DeckView>(() => {
    const saved = getUi<DeckView>(key, { index: 0, expanded: false });
    return { index: Math.max(0, Math.min(items.length, saved.index)), expanded: saved.expanded };
  });
  const current = useRef(view);
  const [motion, setMotion] = useState<'idle' | 'flip' | 'layout'>('idle');
  const [announcement, setAnnouncement] = useState<string | null>(null);
  const busy = useRef(false); // 仅展开/收起改变布局时互斥，翻卡不锁输入。
  const pile = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLElement | null)[]>([]);
  const close = useRef<HTMLButtonElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);
  const pending = useRef<Flip | null>(null);
  const layoutStarts = useRef<Map<HTMLElement, { left: number; top: number }> | null>(null);
  const focusAfterRender = useRef<'toggle' | 'flip' | null>(null);
  const animations = useRef<Animation[]>([]);
  const rebound = useRef<Animation | null>(null);
  const leaving = useRef<HTMLElement | null>(null);
  const dragFrame = useRef<number | null>(null);
  const generation = useRef(0);
  const pileId = useId();

  function commit(next: DeckView) {
    current.current = next;
    setUi(key, next);
    setView(next);
  }

  function focusCurrent() {
    const card = cards.current[current.current.index];
    card?.querySelector<HTMLElement>('.set-card, .home-deck-expand')?.focus({ preventScroll: true });
  }

  function finish(token: number) {
    if (generation.current !== token) return;
    busy.current = false;
    animations.current = [];
    leaving.current?.removeAttribute('data-leaving');
    leaving.current = null;
    setMotion('idle');
  }

  function cancelDragFrame() {
    if (dragFrame.current !== null) cancelAnimationFrame(dragFrame.current);
    dragFrame.current = null;
  }

  /** 从屏幕上的当前帧接管，不能 cancel 后跳到旧动画的终点。 */
  function freezeMotion(): string[] {
    const interrupted = [...animations.current, rebound.current].some(animation =>
      animation?.playState === 'running' || animation?.playState === 'paused');
    const before = cards.current.map(card => {
      if (!card) return 'none';
      return interrupted ? getComputedStyle(card).transform : card.style.transform;
    });
    generation.current += 1;
    pending.current = null;
    focusAfterRender.current = null;
    cancelDragFrame();
    animations.current.forEach(animation => animation.cancel());
    rebound.current?.cancel();
    animations.current = [];
    rebound.current = null;
    leaving.current?.removeAttribute('data-leaving');
    leaving.current = null;
    if (interrupted) cards.current.forEach((card, index) => { if (card) card.style.transform = before[index]; });
    setMotion('idle');
    return before;
  }

  function settleCard(card: HTMLElement, duration: number) {
    const from = getComputedStyle(card).transform;
    card.style.transform = stackTransform(0);
    if (!reducedMotion() && card.animate && !atStackPosition(from, 0)) {
      rebound.current = card.animate([{ transform: from }, { transform: stackTransform(0) }], { duration, easing });
      void rebound.current.finished.catch(() => {});
    }
  }

  function paintDrag(drag: Gesture) {
    const card = cards.current[drag.index];
    if (!card) return;
    const preview = cards.current[(drag.index + (drag.dx < 0 ? 1 : count - 1)) % count];
    if (preview && preview !== drag.preview) {
      drag.preview?.removeAttribute('data-preview');
      drag.preview = preview;
      preview.dataset.preview = '';
      card.dataset.held = '';
    }
    card.style.transform = `translateX(${drag.dx}px) ${drag.base}`;
  }

  function clearPreview(drag: Gesture) {
    drag.preview?.removeAttribute('data-preview');
    cards.current[drag.index]?.removeAttribute('data-held');
  }

  useEffect(() => {
    const element = pile.current!;
    const onTouchMove = (event: TouchEvent) => {
      // 横滑归卡堆后结束浏览器这次手势，下一次轻点即可进入分组。
      if (gesture.current?.axis === 'card' && event.touches.length === 1 && event.cancelable) event.preventDefault();
    };
    element.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => element.removeEventListener('touchmove', onTouchMove);
  }, []);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => {
      if (!preference.matches) return;
      animations.current.forEach(animation => animation.finish());
      rebound.current?.finish();
    };
    preference.addEventListener('change', onChange);
    return () => {
      generation.current += 1;
      cancelDragFrame();
      animations.current.forEach(animation => animation.cancel());
      rebound.current?.cancel();
      preference.removeEventListener('change', onChange);
    };
  }, []);

  useLayoutEffect(() => {
    if (focusAfterRender.current && (view.expanded || motion === 'idle')) {
      const request = focusAfterRender.current;
      focusAfterRender.current = null;
      if (request === 'flip') focusCurrent();
      else if (view.expanded) close.current?.focus({ preventScroll: true });
      else cards.current[view.index]?.querySelector<HTMLButtonElement>('.home-deck-expand')?.focus({ preventScroll: true });
    }
    const starts = layoutStarts.current;
    if (starts) {
      layoutStarts.current = null;
      const token = generation.current;
      // 先读完新布局，再统一开启动画；后续帧不改变文档流。
      const shifts = Array.from(starts, ([element, start]) => {
        const rect = element.getBoundingClientRect();
        return { element, dx: start.left - rect.left, dy: start.top - rect.top };
      });
      const options = { duration: DURATION, easing };
      animations.current = shifts.flatMap(({ element, dx, dy }) => {
        if (element === cards.current[0] && view.expanded) {
          const translate = `${dx}px ${dy}px`;
          return [element.animate([{ translate, opacity: 1 }, { translate, opacity: 0 }], options)];
        }
        return Math.abs(dx) > .5 || Math.abs(dy) > .5
          ? [element.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { ...options, composite: 'add' })]
          : [];
      });
      const entering = view.expanded ? close.current?.parentElement : cards.current[view.index];
      if (entering) animations.current.push(entering.animate([{ opacity: 0 }, { opacity: 1 }], options));
      void Promise.all(animations.current.map(animation => animation.finished.catch(() => {}))).then(() => finish(token));
      return;
    }
    const flip = pending.current;
    if (!flip) return;
    pending.current = null;
    animations.current = cards.current.flatMap((card, index) => {
      if (!card) return [];
      let target = card.style.transform;
      if (index === flip.old) {
        // 旧卡完全滑出裁切区后再回到堆内，运动中只插值 transform。
        leaving.current = card;
        card.dataset.leaving = '';
        target = `translateX(${flip.exitX}px)`;
      }
      return [card.animate([{ transform: flip.before[index] }, { transform: target }], {
        duration: flip.duration, easing: index === flip.old ? slideEasing : easing,
      })];
    });
    void Promise.all(animations.current.map(animation => animation.finished.catch(() => {}))).then(() => {
      if (generation.current !== flip.token) return;
      if (flip.keyboard) focusAfterRender.current = 'flip';
      finish(flip.token);
    });
  }, [view, motion]);

  function flip(direction: number, keyboard = false, velocity = 0) {
    if (busy.current || current.current.expanded) return;
    const before = freezeMotion();
    const old = current.current.index;
    const index = (old + direction + count) % count;
    const token = ++generation.current;
    const animate = !reducedMotion() && !!cards.current[0]?.animate;
    if (animate) {
      const x = new DOMMatrixReadOnly(before[old] === 'none' ? undefined : before[old]).m41;
      const distance = pile.current!.clientWidth;
      const exitX = direction === 1 ? Math.min(x, -distance) : Math.max(x, distance);
      const duration = keyboard || !velocity ? DURATION : Math.round(Math.max(120, Math.min(DURATION, 100 / velocity)));
      pending.current = { old, token, keyboard, before, duration, exitX };
      setMotion('flip');
    }
    commit({ ...current.current, index });
    setAnnouncement(`${name}，${index === 0 ? '封面' : items[index - 1].name}，第 ${index + 1} 张，共 ${count} 张`);
    // reduced-motion 没有动画后的回调，焦点在下一次布局提交时恢复。
    if (keyboard && !animate) focusAfterRender.current = 'flip';
  }

  function toggle() {
    if (busy.current) return;
    const animate = !reducedMotion() && !!pile.current?.animate;
    if (animate) {
      const starts = new Map<HTMLElement, { left: number; top: number }>();
      for (const card of cards.current) {
        if (!card || card.hidden || (card === cards.current[0] && current.current.index !== 0)) continue;
        const rect = card.getBoundingClientRect();
        starts.set(card, { left: rect.left, top: rect.top });
      }
      const deckEl = pile.current?.parentElement;
      let sibling = deckEl?.parentElement?.firstElementChild;
      while (sibling instanceof HTMLElement) {
        if (sibling !== deckEl) {
          const rect = sibling.getBoundingClientRect();
          starts.set(sibling, { left: rect.left, top: rect.top });
        }
        sibling = sibling.nextElementSibling;
      }
      layoutStarts.current = starts;
    }
    freezeMotion();
    suppressClick.current = false;
    const expanded = !current.current.expanded;
    if (animate) {
      busy.current = true;
      setMotion('layout');
    }
    focusAfterRender.current = 'toggle';
    commit({ ...current.current, expanded });
    setAnnouncement(expanded ? `${name}，已展开全部 ${items.length} 个分组` : `${name}，卡片已收起`);
  }

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (busy.current || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
    suppressClick.current = false;
    if (current.current.expanded) return;
    gesture.current = {
      id: event.pointerId, index: current.current.index, x: event.clientX, y: event.clientY,
      dx: 0, time: performance.now(), axis: 'pending', base: '',
    };
  }

  function startCardDrag(drag: Gesture) {
    const before = freezeMotion();
    drag.base = before[drag.index];
    // 手指抓住的卡保留当前帧；其余卡在背后归位，不挡住下一次操作。
    cards.current.forEach((card, cardIndex) => {
      if (!card || cardIndex === drag.index) return;
      const depth = (cardIndex - drag.index + count) % count;
      const target = stackTransform(depth);
      if (before[cardIndex] === target) return;
      card.style.transform = target;
      if (!reducedMotion() && card.animate && !atStackPosition(before[cardIndex], depth)) {
        const animation = card.animate([{ transform: before[cardIndex] }, { transform: target }], { duration: 100, easing });
        animations.current.push(animation);
        void animation.finished.catch(() => {});
      }
    });
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current;
    if (!drag || drag.id !== event.pointerId || drag.axis === 'page') return;
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      release(event, true);
      return;
    }
    drag.dx = event.clientX - drag.x;
    if (drag.axis === 'pending') {
      const dx = Math.abs(drag.dx), dy = Math.abs(event.clientY - drag.y);
      if (Math.max(dx, dy) < 10) return;
      suppressClick.current = true;
      if (dy >= dx) {
        drag.axis = 'page';
        return;
      }
      // 略偏横的斜滑先等方向明确，避免手指的一点抖动抢走页面滚动。
      if (dx - dy < 8) return;
      drag.axis = 'card';
      startCardDrag(drag);
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (dragFrame.current === null) dragFrame.current = requestAnimationFrame(() => {
      dragFrame.current = null;
      if (gesture.current === drag) paintDrag(drag);
    });
    if (event.cancelable) event.preventDefault();
  }

  function release(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    const drag = gesture.current;
    if (!drag || drag.id !== event.pointerId) return;
    gesture.current = null;
    cancelDragFrame();
    if (drag.axis !== 'card') return;
    if (event.currentTarget.hasPointerCapture(drag.id)) event.currentTarget.releasePointerCapture(drag.id);
    if (!cancelled) drag.dx = event.clientX - drag.x;
    const distance = Math.abs(drag.dx);
    const velocity = distance / Math.max(1, performance.now() - drag.time);
    const enough = distance > 38 || (distance > 22 && velocity > .45);
    paintDrag(drag); // pointerup 可能早于下一帧，保留最后一个输入位置。
    clearPreview(drag);
    if (!cancelled && enough) { flip(drag.dx < 0 ? 1 : -1, false, velocity); return; }
    const card = cards.current[drag.index];
    if (!card) return;
    settleCard(card, 150);
  }

  const showExitingCover = view.expanded && view.index === 0 && motion === 'layout';
  function footer(cardIndex: number) {
    return <div className="home-deck-footer" hidden={view.expanded && !(cardIndex === 0 && showExitingCover)}>
      <span className="home-deck-position" role="img" aria-label={`第 ${cardIndex + 1} 张，共 ${count} 张，循环翻阅`}>
        <span className="home-deck-dots" aria-hidden="true">{Array.from({ length: count }, (_, index) => <span key={index} className={index === cardIndex ? 'home-deck-dot current' : 'home-deck-dot'} />)}</span>
        <span aria-hidden="true">{cardIndex + 1} / {count}</span>
      </span>
      <button className="home-deck-expand" type="button" aria-label={`${name}，展开全部分组`} aria-controls={pileId} aria-expanded={view.expanded} disabled={motion === 'layout'} onClick={toggle}>展开全部<Chevron /></button>
    </div>;
  }

  return <section className="home-method-deck" aria-label={`${name}卡堆`} data-method={method} data-index={view.index} data-expanded={view.expanded} data-motion={motion} aria-busy={motion !== 'idle'} onKeyDown={event => {
    if (view.expanded || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    if (!event.repeat) flip(event.key === 'ArrowRight' ? 1 : -1, true);
  }}>
    <div className="home-deck-header" aria-hidden={!view.expanded} inert={!view.expanded}>
      <h3>{name}</h3>
      <button ref={close} type="button" className="home-deck-close" aria-label={`${name}，收起卡片`} aria-controls={pileId} aria-expanded={view.expanded} onClick={toggle}>收起卡片<Chevron up /></button>
    </div>
    <div ref={pile} className="home-deck-pile" id={pileId} style={{ '--home-deck-items': items.length } as CSSProperties} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={event => release(event)} onPointerCancel={event => release(event, true)} onLostPointerCapture={event => {
      // 触屏的隐式 capture 从子链接转到 pile 时也会冒泡 lost，不能中断新手势。
      if (event.target === event.currentTarget && !event.currentTarget.hasPointerCapture(event.pointerId)) release(event, true);
    }} onClickCapture={event => {
      if (!busy.current && (!suppressClick.current || event.detail === 0)) return;
      event.preventDefault(); event.stopPropagation(); suppressClick.current = false;
    }}>
      {[null, ...items].map((item, index) => {
        const depth = (index - view.index + count) % count;
        const available = view.expanded ? !!item : depth === 0;
        const transform = view.expanded && item ? `translateY(calc(${index - 1} * (var(--home-deck-expanded-height) + 8px)))` : stackTransform(depth);
        return <article key={item?.id ?? 'cover'} ref={node => { cards.current[index] = node; }} className={`home-deck-card${item ? '' : ' home-deck-cover'}`} data-cover={!item || undefined} data-set={item?.id} data-depth={view.expanded ? 0 : depth} aria-hidden={!available} inert={!available} hidden={!item && view.expanded && !showExitingCover} style={{ transform, zIndex: view.expanded && motion !== 'layout' ? 1 : 20 - depth }}>
          {item ? <Link to={item.to ?? `/set/${item.id}`} className="set-card" draggable={view.expanded ? undefined : false}>
            <div className="set-body">
              <div className="set-title"><strong>{item.name}</strong><span className="muted small" title={item.summary ? item.description : undefined}>{item.summary ?? item.description}</span></div>
              <span className="muted small">{item.done === undefined ? `${item.total} 条公式` : <>已掌握 {item.done} / {item.total}</>}</span>
              {item.done !== undefined && <div className="progress" aria-hidden="true"><div style={{ width: `${item.total ? item.done / item.total * 100 : 0}%` }} /></div>}
            </div>
            {item.diagram}
          </Link> : <div className="home-deck-cover-body">
            <div className="home-cover-plate">
              <span className="home-deck-eyebrow">{SIZE_BADGE[method]}</span>
              <div className="home-cover-specimen" aria-hidden="true">{items[0]?.diagram}</div>
            </div>
            <div className="home-deck-cover-title"><h3>{name}</h3><span>{items.length} 组 · {items.reduce((sum, entry) => sum + entry.total, 0)} 个情形</span></div>
            <p>{items.map(entry => entry.name).join(' · ')}</p>
          </div>}
          {footer(index)}
        </article>;
      })}
    </div>
    <span className="home-deck-status" role="status" aria-live="polite">{announcement}</span>
  </section>;
}
