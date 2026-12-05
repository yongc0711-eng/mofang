import { AppIcon } from '../components/AppIcon';
import { useContentReveal } from '../lib/useContentReveal';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CaseList } from '../components/CaseList';
import { CategoryPicker } from '../components/CategoryPicker';
import { FourLookGuide } from '../components/FourLookGuide';
import { getSet, METHODS } from '../data';
import { getUi, setUi } from '../lib/uiState';
import { STATUS_LABEL, statusOf, useUserData } from '../store/userStore';
import { type LearnStatus } from '../types';

type StatusFilter = 'all' | 'favorite' | LearnStatus;
const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'favorite', label: '收藏' },
  { id: 'none', label: STATUS_LABEL.none },
  { id: 'learning', label: STATUS_LABEL.learning },
  { id: 'mastered', label: STATUS_LABEL.mastered },
];

export function SetPage() {
  const { setId } = useParams();
  const set = getSet(setId ?? '');
  const user = useUserData();
  const [filter, setFilterRaw] = useState<StatusFilter>(() => getUi(`filter:${setId}`, 'all'));
  const [group, setGroupRaw] = useState(() => getUi(`group:${setId}`, '全部'));
  const setFilter = (v: StatusFilter) => {
    setFilterRaw(v);
    setUi(`filter:${setId}`, v);
  };
  const setGroup = (v: string) => {
    setGroupRaw(v);
    setUi(`group:${setId}`, v);
  };

  const results = useContentReveal<HTMLDivElement>(JSON.stringify([filter, group]));
  if (!set) return <NotFound />;

  const groups = ['全部', ...new Set(set.cases.map((c) => c.group))];
  const cases = set.cases.filter((c) => {
    if (group !== '全部' && c.group !== group) return false;
    if (filter === 'all') return true;
    if (filter === 'favorite') return !!user.cases[c.id]?.favorite;
    return statusOf(c, user) === filter;
  });

  return (
    <div className="page set-page" data-method={set.method}>
      <header className="set-head">
        <div className="set-topline">
          <Link className="set-back" to="/" aria-label="‹ 公式库"><AppIcon name="chevron-left" size={15} />公式库</Link>
          <span className="set-method">{METHODS.find((m) => m.id === set.method)?.name}</span>
        </div>
        <h1 className="page-title">
          {set.name} <span className="muted title-note">{set.description}</span>
        </h1>
      </header>
      {(set.id === 'oll' || set.id === 'pll') && <FourLookGuide key={set.id} set={set.id} />}
      {set.method === '2x2' && <p className="set-advanced"><Link className="chip" to={`/practice?set=${set.id}`}>练习 {set.name}</Link></p>}
      {set.method === '2x2' && <p className="set-advanced"><Link className="link-btn" to="/set/puzzle/ortega">二阶 Ortega · 两步还原</Link></p>}
      {set.id === 'zbls' && (
        <div className="set-advanced">
          <Link className="chip zb-finder-link" to="/set/zbls/find" state={{ fromZbSet: set.id }}><AppIcon name="search" size={15} />按实物找公式</Link>
          <Link className="chip" to="/practice?set=zbls">练习 ZBLS</Link>
          <Link className="chip" to="/practice?set=zbls&mode=chain">ZBLS → ZBLL 连练</Link>
          <p className="muted small">最后一槽放在右前方。顶面十字完成后，进入<Link className="link-btn" to="/set/zbll">ZBLL</Link>。</p>
        </div>
      )}
      {set.id === 'zbll' && (
        <div className="set-advanced">
          <Link className="chip zb-finder-link" to="/set/zbll/find" state={{ fromZbSet: set.id }}><AppIcon name="search" size={15} />按实物找公式</Link>
          <Link className="chip" to="/practice?set=zbll">练习 ZBLL</Link>
          <Link className="chip" to="/practice?set=zbls&mode=chain">ZBLS → ZBLL 连练</Link>
          <p className="muted small">顶角也已定向时，查看<Link className="link-btn" to="/set/pll">PLL（21 个情形）</Link>。</p>
        </div>
      )}
      {set.id === 'lse' && <p className="set-advanced"><Link className="chip" to="/set/eolr">进阶技巧：EOLR（4a+4b 合并）51 式 →</Link></p>}
      {set.id === 'eolr' && <p className="muted small">粗框表示坏棱，实心与空心标记表示 LR 棱在可见面与背面。BAD CASE 可优先按常规 EO 化归。<Link to="/set/lse">返回基础 LSE</Link> · <Link to="/practice?set=eolr">练习 EOLR</Link></p>}
      <div className="chips set-status-filter" role="group" aria-label="按学习状态筛选">
        {FILTERS.map((f) => (
          <button key={f.id} className={`chip ${filter === f.id ? 'chip-on' : ''}`} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label}
          </button>
        ))}
      </div>
      <div className="set-toolbar">
        {groups.length > 2 && (
          <CategoryPicker groups={groups.map((name) => ({ name, count: name === '全部' ? set.cases.length : set.cases.filter((c) => c.group === name).length }))} value={group} onChange={setGroup} />
        )}
        <p className="set-count" role="status">{cases.length} 个情形</p>
      </div>
      {cases.length ? (
        <CaseList ref={results} cases={cases} memoryKey={`list-limit:${set.id}`} filterKey={JSON.stringify([filter, group])} />
      ) : (
        <div ref={results} className="set-empty">
          <p>没有符合条件的情形</p>
          <p className="muted small">试试其他分类或学习状态。</p>
          <button className="link-btn" onClick={() => { setFilter('all'); setGroup('全部'); }}>查看全部情形</button>
        </div>
      )}
      {set.id === 'lse' && group === 'EO' && <p className="set-advanced"><Link className="chip" to="/set/eolr">进阶技巧：EOLR（4a+4b 合并）51 式 →</Link></p>}
    </div>
  );
}

export function NotFound() {
  return (
    <div className="page">
      <p className="empty">
        找不到这个公式组，<Link to="/">回首页</Link>
      </p>
    </div>
  );
}
