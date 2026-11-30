import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CubePlayer } from '../components/CubePlayer';
import { useDevicePrefs } from '../store/devicePrefs';
import { FOUR_FORMULAS, type FourFormula } from '../data/fourByFour';
import { FACES, type Face } from '../lib/cube';
import { fourFrames, fourSetup } from '../lib/cube4';

export function FourThumbnail({ formula }: { formula: FourFormula }) {
  const start = useMemo(() => fourFrames(formula.alg)[0], [formula]);
  return <svg className="four-thumbnail" viewBox="0 0 68 76" aria-hidden="true">
      {(['U','F','R'] as const).map((face, side) => <g key={face} transform={[
        'matrix(1 .55 -1 .55 34 2.4)', 'matrix(1 .55 0 1 2 20)', 'matrix(1 -.55 0 1 34 37.6)',
      ][side]}>
        {start.slice(FACES.indexOf(face)*16, FACES.indexOf(face)*16+16).map((color,i) =>
          <rect key={i} x={i%4*8} y={Math.floor(i/4)*8} width="7.6" height="7.6" rx=".8" fill={`var(--cube-${color.toLowerCase()})`}/>)}
      </g>)}
    </svg>;
}

export function FourFormulaLink({ formula }: { formula: FourFormula }) {
  return <Link className="case-card four-link" to={`/set/4x4/${formula.id}`}>
    <FourThumbnail formula={formula} />
    <span className="four-link-body"><strong>{formula.name}</strong><small className="muted">四阶 · {formula.stage}</small><code>{formula.alg}</code></span>
    <span aria-hidden="true">›</span>
  </Link>;
}

// 从左至右展开 L F R B，顶底面与 F 面对齐。
const offsets: Record<Face, [number, number]> = { L:[0,1], F:[1,1], R:[2,1], B:[3,1], U:[1,0], D:[1,2] };

function Demonstration({ formula }: { formula: FourFormula }) {
  const prefs = useDevicePrefs();
  const [step, setStep] = useState(0);
  const frames = useMemo(() => fourFrames(formula.alg), [formula]);
  const turns = formula.alg.split(' ');
  return <>
    <h1 className="page-title">{formula.name}</h1>
    <p>{formula.cue}</p>
    <CubePlayer size={4} alg={formula.alg} autoPlay={false} finish={prefs.finish} onStep={setStep} />
    <p className="four-alg"><code>{formula.alg}</code></p>
    <details className="four-setup">
      <summary>同步展开图</summary>
    <svg className="four-net" viewBox="0 0 232 174" role="img" aria-label={`四阶六面展开图，第 ${step} 步`}>
      {FACES.map((face, index) => <g key={face} transform={`translate(${offsets[face][0]*58},${offsets[face][1]*58})`}>
        {frames[step].slice(index*16, index*16+16).map((color, i) =>
          <rect key={i} x={i%4*12+4} y={Math.floor(i/4)*12+2} width="11" height="11" rx="1.5"
            fill={`var(--cube-${color.toLowerCase()})`} />)}
        <text x="28" y="57" textAnchor="middle" fontSize="8" fill="var(--muted)">{face}</text>
      </g>)}
    </svg>
      <p className="muted small" role="status">{step === 0 ? '起手' : `${step} / ${turns.length} · ${turns[step-1]}`}</p>
    </details>
    <p className="muted small">带 w 同转外侧两层，2R 单转右边第二层。末尾的 2 表示半圈，′ 表示逆时针。</p>
    <details className="four-setup">
      <summary>实物练习起手</summary>
      <p className="muted small">从已还原的四阶开始，黄顶绿前，按下列转法摆出图中的起手。</p>
      <code>{fourSetup(formula.alg)}</code>
    </details>
  </>;
}

export function FourByFourPage() {
  const { formulaId } = useParams();
  const formula = FOUR_FORMULAS.find(item => item.id === formulaId);
  return <div className="page four-page">
    <Link className="set-back" to={formulaId ? '/set/4x4' : '/'}>{formulaId ? '‹ 四阶降阶法' : '‹ 公式库'}</Link>
    {formula ? <Demonstration key={formula.id} formula={formula} /> : formulaId ? <p>找不到这个四阶公式。</p> : <>
      <h1 className="page-title">四阶降阶法</h1>
      <p className="muted">先拼好六面中心，再配齐十二组棱。随后按三阶还原，遇到顶层特殊情况时使用对应公式。</p>
      {FOUR_FORMULAS.map(item => <FourFormulaLink key={item.id} formula={item} />)}
    </>}
  </div>;
}
