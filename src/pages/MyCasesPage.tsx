import { useContentReveal } from '../lib/useContentReveal';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CaseCard } from '../components/CaseCard';
import { PRACTICE_SETS, SIZE_NAME, sizeOfSet } from '../lib/practiceCatalog';
import { FourFormulaLink } from './FourByFourPage';
import { matchesMyCase, type MyCaseList } from '../lib/myCaseFilters';
import { useUserData } from '../store/userStore';

export function MyCasesPage({ list }: { list: MyCaseList }) {
  const user = useUserData();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const size = params.get('size') === '2' ? 2 : params.get('size') === '4' ? 4 : 3;
  const resultMotion = useContentReveal<HTMLDivElement>(size);
  const { filter, label } = list;
  const isFavorites = filter === 'favorite';
  const visible = PRACTICE_SETS.filter(set => sizeOfSet(set.id) === size).map(set => ({
    set,
    cases: set.cases.filter(c => matchesMyCase(c, user, filter)),
  })).filter(group => group.cases.length > 0);
  const practiceTo = isFavorites ? `/practice?favorites=${size}` : `/practice?status=${filter}&size=${size}`;
  const sizeLabel = SIZE_NAME[size];
  const backToMe = () => {
    if (state?.fromMe) navigate(-1);
    else navigate('/me', { replace: true });
  };

  return (
    <div className="page">
      <button type="button" className="back" onClick={backToMe}>‹ 我的</button>
      <h1 className="page-title">{isFavorites ? '我的收藏' : label}</h1>
      <div className="my-cases-toolbar">
        <div className="segmented my-cases-size" role="group" aria-label={isFavorites ? '收藏阶数' : '魔方阶数'}>
          <span className="seg-thumb" aria-hidden="true" style={{ transform: `translateX(${(size - 2) * 100}%)` }} />
          {([2, 3, 4] as const).map(n => <button key={n} type="button" className={size === n ? 'seg-on' : ''}
            aria-pressed={size === n} onClick={() => setParams({ size: String(n) }, { replace: true, state })}>
            {SIZE_NAME[n]}
          </button>)}
        </div>
        {visible.length > 0 && <Link className="chip" to={practiceTo}>练习{label}</Link>}
      </div>
      <div ref={resultMotion}>
        {visible.length > 0 ? visible.map(({ set, cases }) => (
          <section className="my-cases-group" key={set.id} aria-labelledby={`my-cases-${set.id}`}>
            <div className="my-cases-group-head">
              <h2 id={`my-cases-${set.id}`}>{set.name}</h2>
              {filter === 'learning' && (
                <>
                  <span className="muted small">{cases.length} 个学习中</span>
                  <Link className="chip" to={`${practiceTo}&set=${set.id}`} aria-label={`练习本组：${set.name}`}>练习本组</Link>
                </>
              )}
            </div>
            <div className="case-grid">{cases.map(c => c.set === '4x4'
              ? <FourFormulaLink key={c.id} formula={c.formula} returnToList /> : <CaseCard key={c.id} c={c} />)}</div>
          </section>
        )) : <p className="empty" role="status">{isFavorites
          ? `还没有${sizeLabel}收藏。去公式详情点「收藏」即可加入。`
          : `还没有标为「${label}」的${sizeLabel}情形。可在公式详情修改学习状态。`}</p>}
      </div>
    </div>
  );
}
