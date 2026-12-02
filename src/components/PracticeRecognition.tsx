import { CaseDiagram } from './CaseDiagram';
import { AppIcon } from './AppIcon';
import { getCase } from '../data';
import { FACE_COLOR, type Palette } from '../lib/colorScheme';
import { cmllRecognition } from '../lib/cmllRecognition';
import { recognitionFor } from '../lib/recognition';
import { setDevicePrefs, useDevicePrefs } from '../store/devicePrefs';
import type { AlgCase } from '../types';

export function SelfRecognitionOption() {
  const { selfRecognition } = useDevicePrefs();
  return (
    <label className="practice-mode-option practice-self-mode">
      <AppIcon name="cube" size={18} />
      <span><strong>自己认题</strong><small className="muted">停表后揭晓，可随时看图解。</small></span>
      <input type="checkbox" checked={selfRecognition} onChange={e => setDevicePrefs({ selfRecognition: e.target.checked })} />
    </label>
  );
}

export function CmllCues({ hint }: { hint: ReturnType<typeof cmllRecognition> }) {
  return <>
    <p><strong>先看顶色</strong>{hint.shape}</p>
    {hint.cues.length > 0 && (
      <div><strong>区分相似情形</strong><ul>{hint.cues.map(cue => <li key={cue}>{cue}</li>)}</ul></div>
    )}
    <p className="muted small recognition-guide">按图持方，顶视图的前侧在下。观察顶层四角。</p>
  </>;
}

/** OLL / PLL 的录入文案按定义公式的持方写。选了备选公式时附上文案对应的图。 */
export function PracticeRecognition({ c, palette }: { c: AlgCase; palette: Palette }) {
  const base = getCase(c.id)!;
  if (c.set !== 'cmll' && !base.recognition) return null;
  return <details className="practice-recognition">
    <summary>识别提示</summary>
    {c.set === 'cmll'
      ? <section className="recognition cmll-recognition" aria-label="CMLL 识别提示"><CmllCues hint={cmllRecognition(c, palette)} /></section>
      : <div className="recognition">
          {base.algs[0] !== c.algs[0] && <>
            <span className="muted small">按下图的标准持方观察</span>
            <CaseDiagram c={base} view="top" palette={palette} />
          </>}
          <p>{recognitionFor(base, FACE_COLOR[palette.U])}</p>
        </div>}
  </details>;
}
