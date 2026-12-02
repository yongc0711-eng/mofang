import { AppIcon } from '../components/AppIcon';
import { useContentReveal } from '../lib/useContentReveal';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CaseCard } from '../components/CaseCard';
import { PRACTICE_SETS, SIZE_NAME, sizeOfSet, type PracticeSize } from '../lib/practiceCatalog';
import { FourFormulaLink } from './FourByFourPage';
import { matchesMyCase, type MyCaseList } from '../lib/myCaseFilters';
import { useUserData } from '../store/userStore';
import { PuzzleFormulaLink } from '../components/PuzzleFormulaLink';

export function MyCasesPage({ list }: { list: MyCaseList }) {
  const user = useUserData();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const size = params.get('size') === 'extra' ? 'extra' : params.get('size') === '2' ? 2 : params.get('size') === '4' ? 4 : 3;
  const resultMotion = useContentReveal<HTMLDivElement>(size);
  const { filter, label } = list;
  const isFavorites = filter === 'favorite';
  const groups = PRACTICE_SETS.map(set => ({
    set, puzzle: sizeOfSet(set.id),
    cases: set.cases.filter(c => matchesMyCase(c, user, filter)),
  })).filter(group => group.cases.length > 0);
  const visible = groups.filter(({ puzzle }) => size === 'extra' ? typeof puzzle === 'string' : puzzle === size);
  const practiceTo = (puzzle: PracticeSize) => isFavorites
    ? `/practice?favorites=${puzzle}` : `/practice?status=${filter}&size=${puzzle}`;
  const sizeLabel = size === 'extra' ? '其他器型' : SIZE_NAME[size];
  const backToMe = () => {
    if (state?.fromMe) navigate(-1);
    else navigate('/me', { replace: true });
  };

  return (
    <div className="page">
      <button type="button" className="back" aria-label="‹ 我的" onClick={backToMe}><AppIcon name="chevron-left" size={15} />我的</button>
      <h1 className="page-title">{isFavorites ? '我的收藏' : label}</h1>
      <div className="my-cases-toolbar">
        <div className="segmented my-cases-size" role="group" aria-label={isFavorites ? '收藏阶数' : '魔方阶数'}>
          {size !== 'extra' && <span className="seg-thumb" aria-hidden="true" style={{ transform: `translateX(${(size - 2) * 100}%)` }} />}
          {([2, 3, 4] as const).map(n => <button key={n} type="button" className={size === n ? 'seg-on' : ''}
            aria-pressed={size === n} onClick={() => setParams({ size: String(n) }, { replace: true, state })}>
            {SIZE_NAME[n]}
          </button>)}
        </div>
        {(size === 'extra' || groups.some(({ puzzle }) => typeof puzzle === 'string')) && <button type="button"
          className={size === 'extra' ? 'chip chip-on' : 'chip'} aria-pressed={size === 'extra'}
          onClick={() => setParams({ size: 'extra' }, { replace: true, state })}>其他器型</button>}
        {visible.length > 0 && size !== 'extra' && <Link className="chip" to={practiceTo(size)}>练习{label}</Link>}
      </div>
      <div ref={resultMotion}>
        {visible.length > 0 ? visible.map(({ set, puzzle, cases }) => (
          <section className="my-cases-group" key={set.id} aria-labelledby={`my-cases-${set.id}`}>
            <div className="my-cases-group-head">
              <h2 id={`my-cases-${set.id}`}>{set.name}</h2>
              {filter === 'learning' && <span className="muted small">{cases.length} 个学习中</span>}
              {(filter === 'learning' || size === 'extra') && <Link className="chip" to={`${practiceTo(puzzle)}&set=${set.id}`}
                aria-label={`练习本组：${set.name}`}>练习本组</Link>}
            </div>
            <div className="case-grid">{cases.map(c => {
              if ('collection' in c) return <PuzzleFormulaLink key={c.id} puzzle={c.collection} formula={c.formula} />;
              if (c.set === '4x4') return <FourFormulaLink key={c.id} formula={c.formula} returnToList />;
              return <CaseCard key={c.id} c={c} />;
            })}</div>
          </section>
        )) : <p className="empty" role="status">{isFavorites
          ? `还没有${sizeLabel}收藏。去公式详情点「收藏」即可加入。`
          : `还没有标为「${label}」的${sizeLabel}情形。可在公式详情修改学习状态。`}</p>}
      </div>
    </div>
  );
}
