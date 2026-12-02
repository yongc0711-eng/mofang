import { useLayoutEffect, useRef, useState } from 'react';
import { formatAlgToken } from './AlgText';
import type { LoopRange } from './PlayerTools';

const SPEEDS = [0.5, 1, 1.5, 2];
const SPEED_KEY = 'mofang.player.speed';

function loadSpeed(): number {
  try {
    const v = Number(localStorage.getItem(SPEED_KEY));
    return SPEEDS.includes(v) ? v : 1;
  } catch {
    return 1;
  }
}

export function usePlaybackSpeed() {
  const [speed, setSpeed] = useState(loadSpeed);
  const changeSpeed = (v: number) => {
    setSpeed(v);
    try {
      localStorage.setItem(SPEED_KEY, String(v));
    } catch {
      // 记不住速度不影响播放
    }
  };

  return [speed, changeSpeed] as const;
}

export function PlaybackTrack({ tokens, moveIndex, loop }: {
  tokens: readonly string[]; moveIndex: number; loop?: LoopRange | null;
}) {
  const moveTrack = useRef<HTMLOListElement>(null);
  useLayoutEffect(() => {
    const track = moveTrack.current;
    if (!track || track.scrollHeight <= track.clientHeight) return;
    const step = track.children[moveIndex] as HTMLElement | undefined;
    if (!step) {
      track.scrollTop = 0;
      return;
    }
    if (step.offsetTop < track.scrollTop) track.scrollTop = step.offsetTop;
    const bottom = step.offsetTop + step.offsetHeight;
    if (bottom > track.scrollTop + track.clientHeight) track.scrollTop = bottom - track.clientHeight;
  }, [moveIndex, tokens]);

  return (
    <ol className="move-track" aria-label="公式步骤" ref={moveTrack} tabIndex={0}>
      {tokens.map((m, i) => (
        <li key={`${i}-${m}`} data-loop={loop && i + 1 >= loop.first && i + 1 <= loop.last || undefined}
          className={i === moveIndex ? 'move-now' : i < moveIndex ? 'move-done' : ''}>
          {formatAlgToken(m)}
        </li>
      ))}
    </ol>
  );
}

interface PlaybackButtonProps {
  ready: boolean;
  atStart: boolean;
  atEnd: boolean;
  playing: boolean;
  startLabel?: string;
  onStart: () => void;
  onPrev: () => void;
  onPlay: () => void;
  onNext: () => void;
  onEnd: () => void;
}

export function PlaybackButtons({ ready, atStart, atEnd, playing, startLabel = '回到开头',
  onStart, onPrev, onPlay, onNext, onEnd }: PlaybackButtonProps) {
  return (
    <div className="player-controls">
      <button type="button" className="ctl" disabled={!ready || atStart} onClick={onStart} aria-label={startLabel}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14M19 5l-9 7 9 7z" /></svg>
      </button>
      <button type="button" className="ctl" disabled={!ready || atStart} onClick={onPrev} aria-label="上一步">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-8 7 8 7" /></svg>
      </button>
      <button type="button" className="ctl ctl-main" disabled={!ready} onClick={onPlay} aria-label={playing ? '暂停' : '播放'}>
        {playing ? (
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" /></svg>
        )}
      </button>
      <button type="button" className="ctl" disabled={!ready || atEnd} onClick={onNext} aria-label="下一步">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l8 7-8 7" /></svg>
      </button>
      <button type="button" className="ctl" disabled={!ready || atEnd} onClick={onEnd} aria-label="跳到结尾">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5v14M5 5l9 7-9 7z" /></svg>
      </button>
    </div>
  );
}

export function PlaybackSpeed({ speed, changeSpeed }: { speed: number; changeSpeed: (speed: number) => void }) {
  return (
    <div className="speed" role="group" aria-label="播放速度">
      {SPEEDS.map((v) => (
        <button type="button" key={v} className={speed === v ? 'speed-on' : ''} aria-pressed={speed === v} onClick={() => changeSpeed(v)}>
          {v}x
        </button>
      ))}
    </div>
  );
}
