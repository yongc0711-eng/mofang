import { useContentReveal } from '../lib/useContentReveal';
import { FormulaColors } from '../components/FormulaColors';
import { browsePalette } from '../lib/colorScheme';
import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { FOUR_FORMULAS } from '../data/fourByFour';
import { FourFormulaLink, FourThumbnail } from './FourByFourPage';
import { useUiValue } from '../lib/uiState';
import { HomeMethodDeck } from '../components/HomeMethodDeck';
import { CaseDiagram } from '../components/CaseDiagram';
import { CaseDiagram2 } from '../components/CaseDiagram2';
import { viewForPrimary } from '../components/CaseCard';
import { CaseList } from '../components/CaseList';
import { ALL_CASES, METHODS, SETS, getCase } from '../data';
import { diagramColors2, is2x2Set } from '../lib/cases2';
import { useDevicePrefs } from '../store/devicePrefs';
import { primaryAlgOf, statusOf, useUserData } from '../store/userStore';
import { matches, squash } from '../lib/search';
import { type SetId } from '../types';

const TWO_BY_TWO_METHODS = METHODS.filter(({ id }) => id === '2x2');
const THREE_BY_THREE_METHODS = METHODS.filter(({ id }) => id !== '2x2');
const SEARCH_SIZES = [
  { id: 'all', label: '全部' },
  { id: '2x2', label: '二阶' },
  { id: '3x3', label: '三阶' },
  { id: '4x4', label: '四阶' },
] as const;

/** 每组用一个有代表性的情形做缩略图 */
const COVER: Record<SetId, string> = {
  f2l: 'f2l-5',
  oll: 'oll-27',
  pll: 'pll-t',
  coll: 'coll-as-1',
  wv: 'wv-1',
  zbls: 'zbls-1-1',
  zbll: 'zbll-t-1',
  cmll: 'cmll-s-1',
  lse: 'lse-eo-7',
  sbls: 'sbls-u-ub',
  eolr: 'eolr-3-1-2',
  cll: 'cll-as-1',
  eg1: 'eg1-h-1',
  eg2: 'eg2-h-1',
};

const TWO_BY_TWO_SUMMARY: Partial<Record<SetId, string>> = {
  cll: '底层已还原 · 完成顶层',
  eg1: '底面完成 · 一条底层同色边',
  eg2: '底面完成 · 无底层同色边',
};

export function HomePage() {
  const { key } = useLocation();
  const [q, setQ] = useUiValue(`home:query:${key}`, '');
  const [searchSize, setSearchSize] = useUiValue<(typeof SEARCH_SIZES)[number]['id']>(`home:size:${key}`, 'all');
  const user = useUserData();
  const query = q.trim();
  const matchesQuery = useMemo(() => query ? ALL_CASES.filter(c => matches(c, query, user)) : [], [query, user]);
  const results = searchSize === '4x4' ? [] : searchSize === 'all' ? matchesQuery : matchesQuery.filter(c => is2x2Set(c.set) === (searchSize === '2x2'));
  const fourResults = query && (searchSize === 'all' || searchSize === '4x4') ? FOUR_FORMULAS.filter(c => {
    const labels = `四阶 4阶 4x4 4×4 降阶法 ${c.name} ${c.stage} ${c.aliases} ${c.id}`.toLowerCase();
    const fragment = squash(query);
    return query.toLowerCase().split(/\s+/).every(word => labels.includes(word)) ||
      (fragment.length > 0 && squash(c.alg).includes(fragment));
  }) : [];
  const resultCount = results.length + fourResults.length;
  const changeQuery = (value: string) => {
    setQ(value);
    if (!value.trim()) setSearchSize('all');
  };
  const resultMotion = useContentReveal<HTMLDivElement>(query ? searchSize : '');
  const prefs = useDevicePrefs();
  const fourMastered = FOUR_FORMULAS.filter(c => statusOf(c, user) === 'mastered').length;
  const mastered = ALL_CASES.filter((c) => statusOf(c, user) === 'mastered').length + fourMastered;
  const renderDeck = (method: (typeof METHODS)[number]) => {
    const items = SETS.filter((set) => set.method === method.id).map((set) => {
      const cover = getCase(COVER[set.id]) ?? set.cases[0];
      const view = viewForPrimary(cover, primaryAlgOf(cover, user));
      return {
        id: set.id, name: set.name, description: set.description, summary: TWO_BY_TWO_SUMMARY[set.id],
        done: set.cases.filter((c) => statusOf(c, user) === 'mastered').length,
        total: set.cases.length,
        diagram: set.view === 'top2' || set.view === 'both2'
          ? <CaseDiagram2 colors={diagramColors2(view, browsePalette(cover, prefs))} view="top2" />
          : <CaseDiagram c={view} view={set.view === 'lse' ? 'top' : set.view} palette={browsePalette(cover, prefs)} />,
      };
    });
    return <HomeMethodDeck key={method.id} method={method.id} name={method.id === 'roux' ? '桥式' : method.name} items={items} />;
  };
  return (
    <div className="page home-page">
      <header className="home-head">
        <h1 className="page-title">魔方公式</h1>
        <p className="muted small">
          共 {ALL_CASES.length + FOUR_FORMULAS.length} 条公式，已掌握 {mastered} 条
        </p>
        <div className="home-search-row">
          <input
            className="search-input"
            type="search"
            value={q}
            onChange={(e) => changeQuery(e.target.value)}
            placeholder="搜索公式、别名或片段"
            aria-label="搜索公式"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
          <FormulaColors iconOnly />
        </div>
      </header>
      {query && (
        <section className="home-results" aria-label="搜索结果">
          <div className="home-results-toolbar">
            <div className="home-search-filters" role="group" aria-label="搜索阶数">
              {SEARCH_SIZES.map(({ id, label }) => (
                <button key={id} type="button" className={`chip${searchSize === id ? ' chip-on' : ''}`}
                  aria-pressed={searchSize === id} onClick={() => setSearchSize(id)}>{label}</button>
              ))}
            </div>
            <p className="muted small" role="status">找到 {resultCount} 条</p>
          </div>
          <div ref={resultMotion}>
            {!resultCount && <p className="empty">没有匹配的公式</p>}
            {fourResults.map(c => <FourFormulaLink key={c.id} formula={c} />)}
            <CaseList cases={results} memoryKey={`search-limit:${key}`} filterKey={JSON.stringify([query, searchSize])} />
          </div>
        </section>
      )}
      <section className="home-library" aria-labelledby="home-library-title">
        <h2 id="home-library-title">公式库</h2>
        {TWO_BY_TWO_METHODS.map(renderDeck)}
        <section className="home-three-by-three home-size-section" aria-labelledby="home-three-by-three-title">
          <h3 id="home-three-by-three-title">三阶</h3>
          <div className="home-decks">{THREE_BY_THREE_METHODS.map(renderDeck)}</div>
        </section>
        <HomeMethodDeck method="4x4" name="四阶" items={[{
          id: '4x4', name: '降阶法', description: '配棱 · OLL 特殊 · PLL 特殊', total: FOUR_FORMULAS.length, done: fourMastered,
          diagram: <div className="diagram"><FourThumbnail formula={FOUR_FORMULAS[0]} /></div>,
        }]} />
      </section>
    </div>
  );
}
