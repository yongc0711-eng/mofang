import { useEffect, useMemo, useState } from 'react';
import {
  clockCornerNames, clockCorners, clockIsSolved, clockTimeline, flipClock, solvedClock,
  toggleClockPin, turnClockWheel, type ClockCorner, type ClockState,
} from '../lib/clockPuzzle';
import './clockModel.css';

type BoardProps = { state: ClockState; onPin?: (corner: ClockCorner) => void };
function ClockBoard({ state, onPin }: BoardProps) {
  return <div className="clock-stage" data-side={state.side === 0 ? 'front' : 'back'} data-solved={clockIsSolved(state)}>
    <div className={'clock-solid' + (state.side ? ' clock-turned' : '')}>
      {[-4, 0, 4].map(depth => <span key={depth} aria-hidden="true" className="clock-rim" style={{ transform: `translateZ(${depth}px)` }} />)}
      {([0, 1] as const).map(side => {
        const face = side === state.side ? state : flipClock(state);
        return <div key={side} className={'clock-face' + (side === 1 ? ' clock-back' : '')}
          aria-hidden={side !== state.side} inert={side !== state.side} data-face={side === 0 ? 'front' : 'back'}>
          {state.dials[side].map((hour, index) => <div key={index} data-hour={hour}
            className="clock-dial" role="img" aria-label={`第${Math.floor(index / 3) + 1}行第${index % 3 + 1}列 · ${hour || 12}点`}>
            <svg viewBox="0 0 48 48" aria-hidden="true">
              {Array.from({ length: 12 }, (_, tick) => <path key={tick} className={tick === 0 ? 'clock-noon' : ''}
                transform={`rotate(${tick * 30} 24 24)`} d={tick % 3 === 0 ? 'M24 3v5' : 'M24 3v2'} />)}
              <g transform={`rotate(${hour * 30} 24 24)`}>
                <path className="clock-hand" d="M24 8l3.2 16.8a3.25 3.25 0 0 1-6.4 0z" />
              </g>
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
  const start = useMemo(() => trialAlg ? clockTimeline(trialAlg).frames[0] : solvedClock(), [trialAlg]);
  const [history, setHistory] = useState<ClockState[]>(() => [start]);
  const [wheel, setWheel] = useState<ClockCorner>(0);
  const state = history[history.length - 1];
  const change = (apply: (clock: ClockState) => ClockState) =>
    setHistory(old => [...old, apply(old[old.length - 1])]);
  return <section className="clock-model" aria-label="魔表自由试转">
    <ClockBoard state={state} onPin={corner => change(s => toggleClockPin(s, corner))} />
    <p className="clock-summary" role="status">{state.side ? '背面' : '正面'} · {clockIsSolved(state) ? '已复原' : '试转中'}</p>
    <p className="small muted">点表盘之间的销切换联动范围，再选择拨轮转动。</p>
    <div className="clock-wheels" role="group" aria-label="选择拨轮">
      {clockCorners.map(corner => <button type="button" className={'chip' + (wheel === corner ? ' chip-on' : '')}
        key={corner} aria-pressed={wheel === corner} onClick={() => setWheel(corner)}>{clockCornerNames[corner]}轮</button>)}
    </div>
    <div className="clock-controls">
      <button type="button" className="btn" onClick={() => change(s => turnClockWheel(s, wheel, -1))}>逆时针 −1</button>
      <button type="button" className="btn primary" onClick={() => change(s => turnClockWheel(s, wheel, 1))}>顺时针 +1</button>
      <button type="button" className="btn" onClick={() => change(flipClock)}>翻面</button>
      <button type="button" className="btn" disabled={history.length === 1} onClick={() => setHistory(old => old.length > 1 ? old.slice(0, -1) : old)}>撤销</button>
      <button type="button" className="btn" onClick={() => setHistory([solvedClock()])}>复原</button>
      {trialAlg && <button type="button" className="btn" onClick={() => setHistory([start])}>回到起手</button>}
    </div>
  </section>;
}

function ClockDemo({ alg }: { alg: string }) {
  const { moves, frames } = useMemo(() => clockTimeline(alg), [alg]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [inspectBack, setInspectBack] = useState(false);
  const next = moves[step];
  const frame = frames[step];
  const prepared = next?.type === 'turn' ? { ...frame, pins: next.pins } : frame;
  const shown = inspectBack ? flipClock(prepared) : prepared;

  useEffect(() => {
    if (!playing) return;
    const tick = window.setTimeout(() => {
      const index = step + 1;
      setStep(index);
      if (index === moves.length) setPlaying(false);
    }, 650);
    return () => window.clearTimeout(tick);
  }, [step, playing, moves.length]);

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
  return <section className="clock-model" aria-label="魔表公式演示">
    <ClockBoard state={shown} />
    <p className="clock-summary" role="status">
      {shown.side ? '背面' : '正面'} · 第 {step} / {moves.length} 步 · {next ? `下一步 ${next.text}` : '已复原'}
    </p>
    <div className="clock-controls">
      <button type="button" className="btn" disabled={step === 0} onClick={() => go(0)}>回到起手</button>
      <button type="button" className="btn" disabled={step === 0} onClick={() => go(step - 1)}>上一步</button>
      <button type="button" className="btn primary" onClick={play}>{playing ? '暂停' : '播放'}</button>
      <button type="button" className="btn" disabled={step === moves.length} onClick={() => go(step + 1)}>下一步</button>
      <button type="button" className="btn" aria-pressed={inspectBack} onClick={() => {
        setPlaying(false); setInspectBack(!inspectBack);
      }}>翻面查看</button>
    </div>
  </section>;
}

export function ClockModel({ alg, trialAlg }: { alg?: string; trialAlg?: string }) {
  return alg ? <ClockDemo key={alg} alg={alg} /> : <FreeClock key={trialAlg} trialAlg={trialAlg} />;
}
