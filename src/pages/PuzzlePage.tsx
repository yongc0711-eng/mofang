import { AppIcon } from '../components/AppIcon';
import { useMemo } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AlgText } from '../components/AlgText';
import { FormulaFocus, FormulaReading } from '../components/FormulaReading';
import { CategoryPicker } from '../components/CategoryPicker';
import { CubePlayer } from '../components/CubePlayer';
import { PuzzleCaseDiagram } from '../components/PuzzleCaseDiagram';
import { PuzzleFormulaLink } from '../components/PuzzleFormulaLink';
import { PuzzleViewer } from '../components/PuzzleViewer';
import { collectionCaseId, FORMULA_COLLECTIONS, type FormulaCollection } from '../data/formulaCollections';
import type { PuzzleFormula } from '../data/puzzleCatalog';
import { browsePalette } from '../lib/colorScheme';
import { useContentReveal } from '../lib/useContentReveal';
import { useDevicePrefs } from '../store/devicePrefs';
import { formatTime, setStatus, STATUS_LABEL, statusOf, timeStats, toggleFavorite, useUserData } from '../store/userStore';
import { NotFound } from './SetPage';

const statuses = ['none', 'learning', 'mastered'] as const;

function PuzzleDetail({ puzzle, formula }: { puzzle: FormulaCollection; formula: PuzzleFormula }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const prefs = useDevicePrefs();
  const twoPalette = useMemo(() => browsePalette({ set: 'ortega' }, prefs), [prefs]);
  const user = useUserData();
  const id = collectionCaseId(puzzle, formula);
  const status = statusOf({ id }, user);
  const favorite = !!user.cases[id]?.favorite;
  const stats = timeStats(id, user);
  const isOrtega = puzzle.id === 'ortega';

  return <div className="page case-page puzzle-page" data-size={isOrtega ? 2 : undefined}>
    {state?.fromPuzzleList || state?.fromPracticeResult
      ? <button type="button" className="back" aria-label="‹ 返回" onClick={() => navigate(-1)}><AppIcon name="chevron-left" size={15} />返回</button>
      : <Link className="back" to={`/set/puzzle/${puzzle.id}`} aria-label={`‹ ${puzzle.name}公式`}><AppIcon name="chevron-left" size={15} />{puzzle.name}公式</Link>}
    <FormulaFocus title={formula.name} raw={formula.alg} puzzleNotation={!isOrtega} />
    <header className="case-head">
      <PuzzleCaseDiagram puzzle={puzzle} formula={formula} />
      <div className="case-identity">
        <div className="case-title-row" data-long-name={formula.name.length > 12}>
          <h1 className="page-title">{formula.name}</h1>
          <button type="button" className={`fav-btn ${favorite ? 'fav-on' : ''}`} aria-pressed={favorite} aria-label={favorite ? '★ 已收藏' : '☆ 收藏'}
            onClick={() => toggleFavorite(id)}><AppIcon name="bookmark" size={15} />{favorite ? '已收藏' : '收藏'}</button>
        </div>
        <p className="muted">{puzzle.name} · {formula.stage}</p>
      </div>
      <div className="case-status">
        <div className="segmented status-seg" role="group" aria-label="学习状态">
          <span className="seg-thumb" aria-hidden="true" style={{ transform: `translateX(${statuses.indexOf(status) * 100}%)` }} />
          {statuses.map(s => <button key={s} type="button" className={s === status ? 'seg-on' : ''}
            aria-pressed={status === s} onClick={() => setStatus(id, s)}>{STATUS_LABEL[s]}</button>)}
        </div>
      </div>
    </header>
    <div className="case-layout">
      <div className="case-player">
        {puzzle.id === 'ortega'
          ? <CubePlayer size={2} alg={formula.alg} autoPlay={false} finish={prefs.finish} palette={twoPalette} />
          : <PuzzleViewer puzzle={puzzle.id} alg={formula.alg} setupAlg={formula.setupAlg} />}
      </div>
      <div className="case-side">
        <section className="detail-card formula-sheet">
          <div className="case-alg-heading">
            <h2>公式</h2>
            <div className="puzzle-actions">
              <Link className="chip" to={isOrtega ? '/search?size=2' : `/search?puzzle=${puzzle.id}&case=${formula.id}`}>
                {isOrtega ? '自由试转' : '从起手试转'}
              </Link>
              <Link className="chip practice-this" to={`/practice?case=${encodeURIComponent(id)}`}
                state={{ fromFormula: `/set/puzzle/${puzzle.id}/${formula.id}` }}>练这题</Link>
            </div>
          </div>
          <FormulaReading raw={formula.alg} label={formula.stage}>
            <AlgText text={formula.alg} className="alg puzzle-alg" puzzleNotation={!isOrtega} />
          </FormulaReading>
          {stats && <p className="muted small puzzle-description">最近 {stats.count} 次 · 上次 {formatTime(stats.last)} 秒 · 平均 {formatTime(stats.avg)} 秒 · 最快 {formatTime(stats.best)} 秒</p>}
          <p className="puzzle-description">{formula.description}</p>
          <a className="link-btn puzzle-source" href={formula.source} target="_blank" rel="noreferrer">查看转法资料 <AppIcon name="external-link" size={13} /></a>
        </section>
      </div>
    </div>
  </div>;
}

function PuzzleList({ puzzle }: { puzzle: FormulaCollection }) {
  const [params, setParams] = useSearchParams();
  const stages = useMemo(() => {
    const groups = new Map<string, PuzzleFormula[]>();
    for (const formula of puzzle.formulas) {
      const items = groups.get(formula.stage);
      if (items) items.push(formula);
      else groups.set(formula.stage, [formula]);
    }
    return groups;
  }, [puzzle]);
  const stage = params.get('stage') ?? '';
  const selected = stages.has(stage) ? stage : '全部';
  const revealed = useContentReveal<HTMLDivElement>(selected);
  const count = stages.get(selected)?.length ?? puzzle.formulas.length;
  const practiceParams = new URLSearchParams({ set: puzzle.id, group: selected });
  return <div className="page puzzle-page set-page">
    <header className="set-head">
      <div className="set-topline">
        <Link className="set-back" to="/" aria-label="‹ 公式库"><AppIcon name="chevron-left" size={15} />公式库</Link>
        <div className="puzzle-actions">
          <Link className="chip" to={puzzle.id === 'ortega' ? '/search?size=2' : `/search?puzzle=${puzzle.id}`}>自由试转</Link>
          <Link className="chip practice-this" to={`/practice?${practiceParams}`}>练习本组</Link>
        </div>
      </div>
      <h1 className="page-title">{puzzle.name}</h1>
      {puzzle.id === 'ortega' && <p className="puzzle-description">先直观拼成一个底面，侧色可以暂时错开。用 OLL 定向顶面，再用 PBL 同时排列两层。</p>}
      {['5x5x5', '6x6x6', '7x7x7'].includes(puzzle.id) && <p className="small muted">先拼中心、配齐棱组。降阶后可接
        <Link className="link-btn" to="/set/f2l">F2L</Link>、<Link className="link-btn" to="/set/oll">OLL</Link> 和 <Link className="link-btn" to="/set/pll">PLL</Link>。</p>}
    </header>
    <div className="set-toolbar">
      {stages.size > 1 && <CategoryPicker value={selected} groups={[
        { name: '全部', count: puzzle.formulas.length },
        ...Array.from(stages, ([name, items]) => ({ name, count: items.length })),
      ]} onChange={value => setParams(value === '全部' ? {} : { stage: value }, { replace: true })} />}
      <span className="set-count" role="status">{count} 条公式</span>
    </div>
    <div ref={revealed}>
      {Array.from(stages, ([name, formulas]) => (selected === '全部' || selected === name) &&
        <section key={name}>
          <h2 className="puzzle-stage-heading">{name}</h2>
          <div className="case-grid">{formulas.map(item => <PuzzleFormulaLink key={item.id} puzzle={puzzle} formula={item} />)}</div>
        </section>)}
    </div>
  </div>;
}

export function PuzzlePage() {
  const { puzzleId, formulaId } = useParams();
  const puzzle = FORMULA_COLLECTIONS.find(item => item.id === puzzleId);
  if (!puzzle) return <NotFound />;
  if (!formulaId) return <PuzzleList puzzle={puzzle} />;
  const formula = puzzle.formulas.find(item => item.id === formulaId);
  return formula ? <PuzzleDetail key={collectionCaseId(puzzle, formula)} puzzle={puzzle} formula={formula} /> : <NotFound />;
}
