import { AppIcon } from './AppIcon';
import { useEffect, useMemo, useState } from 'react';
import {
  clockCornerNames, clockCorners, clockIsSolved, clockPreparedFrame, clockTimeline, flipClock, solvedClock,
  toggleClockPin, turnClockWheel, type ClockCorner, type ClockState,
} from '../lib/clockPuzzle';
import { PuzzlePlaybackControls } from './PuzzlePlaybackControls';
import { usePlaybackSpeed } from './PlaybackTransport';
import './clockModel.css';
import { ClockDialInk } from './ClockDialInk';

type BoardProps = { state: ClockState; className: string; onPin?: (corner: ClockCorner) => void };
function ClockBoard({ state, className, onPin }: BoardProps) {
  return <div className={'clock-stage ' + className} data-side={state.side === 0 ? 'front' : 'back'} data-solved={clockIsSolved(state)}>
    <div className={'clock-solid' + (state.side ? ' clock-turned' : '')}>
      {[-4, 0, 4].map(depth => <span key={depth} aria-hidden="true" className="clock-rim" style={{ transform: `translateZ(${depth}px)` }} />)}
      {([0, 1] as const).map(side => {
        const face = side === state.side ? state : flipClock(state);
        return <div key={side} className={'clock-face' + (side === 1 ? ' clock-back' : '')}
          aria-hidden={side !== state.side} inert={side !== state.side} data-face={side === 0 ? 'front' : 'back'}>
          {state.dials[side].map((hour, index) => <div key={index} data-hour={hour}
            className="clock-dial" role="img" aria-label={`第${Math.floor(index / 3) + 1}行第${index % 3 + 1}列 · ${hour || 12}点`}>
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <ClockDialInk hour={hour} />
            </svg>
          </div>)}
          {clockCorners.map(corner => {
            const raised = Boolean(face.pins & (1 << corner));
            const props = { className: 'clock-pin', 'data-corner': corner, 'data-raised': raised };
            return onPin ? <button key={corner} {...props} type="button" aria-label={clockCornerNames[corner] + '销'}
              aria-pressed={raised} onClick={() => onPin(corner)} />
              : <span key={corner} {...props} aria-hidden="true" />;
          })}
        </div>;
      })}
    </div>
  </div>;
}

function FreeClock({ trialAlg }: { trialAlg?: string }) {
  const start = useMemo(() => trialAlg ? clockPreparedFrame(clockTimeline(trialAlg), 0) : solvedClock(), [trialAlg]);
  const [history, setHistory] = useState<ClockState[]>(() => [start]);
  const [wheel, setWheel] = useState<ClockCorner>(0);
  const state = history[history.length - 1];
  const change = (apply: (clock: ClockState) => ClockState) =>
    setHistory(old => [...old, apply(old[old.length - 1])]);
  return <section className="clock-model sandbox-layout" aria-label="魔表自由试转">
    <div className="sandbox-view">
      <ClockBoard className="sandbox-stage" state={state} onPin={corner => change(s => toggleClockPin(s, corner))} />
      <div className="sandbox-history" role="status"><span>已转 {history.length - 1} 步</span>
        <small>{state.side ? '背面' : '正面'} · {clockIsSolved(state) ? '已复原' : '试转中'}</small>
      </div>
      <p className="sandbox-gesture">点表盘之间的销切换联动范围</p>
    </div>
    <div className="sandbox-controls">
      <div className="sandbox-toolbar">
        <div className="sandbox-modifier clock-wheels">
          <span className="sandbox-control-label" aria-hidden="true">拨轮</span>
          <div className="sandbox-suffix" role="group" aria-label="选择拨轮">
            {clockCorners.map(corner => <button type="button" className="btn" key={corner}
              aria-label={clockCornerNames[corner] + '轮'} aria-pressed={wheel === corner}
              onClick={() => setWheel(corner)}>{clockCornerNames[corner]}</button>)}
          </div>
        </div>
      </div>
      <div className="sandbox-keys">
        <button type="button" className="btn" aria-label="逆时针 −1" onClick={() => change(s => turnClockWheel(s, wheel, -1))}>−1</button>
        <button type="button" className="btn" aria-label="顺时针 +1" onClick={() => change(s => turnClockWheel(s, wheel, 1))}>+1</button>
        <button type="button" className="btn" onClick={() => change(flipClock)}>翻面</button>
      </div>
      <div className="sandbox-footer">
        <div className="sandbox-actions">
          <button type="button" className="btn" disabled={history.length === 1}
            onClick={() => setHistory(old => old.length > 1 ? old.slice(0, -1) : old)}><AppIcon name="undo" size={15} />撤销</button>
          <button type="button" className="btn" onClick={() => setHistory([solvedClock()])}><AppIcon name="reset" size={15} />复原</button>
          {trialAlg && <button type="button" className="btn" onClick={() => setHistory([start])}>回到起手</button>}
        </div>
      </div>
    </div>
  </section>;
}

function ClockDemo({ alg }: { alg: string }) {
  const timeline = useMemo(() => clockTimeline(alg), [alg]);
  const { moves } = timeline;
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, changeSpeed] = usePlaybackSpeed();
  const [inspectBack, setInspectBack] = useState(false);
  const next = moves[step];
  const prepared = clockPreparedFrame(timeline, step);
  const shown = inspectBack ? flipClock(prepared) : prepared;

  useEffect(() => {
    if (!playing) return;
    const tick = window.setTimeout(() => {
      const index = step + 1;
      setStep(index);
      if (index === moves.length) setPlaying(false);
    }, 650 / speed);
    return () => window.clearTimeout(tick);
  }, [step, playing, moves.length, speed]);

  function go(index: number) {
    setPlaying(false);
    setInspectBack(false);
    setStep(index);
  }
  function play() {
    setInspectBack(false);
    if (step === moves.length) setStep(0);
    setPlaying(!playing);
  }
  return <section className="clock-model player" aria-label="魔表公式演示">
    <div className="player-viewport"><ClockBoard state={shown} className="player-stage" /></div>
    <p className="sr-only" role="status">
      {shown.side ? '背面' : '正面'} · 第 {step} / {moves.length} 步 · {next ? `下一步 ${next.text}` : '已复原'}
    </p>
    <PuzzlePlaybackControls moves={moves.map(move => move.text)} step={step} playing={playing} onSeek={go} onPlay={play}
      speed={speed} onSpeed={changeSpeed} extra={<button type="button" className="btn" aria-pressed={inspectBack} onClick={() => {
        setPlaying(false); setInspectBack(!inspectBack);
      }}>翻面查看</button>} />
  </section>;
}

export function ClockModel({ alg, trialAlg }: { alg?: string; trialAlg?: string }) {
  return alg ? <ClockDemo key={alg} alg={alg} /> : <FreeClock key={trialAlg} trialAlg={trialAlg} />;
}
