import { AppIcon } from './AppIcon';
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
        <AppIcon name="first" />
      </button>
      <button type="button" className="ctl" disabled={!ready || atStart} onClick={onPrev} aria-label="上一步">
        <AppIcon name="chevron-left" />
      </button>
      <button type="button" className="ctl ctl-main" disabled={!ready} onClick={onPlay} aria-label={playing ? '暂停' : '播放'}>
        <AppIcon name={playing ? 'pause' : 'play'} />
      </button>
      <button type="button" className="ctl" disabled={!ready || atEnd} onClick={onNext} aria-label="下一步">
        <AppIcon name="chevron-right" />
      </button>
      <button type="button" className="ctl" disabled={!ready || atEnd} onClick={onEnd} aria-label="跳到结尾">
        <AppIcon name="last" />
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
