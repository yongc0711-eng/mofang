import { type CSSProperties } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CaseCard } from '../components/CaseCard';
import { COLOR_LABEL, COLOR_VAR } from '../lib/colorNames';
import { browsePalette, FACE_COLOR } from '../lib/colorScheme';
import { findOll, OLL_CENTER, type OllObservation } from '../lib/ollLookup';
import { useUiValue } from '../lib/uiState';
import { useDevicePrefs } from '../store/devicePrefs';

const sideNames = { F: '前', R: '右', B: '后', L: '左' };
const rowNames = ['都没有', '仅左格', '仅中格', '左格和中格', '仅右格', '左右两格', '中格和右格', '整行'];
const cellNames = ['左后角', '后棱', '右后角', '左棱', '中心', '右棱', '左前角', '前棱', '右前角'];
const initial = { top: OLL_CENTER, observations: [] as OllObservation[] };

export function OllLookupPage() {
  const { key } = useLocation();
  const [query, setQuery] = useUiValue(`oll:lookup:${key}`, initial);
  const { top, observations } = query;
  const { cases, barOptions, nextSide } = findOll(top, observations);
  const color = FACE_COLOR[browsePalette({ set: 'oll' }, useDevicePrefs()).U];
  const mark = (obs: OllObservation) => setQuery({ top, observations: [...observations, obs] });

  return (
    <div className="page oll-lookup" style={{ '--lookup-color': COLOR_VAR[color] } as CSSProperties}>
      <Link className="link-btn" to="/set/oll">‹ OLL 公式组</Link>
      <h1 className="page-title">按图查 OLL</h1>
      <section className="lookup-input" aria-label="录入顶面">
        <div className="lookup-heading">
          <h2>顶面哪些格子是{COLOR_LABEL[color]}色？</h2>
          <button type="button" className="link-btn" disabled={top === OLL_CENTER && !observations.length}
            onClick={() => setQuery(initial)}>重置</button>
        </div>
        <p className="muted small">顶面朝上，点亮和中心同色的格子。图的下边是前面。</p>
        <div className="lookup-grid" role="group" aria-label="顶面九格">
          {cellNames.map((name, i) => (
            <button type="button" key={name} aria-label={name} aria-pressed={Boolean(top & (1 << i))} disabled={i === 4}
              onClick={() => setQuery({ top: top ^ (1 << i), observations: [] })} />
          ))}
        </div>
        <div className="lookup-front">前面</div>
        {observations.length > 0 && <div className="lookup-observations">
          <span>{observations.map(obs => 'bars' in obs ? `整行顶色 ${obs.bars} 面` : `${sideNames[obs.side]}面${rowNames[obs.row]}`).join(' · ')}</span>
          <button className="link-btn" onClick={() => setQuery({ top, observations: observations.slice(0, -1) })}>撤销上一步</button>
        </div>}
        {barOptions.length > 1 && (
          <div className="lookup-question" role="group" aria-label="整行顶色的侧面数">
            <h3>几个侧面的顶行三格都是{COLOR_LABEL[color]}色？</h3>
            <div className="lookup-options">{barOptions.map(bars =>
              <button type="button" className="chip" key={bars} onClick={() => mark({ bars })}>{bars} 面</button>)}</div>
          </div>
        )}
        {barOptions.length <= 1 && nextSide && (
          <div className="lookup-question" role="group" aria-label={`${sideNames[nextSide.side]}面顶行`}>
            <h3>正对原来的{sideNames[nextSide.side]}面，顶行哪些格是{COLOR_LABEL[color]}色？</h3>
            <div className="lookup-options">{nextSide.options.map(row => (
              <button type="button" className="lookup-row" key={row} onClick={() => mark({ side: nextSide.side, row })}>
                <span className="lookup-samples" aria-hidden="true">{[0, 1, 2].map(i =>
                  <i key={i} data-lit={Boolean(row & (1 << i))} />)}</span>
                {rowNames[row]}
              </button>
            ))}</div>
          </div>
        )}
      </section>
      <section aria-label="匹配情形">
        <h2><span role="status">{cases.length ? `匹配到 ${cases.length} 个情形` : top === 0x1ff ? '顶面已定向，OLL 已完成' : '没有匹配的情形'}</span></h2>
        {cases.length > 0 ? <>
          <p className="muted small">已匹配四个朝向。下方卡片按各自主公式的起手显示。</p>
          <div className="case-grid">{cases.map(c => <CaseCard key={c.id} c={c} />)}</div>
        </> : top !== 0x1ff && <p className="muted small">请检查顶面，确认每一格顶色都已点亮。</p>}
      </section>
    </div>
  );
}
