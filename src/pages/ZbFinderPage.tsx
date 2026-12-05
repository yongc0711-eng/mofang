import { useLayoutEffect, useMemo, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AppIcon } from '../components/AppIcon';
import { CaseCard } from '../components/CaseCard';
import { browsePalette, FACE_COLOR, type Palette } from '../lib/colorScheme';
import { STICKERS, type Face } from '../lib/cube';
import { COLOR_NAME_ZH } from '../lib/recognition';
import { useUiValue } from '../lib/uiState';
import { findZb, TOP_CELLS, TOP_CORNERS, TOP_EDGES, type ZbAnswer, type ZbField, type ZbSet } from '../lib/zbFinder';
import { useDevicePrefs } from '../store/devicePrefs';
import './zbFinder.css';

const sideName: Record<Face, string> = { U: '顶面', D: '底面', F: '前面', R: '右面', B: '后面', L: '左面' };
const sideOrder: Face[] = ['F', 'R', 'L', 'B', 'U', 'D'];
const slotNames: Record<string, string> = {
  UFL: '顶层左前角', UFR: '顶层右前角', UBL: '顶层左后角', UBR: '顶层右后角', DFR: '右前槽底部',
  UF: '顶层前棱', UR: '顶层右棱', UB: '顶层后棱', UL: '顶层左棱', FR: '右前槽中层',
};
const topNames = ['左后角', '后棱', '右后角', '左棱', '中心', '右棱', '左前角', '前棱', '右前角'];
const swatch = (face: Face) => `var(--cube-${face.toLowerCase()})`;

function question(field: ZbField): string {
  if (typeof field === 'number') {
    const { face } = STICKERS[field];
    const place = face === 'U' ? topNames[field % 9] : '上排' + ['左格', '中格', '右格'][field % 3];
    return `${sideName[face]}${place}和哪个中心同色？`;
  }
  switch (field) {
    case 'cornersUp': return '顶面哪些角和顶面中心同色？';
    case 'cornerAt': return '底、前、右三色的角块在哪里？';
    case 'bottomFaces': return '这个角块的底色贴纸朝哪面？';
    case 'edgeAt': return '前、右两色的棱块在哪里？';
    case 'frontFaces': return '这个棱块的前色贴纸朝哪面？';
    case 'edgesUp': return '顶面哪些棱和顶面中心同色？';
  }
}

function TopMaskPicker({ corners, mask, onMask, confirm, top }: {
  corners: boolean; mask: number; onMask: (mask: number) => void; confirm: () => void; top: Face;
}) {
  const cells = corners ? TOP_CORNERS : TOP_EDGES;
  return <>
    <p className="zb-hint">从上往下看，前面在图下方。点亮同色格，再点一次可取消。没有同色格可直接确认。</p>
    <div className="zb-board-wrap">
      <div className="zb-board" role="group" aria-label={corners ? '顶面角块' : '顶面棱块'}>
        {TOP_CELLS.map((id, i) => {
          const bit = cells.indexOf(id);
          if (bit < 0) return <span key={id} aria-hidden="true" style={{ background: corners || i === 4 ? swatch(top) : undefined }} />;
          const active = Boolean(mask & (1 << bit));
          return <button key={id} type="button" aria-label={topNames[i]} aria-pressed={active}
            style={{ background: active ? swatch(top) : undefined }} onClick={() => onMask(mask ^ (1 << bit))}>
            {active ? <span className="zb-mark" aria-hidden="true">✓</span> : '+'}
          </button>;
        })}
      </div>
      <span aria-hidden="true">前面</span>
    </div>
    <button className="btn btn-primary zb-confirm" onClick={confirm}>确认顶面</button>
  </>;
}

function StickerGuide({ target, answers, palette }: { target: number; answers: ZbAnswer[]; palette: Palette }) {
  const { face } = STICKERS[target];
  const corners = Number(answers.find(a => a.field === 'cornersUp')?.value ?? 0);
  return <div className="zb-board-wrap" aria-hidden="true">
    <div className="zb-board zb-probe">
      {STICKERS.filter(s => s.face === face).map((s, i) => {
        const bit = TOP_CORNERS.indexOf(s.id);
        const known = answers.find(a => a.field === s.id)?.value as Face | undefined;
        const knownTop = face === 'U' && (bit < 0 || Boolean(corners & (1 << bit)));
        const color = known ?? (i === 4 ? face : knownTop ? 'U' : undefined);
        return <span key={s.id} data-target={s.id === target || undefined} style={{ background: color ? swatch(palette[color]) : undefined }}>
          {s.id === target && '?'}
        </span>;
      })}
    </div>
    <span>{face === 'U' ? '前面在下' : '正对' + sideName[face]}</span>
  </div>;
}

export function ZbFinderPage({ set }: { set: ZbSet }) {
  const location = useLocation();
  const navigate = useNavigate();
  const memoryKey = `zb-finder:${set}:${location.key}`;
  const [answers, setAnswers] = useUiValue<ZbAnswer[]>(memoryKey, []);
  const [mask, setMask] = useUiValue(memoryKey + ':mask', 0);
  const { cases, field, options } = useMemo(() => findZb(set, answers), [set, answers]);
  const prefs = useDevicePrefs();
  const palette = useMemo(() => browsePalette({ set }, prefs), [set, prefs]);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousAnswers = useRef(answers);
  useLayoutEffect(() => {
    if (previousAnswers.current !== answers) heading.current?.focus({ preventScroll: true });
    previousAnswers.current = answers;
  }, [answers]);
  const name = set.toUpperCase();
  const pll = set === 'zbll' && answers.some(a => a.field === 'cornersUp' && a.value === '15');
  const answer = (value: string) => {
    if (field === undefined) return;
    setAnswers([...answers, { field, value }]);
  };
  const reset = () => {
    setAnswers([]);
    setMask(0);
  };
  const back = <><AppIcon name="chevron-left" size={15} />{name} 公式列表</>;
  return <div className="page zb-finder">
    <header className="set-head">
      {location.state?.fromZbSet === set
        ? <button className="set-back" onClick={() => navigate(-1)}>{back}</button>
        : <Link className="set-back" to={`/set/${set}`} replace>{back}</Link>}
      <h1 className="page-title">{name} 实物查找</h1>
      <p className="zb-hint">{set === 'zbll'
        ? '前两层还原、顶面十字完成时使用。选定正面，查找中保持顶层不动。'
        : '把最后一个槽放在右前方。底色、前色和右色分别以手中魔方的三个中心为准。'}</p>
    </header>
    <section className="zb-question" aria-labelledby="zb-question-title">
      <div className="zb-progress">
        <span role="status">剩余 <strong>{cases.length}</strong> 个情形</span>
        {(answers.length > 0 || mask !== 0) && <button className="link-btn" onClick={reset}><AppIcon name="reset" size={14} />重新查找</button>}
      </div>
      <h2 ref={heading} tabIndex={-1} id="zb-question-title">{field !== undefined ? question(field)
        : pll ? '四个顶角都已朝上' : cases.length ? '核对候选公式' : '没有匹配的情形'}</h2>
      {field === 'cornersUp' || field === 'edgesUp' ? <TopMaskPicker corners={field === 'cornersUp'}
        mask={mask} top={palette.U} onMask={setMask} confirm={() => answer(String(mask))} /> : null}
      {typeof field === 'number' && <>
        <p className="zb-hint">看问号标出的格子，按实物中心的位置选。色点随浏览配色显示。</p>
        <div className="zb-compare">
          <StickerGuide target={field} answers={answers} palette={palette} />
          <div className="zb-options" role="group" aria-label="选择同色中心">
            {sideOrder.filter(face => options.includes(face)).map(face =>
              <button key={face} onClick={() => answer(face)}>
                <i className="zb-swatch" aria-hidden="true" style={{ background: swatch(palette[face]) }} />
                {sideName[face]}中心
              </button>)}
          </div>
        </div>
      </>}
      {(field === 'cornerAt' || field === 'edgeAt') && <>
        <p className="zb-piece-colors"><span>参考配色</span>
          {(field === 'cornerAt' ? ['D', 'F', 'R'] as const : ['F', 'R'] as const).map(face =>
            <span key={face}><i className="zb-swatch" aria-hidden="true" style={{ background: swatch(palette[face]) }} />
              {sideName[face]}{COLOR_NAME_ZH[FACE_COLOR[palette[face]]]}</span>)}
        </p>
        <div className="zb-options" role="group" aria-label="选择块的位置">
          {Object.entries(slotNames).filter(([key]) => options.includes(key)).map(([key, label]) =>
            <button key={key} onClick={() => answer(key)}>{label}</button>)}
        </div>
      </>}
      {(field === 'bottomFaces' || field === 'frontFaces') &&
        <div className="zb-options" role="group" aria-label="选择贴纸朝向">
          {sideOrder.filter(face => options.includes(face)).map(face =>
            <button key={face} onClick={() => answer(face)}>{sideName[face]}</button>)}
        </div>}
      {field === undefined && (pll
        ? <Link className="link-btn" to="/set/pll">查看 PLL 排列公式<AppIcon name="chevron-right" size={14} /></Link>
        : <p className="zb-hint">{cases.length ? '打开公式，按详情图解对齐起手。' : '请核对前面的位置和上一步选择。'}</p>)}
      {answers.length > 0 && <button className="link-btn zb-undo" onClick={() => setAnswers(answers.slice(0, -1))}><AppIcon name="undo" size={15} />上一步</button>}
    </section>
    {cases.length > 0 && cases.length <= 8 && <section className="zb-results" aria-label="候选公式">
      <div className="case-grid">{cases.map(c => <CaseCard key={c.id} c={c} />)}</div>
    </section>}
  </div>;
}
