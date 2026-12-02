import type { Palette } from '../lib/colorScheme';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { applyMove4, solved4, parseAlg4 } from '../lib/cube4';
import { applyMove2, solved2 } from '../lib/cube2';
import { Timeline, easeMove, type Engine } from '../lib/timeline';
import { PlaybackButtons, PlaybackTrack, PlaybackSpeed, usePlaybackSpeed } from './PlaybackTransport';
import type { CubeFinish, CubeScene } from './CubeScene';
import { CubeSandbox, type SandboxStart } from './CubeSandbox';
import { LoopPicker, PlayerDialog, type LoopRange } from './PlayerTools';

interface Props {
  alg: string;
  setup?: string;
  palette?: Palette;
  /**
   * alg 变化时是否自动从头播放，默认 true。
   * 传 false 时只回到起手并停住，播放交给播放器自己的按钮。
   * 首次进入（挂载）从不自动播放，和这个参数无关。
   */
  autoPlay?: boolean;
  /** 哪些贴纸显示颜色，不传显示全部 */
  mask?: ((id: number) => boolean) | null;
  /** 表面，默认 UV 亮面 */
  finish?: CubeFinish;
  /** 魔方阶数，默认 3 阶 */
  size?: 2 | 3 | 4;
  onStep?: (completed: number) => void;
}

/**
 * 自己画的 3D 播放器：Three.js 只负责渲染（动态加载），播放逻辑全在 Timeline 里。
 * 配色和 2D 图解共用 CSS 变量。
 */
export function CubePlayer({ alg, setup, autoPlay = true, mask = null, finish = 'uv', palette, size = 3, onStep }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const scrubber = useRef<HTMLInputElement>(null);
  const scene = useRef<CubeScene | null>(null);
  const engine = useMemo<Engine | undefined>(
    () => (size === 4 ? { solved: solved4, applyMove: applyMove4, parse: parseAlg4 } : size === 2 ? { solved: solved2, applyMove: applyMove2 } : undefined),
    [size],
  );
  const timeline = useMemo(() => new Timeline(alg, setup, engine), [alg, setup, engine]);
  const tlRef = useRef(timeline);
  tlRef.current = timeline;

  const time = useRef(0);
  const target = useRef<number | null>(null);
  const repeatFrom = useRef<number | null>(null);
  const [loop, setLoop] = useState<LoopRange | null>(null);
  const [selectLoop, setSelectLoop] = useState(false);
  const [sandbox, setSandbox] = useState<(SandboxStart & { step: number }) | null>(null);
  const raf = useRef(0);
  const [speed, changeSpeed] = usePlaybackSpeed();
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [moveIndex, setMoveIndex] = useState(-1);
  const [position, setPosition] = useState<'start' | 'middle' | 'end'>('start');

  const draw = useCallback(() => {
    const tl = tlRef.current;
    const t = time.current;
    const f = tl.frameAt(t);
    scene.current?.render(f.state, f.move, easeMove(f.fraction));
    setMoveIndex(f.moveIndex);
    onStep?.(f.move ? f.moveIndex : f.moveIndex + 1);
    setPosition(t <= 0 ? 'start' : t >= tl.duration ? 'end' : 'middle');
    const input = scrubber.current;
    if (input) {
      input.max = String(tl.duration);
      input.value = String(t);
      input.style.setProperty('--progress', `${tl.duration ? (t / tl.duration) * 100 : 0}%`);
    }
  }, [onStep]);

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current);
    target.current = null;
    repeatFrom.current = null;
    setPlaying(false);
  }, []);

  /** 朝目标时间播放，到了就停 */
  const runTo = useCallback(
    (to: number, repeat: number | null = null) => {
      const wasRunning = target.current !== null;
      target.current = to;
      repeatFrom.current = repeat;
      setPlaying(true);
      if (wasRunning) return;
      let last = performance.now();
      const tick = (now: number) => {
        // 切到后台再回来时，不要一下跳过一大段
        const dt = Math.min(now - last, 100) * speedRef.current;
        last = now;
        const goal = target.current;
        if (goal === null) return;
        const t = time.current;
        const next = t === goal && repeatFrom.current !== null ? repeatFrom.current
          : goal > t ? Math.min(goal, t + dt) : Math.max(goal, t - dt);
        time.current = next;
        draw();
        if (next === goal && repeatFrom.current === null) { stop(); return; }
        raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    },
    [draw, stop],
  );

  const seek = useCallback(
    (t: number) => {
      stop();
      time.current = t;
      draw();
    },
    [draw, stop],
  );

  const togglePlay = () => {
    const tl = tlRef.current;
    if (target.current !== null) {
      stop();
      return;
    }
    const from = loop ? tl.starts[loop.first - 1] : 0;
    const to = loop ? tl.starts[loop.last] : tl.duration;
    if (time.current < from || time.current >= to) time.current = from;
    runTo(to, loop ? from : null);
  };

  /** 转动中再点一次，就在当前目标的基础上多走一步，点几次走几步 */
  const step = (direction: 1 | -1) => {
    const tl = tlRef.current;
    const from = repeatFrom.current === null ? target.current ?? time.current : time.current;
    runTo(direction === 1 ? tl.nextBoundary(from) : tl.prevBoundary(from));
  };

  useEffect(() => {
    let cancelled = false;
    let created: CubeScene | null = null;
    import('./CubeScene')
      .then(({ CubeScene: Scene }) => {
        if (cancelled || !host.current) return;
        created = new Scene(host.current, finishRef.current, size);
        created.setMask(maskRef.current);
        created.setPalette(paletteRef.current);
        scene.current = created;
        setReady(true);
        draw();
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf.current);
      target.current = null;
      created?.dispose();
      scene.current = null;
    };
    // 场景仅在挂载及尺寸变化时重建
  }, [size]);

  const paletteRef = useRef(palette);
  paletteRef.current = palette;
  useEffect(() => { scene.current?.setPalette(palette); }, [palette]);

  const maskRef = useRef(mask);
  maskRef.current = mask;
  useEffect(() => {
    scene.current?.setMask(mask);
  }, [mask]);

  const finishRef = useRef(finish);
  finishRef.current = finish;
  useEffect(() => {
    scene.current?.setFinish(finish);
  }, [finish]);

// 切换公式时回到起手；autoPlay 为 true 才接着播放
  const shown = useRef(timeline);
  useEffect(() => {
    // 和上次相同就什么都不做：首次进入不自动播放，开发模式下 effect 重跑也不会误触发
    if (shown.current === timeline) return;
    const previous = shown.current;
    shown.current = timeline;
    setLoop(null);
    setSelectLoop(false);
    setSandbox(null);
    // 同一起手的接续只延伸/截短时间线，保留当前帧与播放位置，不重算成公式的逆。
    if (setup !== undefined && previous.states[0].every((id, i) => id === timeline.states[0][i]) &&
        previous.moves.slice(0, Math.min(previous.moves.length, timeline.moves.length)).every((m, i) => m.base === timeline.moves[i].base && m.amount === timeline.moves[i].amount)) {
      const wasPlaying = target.current !== null;
      seek(Math.min(time.current, timeline.duration));
      if (wasPlaying) runTo(timeline.duration);
      return;
    }
    seek(0);
    if (autoPlay) runTo(tlRef.current.duration);
  }, [timeline, setup, autoPlay, seek, runTo]);

  const tryFromHere = () => {
    if (!scene.current) return;
    const frame = timeline.frameAt(time.current);
    const completed = frame.move ? frame.moveIndex : frame.moveIndex + 1;
    seek(timeline.starts[completed]);
    setSandbox({ step: completed, state: timeline.states[completed], view: scene.current.getView(), mask, palette });
  };

  const atStart = position === 'start';
  const atEnd = position === 'end';
  const tokens = useMemo(
    () => timeline.moves.map((m) => m.base + (m.amount === 1 ? '' : m.amount === 2 ? '2' : "'")),
    [timeline],
  );
  if (error) return <div className="player player-error">这台设备无法显示 3D 魔方</div>;

  const loading = <div className="player-loading"><span className="spinner" aria-hidden="true" />正在加载 3D 魔方…</div>;
  return (
    <div className="player" data-size={size === 3 ? undefined : size}>
      <div className="player-viewport">
        {size === 2
          ? <div className="player-stage"><div className="player-scene" ref={host}>{loading}</div></div>
          : <div className="player-stage" ref={host}>{loading}</div>}
      </div>
      {sandbox && <PlayerDialog title={sandbox.step ? `第 ${sandbox.step} 步后试转` : '从起手试转'} onClose={() => setSandbox(null)}>
        <CubeSandbox size={size} start={sandbox} />
      </PlayerDialog>}
      {selectLoop && <PlayerDialog title="分段循环" closeLabel="关闭" onClose={() => setSelectLoop(false)}>
        <LoopPicker tokens={tokens} initial={loop ?? { first: Math.max(1, moveIndex + 1), last: tokens.length }}
          onStart={range => {
            setLoop(range);
            setSelectLoop(false);
            const start = timeline.starts[range.first - 1];
            seek(start);
            runTo(timeline.starts[range.last], start);
          }} onClear={loop ? () => { setLoop(null); setSelectLoop(false); } : undefined} />
      </PlayerDialog>}

      <PlaybackTrack tokens={tokens} moveIndex={moveIndex} loop={loop} />

      <input
        ref={scrubber}
        className="player-scrubber"
        type="range"
        min={0}
        max={timeline.duration}
        step={1}
        defaultValue={0}
        disabled={!ready}
        aria-label="播放进度"
        onChange={(e) => seek(Number(e.target.value))}
      />

      <PlaybackButtons ready={ready} atStart={atStart} atEnd={atEnd} playing={playing}
        onStart={() => seek(0)} onPrev={() => step(-1)} onPlay={togglePlay}
        onNext={() => step(1)} onEnd={() => seek(timeline.duration)} />

      <div className="player-bar">
        <div className="player-tools">
          <button type="button" className="chip" aria-label="从这一步试转" disabled={!ready} onClick={tryFromHere}>试转</button>
          <button type="button" className="chip" aria-label="分段循环" aria-pressed={loop !== null}
            disabled={!ready || !tokens.length} onClick={() => { stop(); setSelectLoop(true); }}>分段</button>
        </div>
        <PlaybackSpeed speed={speed} changeSpeed={changeSpeed} />
      </div>
    </div>
  );
}
