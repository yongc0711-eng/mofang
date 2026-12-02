import { Alg } from 'cubing/alg';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ExperimentalLeafIndex, ExperimentalMillisecondTimestamp, TwistyPlayer } from 'cubing/twisty';
import type { PuzzleId } from '../data/puzzleCatalog';
import { invertSquareMove, squareCanSlice, squareMove, squareSolved, squareSteps } from '../lib/squareOne';
import { SquareShape } from './SquareShape';
import './PuzzleModel.css';

type ModelId = Exclude<PuzzleId, 'clock'>;
type Position = { moves: string[]; index: number };
type Transition = { moves: string[]; from: number; to: number };

function transition(prev: Position | null, next: Position): Transition {
  const animate = prev && Math.abs(prev.index - next.index) === 1;
  return { moves: animate && prev.index > next.moves.length ? prev.moves : next.moves,
    from: animate ? prev.index : next.index, to: next.index };
}

function animateTurn(run: (fraction: number) => void) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    run(1);
    return () => {};
  }
  let frame = 0;
  const start = performance.now();
  const draw = (now: number) => {
    const t = Math.min(1, (now - start) / 260);
    run(t*t*(3-2*t));
    if (t < 1) frame = requestAnimationFrame(draw);
  };
  run(0);
  frame = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(frame);
}

function SolidStage({ puzzle, formula, setupAlg, position, onReady }: {
  puzzle: Exclude<ModelId, 'square1'>; formula?: string; setupAlg: string; position: Position; onReady: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [player, setPlayer] = useState<TwistyPlayer | null>(null);
  const [failed, setFailed] = useState(false);
  const previous = useRef<Position | null>(null);
  useEffect(() => {
    let disposed = false;
    let instance: TwistyPlayer | undefined;
    (async () => {
      const { TwistyPlayer } = await import('cubing/twisty');
      if (disposed) return;
      // cubing 的标准方块白顶红右。绕前轴半转后，黄顶、绿前、橙右与站内图解一致。
      const setup = /^[5-7]x/.test(puzzle) || puzzle === 'skewb' ? 'z2' : '';
      instance = new TwistyPlayer({ puzzle, alg: formula ?? '', experimentalSetupAlg: [setup,setupAlg].filter(Boolean).join(' '),
        experimentalSetupAnchor: 'start', background: 'none', controlPanel: 'none',
        hintFacelets: 'none', viewerLink: 'none', experimentalMovePressInput: 'none',
        experimentalInitialHintFaceletsAnimation: 'none' });
      instance.indexer = 'simple';
      instance.timestamp = 'start';
      host.current!.append(instance);
      await instance.experimentalCurrentThreeJSPuzzleObject();
      if (!disposed) { setPlayer(instance); onReady(); }
    })().catch(() => { if (!disposed) setFailed(true); });
    return () => { disposed = true; instance?.pause(); instance?.remove(); };
  }, [puzzle, formula, setupAlg, onReady]);
  useEffect(() => {
    if (!player) return;
    const track = transition(previous.current, position);
    previous.current = position;
    let active = true;
    let cancel: (() => void) | undefined;
    if (!formula) player.alg = track.moves.join(' ');
    (async () => {
      const indexer = await player.experimentalModel.indexer.get();
      if (!active) return;
      const timestamp = (index: number) => index === track.moves.length
        ? indexer.algDuration() : indexer.indexToMoveStartTimestamp(index as ExperimentalLeafIndex);
      const from = timestamp(track.from), to = timestamp(track.to);
      if (from === to) player.timestamp = Number(to) as ExperimentalMillisecondTimestamp;
      else cancel = animateTurn(t => { player.timestamp = (from + (to-from)*t) as ExperimentalMillisecondTimestamp; });
    })().catch(() => { if (active) setFailed(true); });
    return () => { active = false; cancel?.(); };
  }, [player, position, formula]);
  return <div className="side-stage" ref={host} role="img" aria-label="可拖动的立体魔方模型">
    {(!player || failed) && <p role="status">{failed ? '模型加载失败，请重新打开页面' : '正在加载魔方…'}</p>}
  </div>;
}

function SquareStage({ base, position }: { base: ReturnType<typeof squareSolved>; position: Position }) {
  const previous = useRef<Position | null>(null);
  const [frame, setFrame] = useState({ state: base, move: '', fraction: 0 });
  useEffect(() => {
    const track = transition(previous.current, position);
    previous.current = position;
    const state = track.moves.slice(0, track.from).reduce(squareMove, base);
    const forward = track.to > track.from;
    if (track.to === track.from) {
      setFrame({ state, move: '', fraction: 0 });
      return;
    }
    const move = forward ? track.moves[track.from] : invertSquareMove(track.moves[track.to]);
    const end = squareMove(state, move);
    return animateTurn(t => setFrame(t === 1 ? { state: end, move: '', fraction: 0 } : { state, move, fraction: t }));
  }, [position, base]);
  return <div className="side-stage"><SquareShape {...frame} /></div>;
}

const cubeFaces = ['R', 'U', 'F', 'L', 'D', 'B'];
function turnKeys(puzzle: ModelId, layer: string) {
  if (puzzle === 'square1') return ['(1,0)', '(-1,0)', '(0,1)', '(0,-1)', '/'];
  if (puzzle === 'pyraminx') return ['U', 'L', 'R', 'B', 'u', 'l', 'r', 'b'];
  if (puzzle === 'skewb') return ['R', 'L', 'U', 'B', 'F', 'D', 'UL', 'UR', 'x', 'y', 'z'];
  if (puzzle === 'megaminx') return ['U', 'R', 'F', 'L', 'BL', 'BR', 'DR', 'DL', 'B', 'FR', 'FL', 'D', 'R++', 'R--', 'D++', 'D--'];
  if (layer === 'rotation') return ['x', 'y', 'z'];
  return cubeFaces.map(face => layer.endsWith('w') ? layer.slice(0,-1) + face + 'w' : layer + face);
}

interface ModelProps { puzzle: ModelId; alg?: string; trialAlg?: string; setupAlg?: string }
export function PuzzleModel(props: ModelProps) {
  return <ModelBody key={JSON.stringify([props.puzzle,props.alg,props.trialAlg,props.setupAlg])} {...props} />;
}
function ModelBody({ puzzle, alg, trialAlg, setupAlg }: ModelProps) {
  const formula = useMemo(() => alg === undefined ? null : puzzle === 'square1' ? squareSteps(alg)
    : Array.from(new Alg(alg).experimentalLeafMoves(), move => move.toString()), [puzzle, alg]);
  const [history, setHistory] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const [ready, setReady] = useState(puzzle === 'square1');
  const onReady = useCallback(() => setReady(true), []);
  const [suffix, setSuffix] = useState('');
  const [layer, setLayer] = useState('');
  const position = useMemo(() => ({ moves: formula ?? history, index: formula ? step : history.length }), [formula, history, step]);
  const setup = useMemo(() => {
    if (setupAlg !== undefined) return setupAlg;
    const source = alg ?? trialAlg ?? '';
    return puzzle === 'square1' ? squareSteps(source).reverse().map(invertSquareMove).join(' ') : new Alg(source).invert().toString();
  }, [puzzle, alg, trialAlg, setupAlg]);
  const squareBase = useMemo(() => puzzle === 'square1' ? squareSteps(setup).reduce(squareMove, squareSolved()) : squareSolved(), [puzzle,setup]);
  const canSlice = useMemo(() => puzzle !== 'square1' || squareCanSlice(history.reduce(squareMove, squareBase)), [puzzle, history, squareBase]);
  useEffect(() => {
    if (!running || !formula) return;
    if (step >= formula.length) { setRunning(false); return; }
    const timer = window.setTimeout(() => setStep(s => Math.min(formula.length, s + 1)), 460);
    return () => clearTimeout(timer);
  }, [running, step, formula]);
  const go = (next: number) => { setRunning(false); setStep(next); };
  const size = /^[5-7]x/.test(puzzle) ? Number(puzzle[0]) : 0;
  const turns = turnKeys(puzzle, layer);
  return <section className="side-model" data-puzzle={puzzle} data-step={position.index} data-ready={ready} aria-label={formula ? '公式演示' : '自由试转'}>
    {puzzle === 'square1' ? <SquareStage base={squareBase} position={position} /> :
      <SolidStage puzzle={puzzle} formula={alg} setupAlg={setup} position={position} onReady={onReady} />}
    {formula ? <>
      <div className="side-controls">
        <button type="button" className="btn" disabled={!ready || !step} onClick={() => go(0)}>回到起手</button>
        <button type="button" className="btn" disabled={!ready || !step} onClick={() => go(step - 1)}>上一步</button>
        <button type="button" className="btn primary" disabled={!ready} onClick={() => {
          if (step === formula.length) setStep(0);
          setRunning(!running);
        }}>{running ? '暂停' : '播放'}</button>
        <button type="button" className="btn" disabled={!ready || step === formula.length} onClick={() => go(step + 1)}>下一步</button>
      </div>
      <p className="side-position" aria-live={running ? 'off' : 'polite'}>第 {step} / {formula.length} 步{step > 0 && <code>{formula[step-1]}</code>}</p>
    </> : <>
      <p className="side-position">已转 {history.length} 步 <code>{history.slice(-4).join(' ')}</code></p>
      <div className="side-controls">
        {size > 0 && <select aria-label="转动层" value={layer} onChange={e => setLayer(e.target.value)}>
          <option value="">外层</option>
          {Array.from({ length: Math.ceil(size/2)-1 }, (_, i) => i+2).map(n => <option key={n} value={n}>第 {n} 层</option>)}
          {Array.from({ length: size-2 }, (_, i) => i+2).map(n => <option key={n} value={n===2 ? 'w' : n+'w'}>{n} 层宽转</option>)}
          <option value="rotation">整体转体</option>
        </select>}
        {puzzle !== 'square1' && <div className="side-suffix" role="group" aria-label="转动后缀">
          {['', "'", '2'].map(s => <button type="button" className="chip" key={s} aria-pressed={suffix===s} onClick={() => setSuffix(s)}>{s || '无'}</button>)}
        </div>}
      </div>
      <div className="side-keys">
        {turns.map(move => <button type="button" className="btn" key={move} aria-label={`转动 ${move}`}
          disabled={!ready || (move === '/' && !canSlice)} onClick={() => setHistory(h => {
            if (move === '/' && !squareCanSlice(h.reduce(squareMove, squareBase))) return h;
            const token = puzzle === 'square1' || /[+-]{2}$/.test(move) ? move : move + suffix;
            return [...h, token];
          })}>{move}</button>)}
      </div>
      {!canSlice && <p className="muted small">角块挡住切线，请先转动上层或下层。</p>}
      <div className="side-controls">
        <button type="button" className="btn" disabled={!history.length} onClick={() => setHistory(h => h.slice(0,-1))}>撤销</button>
        <button type="button" className="btn" disabled={!history.length} onClick={() => setHistory([])}>{setup ? '回到起手' : '复原'}</button>
      </div>
    </>}
  </section>;
}
