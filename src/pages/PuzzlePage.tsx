import { Fragment, useMemo } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PuzzleFormulaLink } from '../components/PuzzleFormulaLink';
import { PuzzleViewer } from '../components/PuzzleViewer';
import { collectionCaseId, FORMULA_COLLECTIONS } from '../data/formulaCollections';
import { CubePlayer } from '../components/CubePlayer';
import { setStatus, STATUS_LABEL, statusOf, toggleFavorite, useUserData } from '../store/userStore';
import { useDevicePrefs } from '../store/devicePrefs';
import { NotFound } from './SetPage';
import { browsePalette } from '../lib/colorScheme';

export function PuzzlePage() {
  const { puzzleId, formulaId } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const user = useUserData();
  const prefs = useDevicePrefs();
  const twoPalette = useMemo(() => browsePalette({ set: 'ortega' }, prefs), [prefs]);
  const puzzle = FORMULA_COLLECTIONS.find(item => item.id === puzzleId);
  if (!puzzle) return <NotFound />;
  const formula = puzzle.formulas.find(item => item.id === formulaId);
  if (formulaId && !formula) return <NotFound />;
  const trial = <Link className="chip" to={puzzle.id === 'ortega' ? '/search?size=2' : `/search?puzzle=${puzzle.id}`}>自由试转</Link>;
  const record = formula ? { id: collectionCaseId(puzzle, formula) } : undefined;
  if (formula) return <div className="page puzzle-page">
    {state?.fromPuzzleList
      ? <button type="button" className="back" onClick={() => navigate(-1)}>‹ 返回</button>
      : <Link className="set-back" to={`/set/puzzle/${puzzle.id}`}>‹ {puzzle.name}公式</Link>}
    <p className="muted small">{puzzle.name} · {formula.stage}</p>
    <div className="four-heading"><h1 className="page-title">{formula.name}</h1>
      {record && <button type="button" className="fav-btn" aria-pressed={!!user.cases[record.id]?.favorite}
        onClick={() => toggleFavorite(record.id)}>{user.cases[record.id]?.favorite ? '★ 已收藏' : '☆ 收藏'}</button>}
    </div>
    <p className="puzzle-description">{formula.description}</p>
    {puzzle.id === 'ortega' ? <CubePlayer size={2} alg={formula.alg} autoPlay={false} finish={prefs.finish} palette={twoPalette} />
      : <PuzzleViewer puzzle={puzzle.id} alg={formula.alg} setupAlg={formula.setupAlg} />}
    <section className="detail-card">
      <div className="case-alg-heading"><h2>公式</h2>{puzzle.id === 'ortega' ? trial :
        <Link className="chip" to={`/search?puzzle=${puzzle.id}&case=${formula.id}`}>从起手试转</Link>}</div>
      <code className="puzzle-alg">{formula.alg}</code>
      <a className="link-btn puzzle-source" href={formula.source} target="_blank" rel="noreferrer">查看转法资料 ↗</a>
      {record && <div className="chips" role="group" aria-label="学习状态">
        {(['none', 'learning', 'mastered'] as const).map(status =>
          <button type="button" key={status} className={statusOf(record, user) === status ? 'chip chip-on' : 'chip'}
            aria-pressed={statusOf(record, user) === status} onClick={() => setStatus(record.id, status)}>{STATUS_LABEL[status]}</button>)}
      </div>}
    </section>
  </div>;
  const stages = [...new Set(puzzle.formulas.map(item => item.stage))];
  const stageFilter = stages.find(stage => stage === params.get('stage')) ?? '';
  return <div className="page puzzle-page set-page">
    <Link className="set-back" to="/">‹ 公式库</Link>
    <h1 className="page-title">{puzzle.name}</h1>
    {puzzle.id === 'ortega' && <p className="puzzle-description">先直观拼成一个底面，侧色可以暂时错开。用 OLL 定向顶面，再用 PBL 同时排列两层。</p>}
    <div className="puzzle-list-meta"><span className="small muted">{puzzle.formulas.length} 条公式</span>{trial}</div>
    {['5x5x5', '6x6x6', '7x7x7'].includes(puzzle.id) && <p className="small muted">先拼中心、配齐棱组。降阶后可接
      <Link className="link-btn" to="/set/f2l">F2L</Link>、<Link className="link-btn" to="/set/oll">OLL</Link> 和 <Link className="link-btn" to="/set/pll">PLL</Link>。</p>}
    {stages.length > 1 && <select className="puzzle-stage-select" aria-label="解法阶段" value={stageFilter}
      onChange={event => setParams(event.target.value ? { stage: event.target.value } : {}, { replace: true })}>
      <option value="">全部阶段</option>
      {stages.map(stage => <option key={stage} value={stage}>{stage}（{puzzle.formulas.filter(item => item.stage === stage).length}）</option>)}
    </select>}
    {stages.filter(stage => !stageFilter || stageFilter === stage).map(stage => <Fragment key={stage}>
      <h2 className="puzzle-stage-heading">{stage}</h2>
      <div className="case-grid">{puzzle.formulas.filter(item => item.stage === stage).map(item =>
        <PuzzleFormulaLink key={item.id} puzzle={puzzle} formula={item} />)}</div>
    </Fragment>)}
  </div>;
}
