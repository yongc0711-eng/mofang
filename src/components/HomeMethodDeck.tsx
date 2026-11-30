import { type CSSProperties, type PointerEvent, type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getUi, setUi } from '../lib/uiState';
import { type MethodId, type SetId } from '../types';

export interface HomeDeckItem {
  id: SetId | '4x4';
  name: string;
  description: string;
  summary?: string;
  done?: number;
  total: number;
  diagram: ReactNode;
}

interface DeckView { index: number; expanded: boolean }
interface Gesture { id: number; index: number; base: string; x: number; y: number; dx: number; dy: number; moved: boolean; time: number; preview?: HTMLElement }
interface Flip { old: number; before: string[]; token: number; keyboard: boolean; duration: number; exitY: number }

const DURATION = 220;
const easing = 'cubic-bezier(.2,.7,.2,1)';
const slideEasing = 'cubic-bezier(.22,.5,.36,1)';
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const stackTransform = (depth: number) => `translateY(${-depth * 6}px) scale(${1 - depth * .03})`;
const atStackPosition = (transform: string, depth: number) => {
  const matrix = transform === 'none' ? new DOMMatrixReadOnly() : new DOMMatrixReadOnly(transform);
  const scale = 1 - depth * .03;
  return Math.abs(matrix.m11 - scale) < .0001 && Math.abs(matrix.m22 - scale) < .0001
    && Math.abs(matrix.m41) < .1 && Math.abs(matrix.m42 + depth * 6) < .1;
};

function Chevron({ up = false }: { up?: boolean }) {
  return <svg className="home-deck-toggle-icon" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d={up ? 'm4 10 4-4 4 4' : 'm4 6 4 4 4-4'} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

/** 首页专用卡堆。只保存内存中的位置；实际入口仍是原来的 router Link。 */
export function HomeMethodDeck({ method, name, items }: { method: MethodId | '4x4'; name: string; items: HomeDeckItem[] }) {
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
  const layoutStarts = useRef<Map<HTMLElement, number> | null>(null);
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
    const preview = cards.current[(drag.index + (drag.dy < 0 ? 1 : count - 1)) % count];
    if (preview && preview !== drag.preview) {
      drag.preview?.removeAttribute('data-preview');
      drag.preview = preview;
      preview.dataset.preview = '';
      card.dataset.held = '';
    }
    card.style.transform = `translateY(${drag.dy}px) ${drag.base}`;
  }

  function clearPreview(drag: Gesture) {
    drag.preview?.removeAttribute('data-preview');
    cards.current[drag.index]?.removeAttribute('data-held');
  }

  useEffect(() => {
    const element = pile.current!;
    const onTouchMove = (event: TouchEvent) => {
      const drag = gesture.current;
      // PointerEvent 的 preventDefault 不会取消浏览器的原生触摸手势。
      // 只接管已识别的纵向翻卡，避免安卓把下一次轻点用于终止原生手势。
      if (drag && Math.abs(drag.dy) > 9 && Math.abs(drag.dy) > Math.abs(drag.dx) * 1.1 && event.cancelable) event.preventDefault();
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
      const shifts = Array.from(starts, ([element, top]) => ({
        element, dy: top - element.getBoundingClientRect().top,
      }));
      const options = { duration: DURATION, easing };
      animations.current = shifts.flatMap(({ element, dy }) => {
        if (element === cards.current[0] && view.expanded) {
          const translate = `0 ${dy}px`;
          return [element.animate([{ translate, opacity: 1 }, { translate, opacity: 0 }], options)];
        }
        return Math.abs(dy) > .5
          ? [element.animate([{ translate: `0 ${dy}px` }, { translate: '0 0' }], { ...options, composite: 'add' })]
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
        target = `translateY(${flip.exitY}px)`;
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
      const y = new DOMMatrixReadOnly(before[old] === 'none' ? undefined : before[old]).m42;
      const distance = pile.current!.clientHeight;
      const exitY = direction === 1 ? Math.min(y, -distance) : Math.max(y, distance);
      const duration = keyboard || !velocity ? DURATION : Math.round(Math.max(120, Math.min(DURATION, 100 / velocity)));
      pending.current = { old, token, keyboard, before, duration, exitY };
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
      const starts = new Map<HTMLElement, number>();
      for (const card of cards.current) {
        if (!card || card.hidden || (card === cards.current[0] && current.current.index !== 0)) continue;
        starts.set(card, card.getBoundingClientRect().top);
      }
      // 二阶下面是整个三阶区；手机上的 CFOP 下面是桥式卡堆。
      let sibling = pile.current?.parentElement?.nextElementSibling;
      while (sibling instanceof HTMLElement) {
        starts.set(sibling, sibling.getBoundingClientRect().top);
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
    if (current.current.expanded || (event.target as Element).closest('.home-deck-expand')) return;
    const before = freezeMotion();
    const index = current.current.index;
    // 手指抓住的卡保留当前帧；其余卡在背后归位，不挡住下一次操作。
    cards.current.forEach((card, cardIndex) => {
      if (!card || cardIndex === index) return;
      const depth = (cardIndex - index + count) % count;
      const target = stackTransform(depth);
      if (before[cardIndex] === target) return;
      card.style.transform = target;
      if (!reducedMotion() && card.animate && !atStackPosition(before[cardIndex], depth)) {
        const animation = card.animate([{ transform: before[cardIndex] }, { transform: target }], { duration: 100, easing });
        animations.current.push(animation);
        void animation.finished.catch(() => {});
      }
    });
    gesture.current = { id: event.pointerId, index, base: before[index], x: event.clientX, y: event.clientY, dx: 0, dy: 0, moved: false, time: performance.now() };
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current;
    if (!drag || drag.id !== event.pointerId) return;
    drag.dx = event.clientX - drag.x;
    drag.dy = event.clientY - drag.y;
    if (Math.hypot(drag.dx, drag.dy) > 9) { drag.moved = true; suppressClick.current = true; }
    if (Math.abs(drag.dy) <= Math.abs(drag.dx) * 1.1 || Math.abs(drag.dy) <= 9) return;
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId);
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
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!drag.moved) {
      const card = cards.current[drag.index];
      if (card) settleCard(card, 100);
      return;
    }
    suppressClick.current = true;
    const velocity = Math.abs(drag.dy) / Math.max(1, performance.now() - drag.time);
    const enough = Math.abs(drag.dy) > 38 || (Math.abs(drag.dy) > 22 && velocity > .45);
    paintDrag(drag); // pointerup 可能早于下一帧，保留最后一个输入位置。
    clearPreview(drag);
    if (!cancelled && enough && Math.abs(drag.dy) > Math.abs(drag.dx) * 1.15) { flip(drag.dy < 0 ? 1 : -1, false, velocity); return; }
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
    if (view.expanded || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat) flip(event.key === 'ArrowUp' ? 1 : -1, true);
  }}>
    <div className="home-deck-header" aria-hidden={!view.expanded} inert={!view.expanded}>
      <h3>{name}</h3>
      <button ref={close} type="button" className="home-deck-close" aria-label={`${name}，收起卡片`} aria-controls={pileId} aria-expanded={view.expanded} onClick={toggle}>收起卡片<Chevron up /></button>
    </div>
    <div ref={pile} className="home-deck-pile" id={pileId} style={{ '--home-deck-items': items.length } as CSSProperties} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={event => release(event)} onPointerCancel={event => release(event, true)} onLostPointerCapture={event => {
      // 触屏的隐式 capture 从子链接转到 pile 时也会冒泡 lost，不能中断新手势。
      if (event.target !== event.currentTarget || event.currentTarget.hasPointerCapture(event.pointerId) || !gesture.current) return;
      clearPreview(gesture.current);
      gesture.current = null; suppressClick.current = true;
      cancelDragFrame();
      const card = cards.current[current.current.index];
      if (card) settleCard(card, 100);
    }} onClickCapture={event => {
      if (!busy.current && (!suppressClick.current || event.detail === 0)) return;
      event.preventDefault(); event.stopPropagation(); suppressClick.current = false;
    }}>
      {[null, ...items].map((item, index) => {
        const depth = (index - view.index + count) % count;
        const available = view.expanded ? !!item : depth === 0;
        const transform = view.expanded && item ? `translateY(calc(${index - 1} * (var(--home-deck-expanded-height) + 8px)))` : stackTransform(depth);
        return <article key={item?.id ?? 'cover'} ref={node => { cards.current[index] = node; }} className={`home-deck-card${item ? '' : ' home-deck-cover'}`} data-cover={!item || undefined} data-set={item?.id} data-depth={view.expanded ? 0 : depth} aria-hidden={!available} inert={!available} hidden={!item && view.expanded && !showExitingCover} style={{ transform, zIndex: view.expanded && motion !== 'layout' ? 1 : 20 - depth }}>
          {item ? <Link to={`/set/${item.id}`} className="set-card">
            <div className="set-body">
              <div className="set-title"><strong>{item.name}</strong><span className="muted small" title={item.summary ? item.description : undefined}>{item.summary ?? item.description}</span></div>
              <span className="muted small">{item.done === undefined ? `${item.total} 条公式` : <>已掌握 {item.done} / {item.total}</>}</span>
              {item.done !== undefined && <div className="progress" aria-hidden="true"><div style={{ width: `${item.total ? item.done / item.total * 100 : 0}%` }} /></div>}
            </div>
            {item.diagram}
          </Link> : <div className="home-deck-cover-body">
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
