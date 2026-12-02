import { useContentReveal } from '../lib/useContentReveal';
import { FormulaColors } from '../components/FormulaColors';
import { browsePalette } from '../lib/colorScheme';
import { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AppIcon } from '../components/AppIcon';
import { collectionCaseId, COLLECTION_CASES, FORMULA_COLLECTIONS } from '../data/formulaCollections';
import type { FormulaCollection } from '../data/formulaCollections';
import type { PuzzleFormula } from '../data/puzzleCatalog';
import { PuzzleFormulaLink } from '../components/PuzzleFormulaLink';
import { PuzzleCaseDiagram } from '../components/PuzzleCaseDiagram';
import { FOUR_FORMULAS } from '../data/fourByFour';
import { FourFormulaLink, FourThumbnail } from './FourByFourPage';
import { useUiValue } from '../lib/uiState';
import { HomeMethodDeck, type HomeDeckItem } from '../components/HomeMethodDeck';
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

const ORDERED_METHODS = [
  ...METHODS.filter(({ id }) => id === '2x2'),
  ...METHODS.filter(({ id }) => id !== '2x2'),
];
const SEARCH_SIZES = [
  { id: 'all', label: '全部' },
  { id: '2x2', label: '二阶' },
  { id: '3x3', label: '三阶' },
  { id: '4x4', label: '四阶' },
  { id: 'extra', label: '其他器型' },
] as const;

const groupIndex = [
  ...SETS.map(set => ({
    name: set.name, size: is2x2Set(set.id) ? '2x2' : '3x3', count: set.cases.length, to: `/set/${set.id}`,
    names: [set.id, set.name, set.description],
  })),
  { name: '四阶降阶法', size: '4x4', count: FOUR_FORMULAS.length, to: '/set/4x4', names: ['四阶', '4阶', '4x4', '4x4x4', '降阶', '四阶降阶法'] },
  ...FORMULA_COLLECTIONS.map(puzzle => ({
    name: puzzle.name, size: puzzle.id === 'ortega' ? '2x2' : 'extra', count: puzzle.formulas.length,
    to: `/set/puzzle/${puzzle.id}`, names: [puzzle.id, puzzle.name, ...(puzzle.aliases.match(/Square One|Rubik Clock|\S+/g) ?? [])],
  })),
];

const groupKey = (text: string) => text.toLowerCase().replace(/×/g, 'x').replace(/[\s-]/g, '');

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

type PuzzleDeckId = '2x2' | 'big-cubes' | 'side-events';
const PUZZLE_DECKS = {
  ortega: { method: '2x2', description: '二阶面先法：先拼一面，定向顶面，再同时排列两层。' },
  '5x5x5': { method: 'big-cubes', description: '配棱 · 末两中心 · 末两棱' },
  '6x6x6': { method: 'big-cubes', description: '拼中心 · 配棱 · 奇偶处理' },
  '7x7x7': { method: 'big-cubes', description: '拼中心 · 翼棱配对' },
  pyraminx: { method: 'side-events', description: '尖角 · 首层 · 末三棱与末四棱' },
  skewb: { method: 'side-events', description: 'Sarah 入门法 · 末层角与中心' },
  megaminx: { method: 'side-events', description: '分层还原 · 末层定向与排列' },
  square1: { method: 'side-events', description: '回方 · 角棱分层与排列' },
  clock: { method: 'side-events', description: '拨销 · 转轮 · 双面归零' },
} satisfies Record<FormulaCollection['id'], { method: PuzzleDeckId; description: string }>;

function ExtraSearchList({ items, memoryKey }: { items: { puzzle: FormulaCollection; formula: PuzzleFormula }[]; memoryKey: string }) {
  const [limit, setLimit] = useUiValue(memoryKey, 36);
  return <>
    <div className="case-grid">{items.slice(0, limit).map(({ puzzle, formula }) =>
      <PuzzleFormulaLink key={puzzle.id + '/' + formula.id} puzzle={puzzle} formula={formula} />)}</div>
    {items.length > limit && <button className="btn" type="button" onClick={() => setLimit(limit + 36)}>显示更多公式（{Math.min(36, items.length - limit)} 条）</button>}
  </>;
}

export function HomePage() {
  const { key } = useLocation();
  const [q, setQ] = useUiValue(`home:query:${key}`, '');
  const [searchSize, setSearchSize] = useUiValue<(typeof SEARCH_SIZES)[number]['id']>(`home:size:${key}`, 'all');
  const user = useUserData();
  const query = q.trim();
  const keyForGroup = groupKey(query);
  const matchingGroups = keyForGroup ? groupIndex.filter(group => (searchSize === 'all' || group.size === searchSize)
    && group.names.some(name => groupKey(name) === keyForGroup)) : [];
  const matchesQuery = useMemo(() => query ? ALL_CASES.filter(c => matches(c, query, user)) : [], [query, user]);
  const results = searchSize === '4x4' || searchSize === 'extra' ? [] : searchSize === 'all' ? matchesQuery : matchesQuery.filter(c => is2x2Set(c.set) === (searchSize === '2x2'));
  const fourResults = query && (searchSize === 'all' || searchSize === '4x4') ? FOUR_FORMULAS.filter(c => {
    const labels = `四阶 4阶 4x4 4×4 降阶法 ${c.name} ${c.stage} ${c.aliases} ${c.id}`.toLowerCase();
    const fragment = squash(query);
    return query.toLowerCase().split(/\s+/).every(word => labels.includes(word)) ||
      (fragment.length > 0 && squash(c.alg).includes(fragment));
  }) : [];
  const extraResults = useMemo(() => {
    if (!query || searchSize === '3x3' || searchSize === '4x4') return [];
    const words = query.toLowerCase().split(/\s+/);
    const fragment = squash(query);
    return FORMULA_COLLECTIONS.filter(puzzle => searchSize === 'all' || (puzzle.id === 'ortega') === (searchSize === '2x2')).flatMap(puzzle => puzzle.formulas.filter(formula => {
      const labels = [puzzle.name, puzzle.id, puzzle.aliases, formula.name, formula.stage, formula.id].join(' ').toLowerCase();
      const byName = words.every(word => /^[a-z]$/.test(word) ? labels.split(/[^a-z0-9]+/).includes(word) : labels.includes(word));
      return byName || (fragment.length > 0 && squash(formula.alg).includes(fragment));
    }).map(formula => ({ puzzle, formula })));
  }, [query, searchSize]);
  const resultCount = results.length + fourResults.length + extraResults.length;
  const changeQuery = (value: string) => {
    setQ(value);
    if (!value.trim()) setSearchSize('all');
  };
  const resultMotion = useContentReveal<HTMLDivElement>(query ? searchSize : '');
  const prefs = useDevicePrefs();
  const fourMastered = FOUR_FORMULAS.filter(c => statusOf(c, user) === 'mastered').length;
  const mastered = ALL_CASES.filter((c) => statusOf(c, user) === 'mastered').length + fourMastered
    + COLLECTION_CASES.filter(c => statusOf(c, user) === 'mastered').length;
  function collectionItems(method: PuzzleDeckId): HomeDeckItem[] {
    return FORMULA_COLLECTIONS.filter(puzzle => PUZZLE_DECKS[puzzle.id].method === method).map(puzzle => ({
      id: puzzle.id,
      to: `/set/puzzle/${puzzle.id}`,
      name: puzzle.id === 'ortega' ? 'Ortega' : puzzle.name,
      description: PUZZLE_DECKS[puzzle.id].description,
      summary: puzzle.id === 'ortega' ? '顶面定向 · 两层排列' : undefined,
      total: puzzle.formulas.length,
      done: puzzle.formulas.filter(formula => statusOf({ id: collectionCaseId(puzzle, formula) }, user) === 'mastered').length,
      diagram: <PuzzleCaseDiagram puzzle={puzzle} formula={puzzle.formulas[0]} />,
    }));
  }
  const renderDeck = (method: (typeof METHODS)[number]) => {
    const items: HomeDeckItem[] = SETS.filter((set) => set.method === method.id).map((set) => {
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
    if (method.id === '2x2') items.push(...collectionItems('2x2'));
    return <HomeMethodDeck key={method.id} method={method.id} name={method.id === 'roux' ? '桥式' : method.name} items={items} />;
  };
  return (
    <div className="page home-page">
      <header className="home-head">
        <h1 className="page-title">魔方公式</h1>
        <p className="muted small">
          共 {ALL_CASES.length + FOUR_FORMULAS.length + COLLECTION_CASES.length} 条公式，已掌握 {mastered} 条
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
          <AppIcon name="search" size={18} className="home-search-icon" />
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
            {matchingGroups.map(group => <Link className="group-shortcut" key={group.to} to={group.to}
              aria-label={`进入${group.name}公式组，共${group.count}条`}>
              <AppIcon name="library" size={18} /><strong>{group.name}</strong>
              <span className="small">整组 {group.count} 条</span><AppIcon name="chevron-right" size={16} />
            </Link>)}
            {!resultCount && !matchingGroups.length && <p className="empty">没有匹配的公式</p>}
            {fourResults.map(c => <FourFormulaLink key={c.id} formula={c} />)}
            <CaseList cases={results} memoryKey={`search-limit:${key}`} filterKey={JSON.stringify([query, searchSize])} />
            {extraResults.length > 0 && <ExtraSearchList key={query + searchSize} items={extraResults} memoryKey={`extra-results:${key}:${query}:${searchSize}`} />}
          </div>
        </section>
      )}
      <section className="home-library" aria-labelledby="home-library-title">
        <h2 id="home-library-title">公式库</h2>
        <div className="home-decks">
          {ORDERED_METHODS.map(renderDeck)}
          <HomeMethodDeck method="big-cubes" name="高阶" items={[{
            id: '4x4', name: '四阶', description: '降阶法 · 拼中心 · 配棱 · 顶层特殊', total: FOUR_FORMULAS.length, done: fourMastered,
            diagram: <div className="diagram"><FourThumbnail formula={FOUR_FORMULAS[0]} /></div>,
          }, ...collectionItems('big-cubes')]} />
          <HomeMethodDeck method="side-events" name="异形" items={collectionItems('side-events')} />
        </div>
      </section>
    </div>
  );
}
