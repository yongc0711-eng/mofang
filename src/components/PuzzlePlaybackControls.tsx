import type { CSSProperties, ReactNode } from 'react';
import { PlaybackButtons, PlaybackSpeed, PlaybackTrack } from './PlaybackTransport';

interface Props {
  moves: readonly string[];
  step: number;
  playing: boolean;
  ready?: boolean;
  onSeek: (step: number) => void;
  onPlay: () => void;
  speed: number;
  onSpeed: (speed: number) => void;
  extra?: ReactNode;
}

export function PuzzlePlaybackControls({ moves, step, playing, ready = true, onSeek, onPlay,
  speed, onSpeed, extra }: Props) {
  return <>
    <PlaybackTrack tokens={moves} moveIndex={step - 1} />
    <input className="player-scrubber" type="range" min={0} max={moves.length} value={step}
      aria-label="播放进度" aria-valuetext={`第 ${step} / ${moves.length} 步`}
      style={{ '--progress': `${moves.length ? step * 100 / moves.length : 0}%` } as CSSProperties}
      disabled={!ready} onChange={event => onSeek(Number(event.target.value))} />
    <PlaybackButtons ready={ready} playing={playing} atStart={step === 0} atEnd={step === moves.length}
      startLabel="回到起手" onStart={() => onSeek(0)} onPrev={() => onSeek(step - 1)}
      onPlay={onPlay} onNext={() => onSeek(step + 1)} onEnd={() => onSeek(moves.length)} />
    <div className="player-bar">
      <div className="player-tools">{extra || <span className="small muted">{step} / {moves.length} 步</span>}</div>
      <PlaybackSpeed speed={speed} changeSpeed={onSpeed} />
    </div>
  </>;
}
