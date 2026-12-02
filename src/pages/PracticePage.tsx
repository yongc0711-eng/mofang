import { useContentReveal } from '../lib/useContentReveal';
import { initializeColorPools, snapshotPools, pickPracticeColors, colorBottom, paletteFor, type PracticeColors, type PracticeColorPools } from '../lib/practiceColors';
import { bottomPalette, type Palette } from '../lib/colorScheme';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlgText } from '../components/AlgText';
import { AppIcon } from '../components/AppIcon';
import { CaseDiagram } from '../components/CaseDiagram';
import { practiceViewFor, viewForPrimary } from '../components/CaseCard';
import { caseState } from '../lib/cases';
import { SelfRecognitionOption, PracticeRecognition } from '../components/PracticeRecognition';
import { getCase, getSet } from '../data';
import { PRACTICE_SETS, SIZE_NAME, casePath, getPracticeCase, parsePracticeSize, sizeOfSet, type PracticeCase, type PracticeSetId, type PracticeSize } from '../lib/practiceCatalog';
import { PuzzlePicker } from '../components/PuzzlePicker';
import { PracticeLists } from '../components/PracticeLists';
import { FourThumbnail } from './FourByFourPage';
import { PuzzleCaseDiagram } from '../components/PuzzleCaseDiagram';
import { puzzleSetup } from '../lib/puzzleSetup';
import { fourSetup } from '../lib/cube4';
import { ZB_FINISHES, zbChainTarget } from '../lib/zbChain';
import { caseState2, diagramColors2, is2x2Set } from '../lib/cases2';
import { compatiblePracticeSession } from '../lib/practiceRestore';
import { STICKERS2 } from '../lib/cube2';
import { sampleTarget2 } from '../lib/practice2';
import { CaseDiagram2 } from '../components/CaseDiagram2';
import { Recognition2 } from '../components/Recognition2';
import { getUi, setUi } from '../lib/uiState';
import { matchesMyCase, type MyCaseFilter } from '../lib/myCaseFilters';
import { pickCase } from '../lib/practice';
import { invalidateSpace, spaceDown, spaceUp, watchPressCancellation, type SpaceHold } from '../lib/practiceKeys';
import {
  DOC_ID,
  clearSession,
  elapsedOf,
  loadSession,
  resumeTimer,
  saveSession,
  startTimer,
  stopTimer,
  type PracticeSession,
  type Timer,
} from '../lib/practiceSession';
import { createWakeLock, type ScreenWakeLock } from '../lib/wakeLock';
import { sampleTarget } from '../lib/practiceSample';
import { invertMoves } from '../lib/cube';
import { movesToString, parseAlg } from '../lib/alg';
import { prepareSetup } from '../lib/prepareSetup';
import { type PreparedSetup } from '../lib/practiceTarget';
import { practiceInstructions } from '../lib/practiceInstructions';
import { setupText } from '../lib/setupText';
import { useDevicePrefs, type BottomColor } from '../store/devicePrefs';
import { PracticeColorsDialog } from '../components/PracticeColorsDialog';
import {
  STATUS_LABEL,
  addTime,
  addSplitTimes,
  formatTime,
  primaryAlgOf,
  timeStats,
  useUserData,
} from '../store/userStore';
import { type AlgCase, type CaseSet, type LearnStatus } from '../types';
import './practiceSetup.css';
import './practiceSession.css';

type StatusFilter = 'all' | 'favorite' | LearnStatus;
const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'favorite', label: '收藏' },
  { id: 'none', label: STATUS_LABEL.none },
  { id: 'learning', label: STATUS_LABEL.learning },
  { id: 'mastered', label: STATUS_LABEL.mastered },
];


interface PracticeFilters {
  sets: PracticeSetId[];
  chain?: boolean;
  group: string;
  filter: StatusFilter;
  picked: string[];
  showPicker: boolean;
}

interface PracticeSelection {
  size: PracticeSize;
  scopes: Partial<Record<PracticeSize, PracticeFilters>>;
}

interface PracticeScope extends PracticeColorPools, PracticeSelection {
  bottoms?: BottomColor[];
}

const defaultFilters = (): PracticeFilters => ({ sets: [], group: '全部', filter: 'all', picked: [], showPicker: false });
const emptyScope = defaultFilters();

function selectRequestedSet(selection: PracticeSelection, id: PracticeSetId): PracticeSelection {
  const size = sizeOfSet(id);
  const { sets } = selection.scopes[size] ?? emptyScope;
  if (sets.length === 1 && sets[0] === id) {
    return size === selection.size ? selection : { ...selection, size };
  }
  return { size, scopes: { ...selection.scopes, [size]: { ...defaultFilters(), sets: [id] } } };
}

function selectRequestedScope(selection: PracticeSelection, id: PracticeSetId | null, filter: MyCaseFilter | null, size: PracticeSize | undefined, chain: boolean, stage: string | null): PracticeSelection {
  if (chain) {
    return { size: 3, scopes: { ...selection.scopes, 3: { ...defaultFilters(), sets: ['zbls'], chain: true } } };
  }
  if (filter && size) {
    const sets = id && sizeOfSet(id) === size ? [id] : [];
    return { size, scopes: { ...selection.scopes, [size]: { ...defaultFilters(), sets, filter } } };
  }
  if (!id) return size && size !== selection.size ? { ...selection, size } : selection;
  if (stage && (stage === '全部' || PRACTICE_SETS.find(set => set.id === id)?.cases.some(c => c.group === stage))) {
    const puzzle = sizeOfSet(id);
    return { size: puzzle, scopes: { ...selection.scopes, [puzzle]: { ...defaultFilters(), sets: [id], group: stage } } };
  }
  const next = selectRequestedSet(selection, id);
  const current = next.scopes[next.size];
  return current?.chain ? { ...next, scopes: { ...next.scopes, [next.size]: { ...current, chain: false } } } : next;
}

const IDLE: Timer = { phase: 'ready', elapsedMs: 0, runningSince: null };
interface Question {
  c: PracticeCase;
  secondId?: string;
  alg: string;
  scramble: string;
  bottom?: BottomColor;
  colors?: PracticeColors;
  prepared?: PreparedSetup;
  fromSession?: boolean;
}

const isPracticeSet = (id: string): id is PracticeSetId => PRACTICE_SETS.some((s) => s.id === id);

/** done 对照主公式；训练期间保留本题采样终态。仅选择图解输入，不变更目标。 */
export function PracticeQuestionDiagram({ c, set, bottom, prepared, phase, palette }: {
  c: AlgCase; set: Pick<CaseSet, 'view'>; bottom: BottomColor;
  prepared: Pick<PreparedSetup, 'state'> | null | undefined; phase: string; palette?: Palette;
}) {
  if (set.view === 'top2' || set.view === 'both2') {
    const colors = prepared && phase !== 'done'
      ? prepared.state.map(id => palette ? palette[STICKERS2[id].face] : STICKERS2[id].face)
      : diagramColors2(c, palette);
    return <CaseDiagram2 colors={colors} view={set.view} />;
  }
  return prepared && phase !== 'done'
    ? <CaseDiagram c={c} view={set.view} bottom={bottom} state={prepared.state} palette={palette} />
    : <CaseDiagram c={c} view={set.view} bottom={bottom} palette={palette} />;
}

export function PracticePage() {
  const [params] = useSearchParams();
  const id = params.get('case');
  return id ? <CasePracticeEntry key={id} caseId={id} /> : <PracticeSettings />;
}

function restorePractice() {
  const session = loadSession(Date.now(), id => !!getPracticeCase(id), DOC_ID);
  if (session && !compatiblePracticeSession(session)) {
    clearSession();
    return null;
  }
  return session;
}

function CasePracticeEntry({ caseId }: { caseId: string }) {
  const c = getPracticeCase(caseId);
  const prefs = useDevicePrefs();
  const user = useUserData();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [saved, setSaved] = useState(restorePractice);
  const [colorPools] = useState(() => initializeColorPools(getUi<Partial<PracticeScope>>('practice:scope', {}), prefs));
  if (!c) return <div className="page"><p className="empty">找不到这个情形。<Link to="/practice" replace>返回练习</Link></p></div>;

  const selected = state?.practiceAlg;
  const classic = !('formula' in c);
  const continuation = classic && c.continuationAlg && `${c.algs[0]} ${c.continuationAlg}`;
  const sameCase = saved?.singleCase && saved.question.id === c.id;
  let alg = sameCase ? saved.question.alg : classic ? primaryAlgOf(c, user) : c.formula.alg;
  if (classic && typeof selected === 'string' && (c.algs.includes(selected) || selected === continuation ||
      (user.cases[c.id]?.customAlgs?.includes(selected) && viewForPrimary(c, selected).algs[0] === selected))) {
    alg = selected;
  }
  if (saved && !(sameCase && saved.question.alg === alg)) {
    return <div className="page">
      <h1 className="page-title">已有一轮练习</h1>
      <p>上一轮已完成 {saved.count} 题。要切换到 {c.name} 吗？</p>
      <div className="button-row">
        <Link className="btn" to="/practice" replace>继续原练习</Link>
        <button type="button" className="btn" onClick={() => { clearSession(); setSaved(null); }}>结束原练习，练这题</button>
      </div>
    </div>;
  }
  return <Session pool={[c]} colorPools={colorPools} restore={saved} singleAlg={alg}
    onExit={() => state?.fromFormula === casePath(c) ? navigate(-1) : navigate('/practice', { replace: true })} />;
}

function PracticeSettings() {
  const [searchParams] = useSearchParams();
  const { key: locationKey, state: entryState } = useLocation();
  const navigate = useNavigate();
  const requestedSet = searchParams.get('set');
  const validRequested = requestedSet && isPracticeSet(requestedSet) ? requestedSet : null;
  const requestChain = validRequested === 'zbls' && searchParams.get('mode') === 'chain';
  const favorites = parsePracticeSize(searchParams.get('favorites'));
  const stage = searchParams.get('group');
  const status = searchParams.get('status');
  const directSize = favorites ?? parsePracticeSize(searchParams.get('size'));
  const directFilter = favorites ? 'favorite' : directSize && (status === 'mastered' || status === 'learning') ? status : null;
  const requestKey = `practice:entry:${locationKey}`;
  const user = useUserData();
  const prefs = useDevicePrefs();
  const saved = getUi<Partial<PracticeScope & PracticeFilters>>('practice:scope', {});
  const [previousSelection] = useState<PracticeSelection>(() => {
    if (!saved.scopes && entryState?.practiceSelection) return entryState.practiceSelection;
    const size = saved.size ?? 3;
    const scopes = { ...saved.scopes };
    // 兼容此前只记一个阶数的内存快照。
    if (!saved.scopes) {
      scopes[size] = {
        sets: (saved.sets ?? []).filter(id => isPracticeSet(id) && sizeOfSet(id) === size),
        group: saved.group ?? '全部', filter: saved.filter ?? 'all',
        picked: saved.picked ?? [], showPicker: saved.showPicker ?? false,
      };
    }
    return { size, scopes };
  });
  const [selection, setSelection] = useState<PracticeSelection>(() => getUi(requestKey, false) ? previousSelection :
    selectRequestedScope(previousSelection, validRequested, directFilter, directSize, requestChain, stage));
  // 公式组和「我的」直达只应用一次。详情返回时沿用之后的手动选择。
  useLayoutEffect(() => {
    if ((!validRequested && !directSize) || getUi(requestKey, false)) return;
    setSelection(current => selectRequestedScope(current, validRequested, directFilter, directSize, requestChain, stage));
  }, [requestKey, validRequested, directFilter, directSize, requestChain, stage]);
  const { size, scopes } = selection;
  const [scopeOpen, setScopeOpen] = useState(false);
  const optionsMotion = useContentReveal<HTMLDivElement>(size);
  const { sets, group, filter, picked, showPicker, chain } = scopes[size] ?? emptyScope;
  const [colorPools, setColorPools] = useState(() => initializeColorPools(saved, prefs));
  const { cfopBottoms, rouxBottoms, rouxPairsByBottom, twoByTwoBottoms } = colorPools;
  // 有未过期的会话就直接进练习，不先闪设置页。读取时只会清掉无效会话，重复调用是安全的。
  // 同一文档里切路由回来的 running 会话仍在走；重载或冷启动回来的是 paused（见 practiceSession）
  const [restored, setRestored] = useState(restorePractice);
  const [practicing, setPracticing] = useState(restored !== null);

  const availableSets = useMemo(() => PRACTICE_SETS.filter(s => sizeOfSet(s.id) === size), [size]);
  const candidates = useMemo(() => availableSets.filter(s => !sets.length || sets.includes(s.id)).flatMap(s => s.cases), [availableSets, sets]);
  const groups = [...new Set(candidates.map(c => c.group))];

  const pool = useMemo(() => {
    if (picked.length) return candidates.filter((c) => picked.includes(c.id));
    return candidates.filter((c) => {
      if (group !== '全部' && c.group !== group) return false;
      if (filter === 'all') return true;
      return matchesMyCase(c, user, filter);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, sets, group, filter, picked, user]);

  const updateScope = (update: (scope: PracticeFilters) => Partial<PracticeFilters>) => {
    setSelection(current => {
      const scope = current.scopes[size] ?? emptyScope;
      return { ...current, scopes: { ...current.scopes, [size]: { ...scope, ...update(scope) } } };
    });
  };
  const toggleSet = (id: PracticeSetId) => updateScope(scope => ({
    sets: scope.sets.includes(id) ? scope.sets.filter(set => set !== id) : [...scope.sets, id],
    group: '全部', picked: [],
  }));
  const togglePick = (id: string) => updateScope(scope => ({
    picked: scope.picked.includes(id) ? scope.picked.filter(caseId => caseId !== id) : [...scope.picked, id],
  }));

  const zbPool = pool.filter(c => c.set === 'zbls');
  const useChain = !!chain && size === 3 && zbPool.length > 0;
  const targetPool = useChain ? zbPool : pool;
  const explicitScope = !!(directSize || validRequested);
  const restoredIds = new Set(restored?.poolIds);
  // 旧二至四阶入口沿用「先接着练，结束后打开目标范围」。新增的器型、Ortega 和分组入口可立即切换。
  const collectionEntry = validRequested === 'ortega' || typeof (validRequested ? sizeOfSet(validRequested) : directSize) === 'string' || stage !== null;
  const collectionSession = explicitScope && restored?.poolIds.every(id => {
    const item = getPracticeCase(id);
    return item && 'collection' in item;
  });
  const scopeConflict = explicitScope && (collectionEntry || collectionSession) && restored && (restored.singleCase || !!restored.chain !== useChain ||
    targetPool.length !== restoredIds.size || targetPool.some(c => !restoredIds.has(c.id)));

  const rememberScope = useCallback(() => {
    setUi<PracticeScope>('practice:scope', { size, scopes, cfopBottoms, rouxBottoms, rouxPairsByBottom, twoByTwoBottoms });
  }, [size, scopes, cfopBottoms, rouxBottoms, rouxPairsByBottom, twoByTwoBottoms]);
  useEffect(() => {
    if (scopeConflict) return;
    if (explicitScope) setUi(requestKey, true);
    rememberScope();
  }, [scopeConflict, explicitScope, requestKey, rememberScope]);

  // 开练后用会话入口承接刷新和详情返回，原链接不再覆盖用户手选的实际范围。
  useLayoutEffect(() => {
    if (practicing && explicitScope && !scopeConflict) {
      navigate('/practice', { replace: true, state: { ...entryState, practiceSelection: selection } });
    }
  }, [practicing, explicitScope, scopeConflict, navigate, entryState, selection]);

  if (scopeConflict && restored) {
    const target = [PRACTICE_SETS.find(s => s.id === validRequested)?.name ?? SIZE_NAME[size],
      group !== '全部' && group, filter !== 'all' && FILTERS.find(f => f.id === filter)?.label, useChain && 'ZB 连练'].filter(Boolean).join(' · ');
    return <div className="page">
      <h1 className="page-title">已有一轮练习</h1>
      <p>上一轮已完成 {restored.count} 题。要切换到「{target}」吗？</p>
      <div className="button-row">
        <Link className="btn" to="/practice" replace onClick={() => setSelection(previousSelection)}>继续原练习</Link>
        <button type="button" className="btn" onClick={() => {
          clearSession();
          setRestored(null);
          setPracticing(false);
        }}>结束原练习，切换范围</button>
      </div>
    </div>;
  }
  if (practicing) {
    const sessionPool = restored ? restored.poolIds.map((id) => getPracticeCase(id)!) : targetPool;
    return (
      <Session
        pool={sessionPool}
        colorPools={colorPools}
        restore={restored}
        chain={restored ? !!restored.chain : useChain}
        singleAlg={restored?.singleCase ? restored.question.alg : undefined}
        onExit={() => {
          setRestored(null);
          setPracticing(false);
        }}
      />
    );
  }

  const setNames = availableSets.filter(set => sets.includes(set.id)).map(set => set.name);
  const statusLabel = FILTERS.find(item => item.id === filter)!.label;
  const setSummary = setNames.length > 2 ? `${setNames.slice(0, 2).join('、')} 等 ${setNames.length} 组` : setNames.join('、') || '全部公式组';
  const scopeSummary = [
    picked.length ? `手选 ${picked.length} 个情形` : setSummary,
    !picked.length && group !== '全部' && group,
    !picked.length && filter !== 'all' && statusLabel,
    useChain && 'ZB 连练',
  ].filter(Boolean).join(' · ');
  function trainingTitle() {
    if (useChain) return 'ZBLS → ZBLL 连练';
    if (picked.length) return '自选情形练习';
    if (setNames.length === 1) return setNames[0] + ' 专练';
    if (filter !== 'all') return statusLabel + '专项练习';
    return SIZE_NAME[size] + (sets.length ? '组合练习' : '综合练习');
  }
  return (
    <div className="page practice-setup">
      <header className="practice-settings-head">
        <h1 className="page-title">练习</h1>
        <PuzzlePicker context="练习" value={size} onChange={puzzle => setSelection(current => ({ ...current, size: puzzle }))} />
      </header>

      <section className="practice-start" aria-labelledby="practice-session-title">
        <div className="practice-start-heading">
          <h2 id="practice-session-title" className="practice-session-title">{trainingTitle()}</h2>
          <p className="practice-pool">范围内共 {useChain ? zbPool.length : pool.length} 个情形</p>
          <AppIcon name="timer" size={56} className="practice-start-clock" />
        </div>
        <p className="practice-suggestion">{pool.length === 0 ? '当前范围没有可练的情形，可调整公式组或学习状态。' :
          useChain ? '首段和顶层分别计时。' : '优先练习学习中及耗时较长的情形。'}</p>
        <button type="button" className="btn btn-big" disabled={pool.length === 0} onClick={() => setPracticing(true)}>
          <AppIcon name="play" size={16} />开始练习
        </button>
      </section>
      <div ref={optionsMotion} className="practice-options">
        <section className="practice-scope">
          <button type="button" className="practice-scope-toggle" aria-label="练习范围"
            aria-expanded={scopeOpen} aria-controls="practice-scope-fields" aria-describedby="practice-scope-summary"
            onClick={() => setScopeOpen(value => !value)}>
            <AppIcon name="filter" size={18} /><strong>练习范围</strong>
            <small className="practice-scope-summary" id="practice-scope-summary">{scopeSummary}</small>
            <AppIcon name="chevron-down" size={15} />
          </button>
          <div id="practice-scope-fields" className="practice-scope-fields" hidden={!scopeOpen}>
            <h2>公式组</h2>
            <div className="chips" role="group" aria-label="选择公式组">
              {availableSets.map((s) => (
                <button key={s.id} className={`chip ${sets.includes(s.id) ? 'chip-on' : ''}`} aria-pressed={sets.includes(s.id)} onClick={() => toggleSet(s.id)}>
                  {s.name}
                </button>
              ))}
            </div>
            <p className="practice-field-note">可多选，留空时练全部公式组。</p>
            {size === 3 && zbPool.length > 0 && <label className="practice-mode-option">
              <input type="checkbox" checked={useChain} onChange={e => {
                const checked = e.target.checked;
                updateScope(() => ({ chain: checked }));
              }} />
              <span><strong>ZBLS → ZBLL 连练</strong><small className="muted">从范围内选 ZBLS，接着解同一颗魔方的顶层。</small></span>
            </label>}

            <div>
              {picked.length > 0 && <p className="practice-field-note">当前按手选情形出题。清空手选后，这里的筛选会生效。</p>}
              {/* 分组只有在单个公式组里才有意义，多个组混在一起时标签太多 */}
              {(sets.length === 1 || availableSets.length === 1) && groups.length > 1 && (
                <>
                  <h2>分组</h2>
                  <div className="chips wrap" role="group" aria-label="按分组筛选">
                    {['全部', ...groups].map((g) => (
                      <button key={g} className={`chip ${group === g ? 'chip-on' : ''}`} aria-pressed={group === g} onClick={() => updateScope(() => ({ group: g }))}>
                        {g}
                      </button>
                    ))}
                  </div>
                </>
              )}
              <h2>学习状态</h2>
              <div className="chips practice-status" role="group" aria-label="按学习状态筛选">
                {FILTERS.map((f) => (
                  <button key={f.id} className={`chip ${filter === f.id ? 'chip-on' : ''}`} aria-pressed={filter === f.id} onClick={() => updateScope(() => ({ filter: f.id }))}>
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
        <section className="practice-pick" aria-label="手选情形与练习单">
          <PracticeLists key={size} size={size} candidates={candidates} picked={picked} open={showPicker}
            onToggle={() => updateScope(scope => ({ showPicker: !scope.showPicker }))}
            onClear={() => updateScope(() => ({ picked: [] }))} onPick={togglePick} onLoad={(list, start) => {
              updateScope(() => ({ ...defaultFilters(), picked: list.caseIds, showPicker: true, chain: false }));
              if (start) setPracticing(true);
            }} />
        </section>
        <SelfRecognitionOption />
        {(size === 2 || size === 3) && <PracticeColorsDialog key={size} size={size} colorPools={colorPools} onChange={setColorPools} />}
      </div>
    </div>
  );
}

function Session({
  pool: initialPool,
  colorPools: initialColorPools,
  restore,
  singleAlg,
  chain = false,
  onExit,
}: {
  pool: PracticeCase[];
  colorPools: PracticeColorPools;
  restore: PracticeSession | null;
  singleAlg?: string;
  chain?: boolean;
  onExit: () => void;
}) {
  // 练习中记录用时会让用户数据变化，范围要在开始时固定，否则会中途换题
  const [pool] = useState(initialPool);
  const [colorPools] = useState(() => snapshotPools(initialColorPools));
  const user = useUserData();
  const prefs = useDevicePrefs();
  const userRef = useRef(user);
  userRef.current = user;
  const [requested, setQuestion] = useState<Question | null>(() => {
    const base = restore && getPracticeCase(restore.question.id);
    if (!restore || !base) return null;
    // Keep the stored string and timer, including legacy sessions with unknown original bottom.
    const { alg, prepared } = restore.question;
    if ('formula' in base || alg === base.algs[0]) {
      return { c: base, alg, scramble: restore.question.scramble, prepared, secondId: restore.chain?.secondId, fromSession: true };
    }
    if (restore.singleCase) return { c: viewForPrimary(base, alg), alg, scramble: restore.question.scramble, prepared, fromSession: true };
    const { view } = practiceViewFor(base, alg);
    const scramble = prepared?.scramble ?? restore.question.scramble;
    return { c: view, alg, scramble: view === base ? restore.question.scramble : scramble, prepared, fromSession: true };
  });
  const [question, setReadyQuestion] = useState<Question | null>(requested);
  const [preparationError, setPreparationError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!requested || requested.fromSession) return;
    if ('formula' in requested.c && requested.c.set !== 'ortega') { setReadyQuestion(requested); return; }
    const controller = new AbortController();
    setReadyQuestion(null);
    setPreparationError('');
    // Complete colors were frozen when this request was drawn; store updates never recolor it.
    const colors = requested.colors;
    if (!colors) { setPreparationError('题目缺少配色快照'); return; }
    try {
      const sample = 'collection' in requested.c ? { state: caseState2({ algs: [requested.c.formula.alg] }), auf: '' }
        : requested.secondId ? { state: zbChainTarget(requested.c, getCase(requested.secondId)!), auf: '' }
        : is2x2Set(requested.c.set) ? { state: sampleTarget2(requested.c), auf: '', variation: 0 }
        : singleAlg ? { state: caseState(requested.c), auf: '' } : sampleTarget(requested.c, requested.scramble);
      void prepareSetup(sample.state, colors, controller.signal).then((prepared) => {
        if (!controller.signal.aborted) {
          const alg = requested.c.set === 'eolr' && sample.auf
            ? `${movesToString(invertMoves(parseAlg(sample.auf)))} ${requested.alg}` : requested.alg;
          setReadyQuestion({ ...requested, alg, scramble: prepared.scramble, prepared });
        }
      }).catch((error: unknown) => {
        if (!controller.signal.aborted) setPreparationError(error instanceof Error ? error.message : '准备失败');
      });
    } catch (error) {
      setPreparationError(error instanceof Error ? error.message : '准备失败');
    }
    return () => controller.abort();
    // Only a new request or explicit retry generates a target, not palette/store subscriptions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requested, attempt, singleAlg]);
  // 同一文档恢复的 running 会话继续走（用时包含离开的时间）；重载或冷启动恢复的是 paused，点屏幕才继续
  const [timer, setTimer] = useState<Timer>(
    restore ? { phase: restore.phase, elapsedMs: restore.elapsedMs, runningSince: restore.runningSince } : IDLE,
  );
  const [now, setNow] = useState(() => Date.now());
  const [splitMs, setSplitMs] = useState<number | null>(restore?.chain?.splitMs ?? null);
  const [count, setCount] = useState(restore?.count ?? 0);
  // 同一文档里恢复 running 是无感的，不提示；其他情况（暂停、已停表）才提示“已恢复”
  const [banner, setBanner] = useState(restore !== null && restore.phase !== 'running');
  const phase = timer.phase;
  const lastId = useRef<string | null>(restore?.question.id ?? null);
  const lastColors = useRef<PracticeColors | null>(restore?.question.prepared && restore.question.prepared.version !== 1 ? restore.question.prepared.colors : null);
  const [pressing, setPressing] = useState(false);
  const [showDiagram, setShowDiagram] = useState(false);
  const padRef = useRef<HTMLDivElement>(null);
  const heldPointer = useRef<{ id: number; phase: Timer['phase']; pad: HTMLDivElement; armed: boolean } | null>(null);
  const heldSpace = useRef<SpaceHold | null>(null);
  const clearPress = useCallback(() => {
    const held = heldPointer.current;
    heldPointer.current = null;
    heldSpace.current = null;
    setPressing(false);
    if (held?.pad.hasPointerCapture(held.id)) held.pad.releasePointerCapture(held.id);
  }, []);
  // A hold is transient UI state, never part of the persisted timer/session.
  useEffect(() => {
    const detach = watchPressCancellation(window, document, clearPress, () => document.visibilityState === 'hidden');
    return () => {
      detach();
      const held = heldPointer.current;
      heldPointer.current = null;
      heldSpace.current = null;
      if (held?.pad.hasPointerCapture(held.id)) held.pad.releasePointerCapture(held.id);
    };
  }, [clearPress]);
  useEffect(() => {
    // Disarm on phase changes, but retain physical ownership until release so inputs cannot cross-start.
    heldSpace.current = invalidateSpace(heldSpace.current);
    if (heldPointer.current) heldPointer.current.armed = false;
    setPressing(false);
  }, [phase]);
  const endedRef = useRef(false);

  const next = useCallback(() => {
    const c = pickCase(pool, userRef.current, lastId.current);
    if (!c) return;
    lastId.current = c.id;
    setSplitMs(null);
    setReadyQuestion(null);
    setShowDiagram(false);
    setTimer(IDLE);
    if ('formula' in c && c.set !== 'ortega') {
      const scramble = c.set === '4x4' ? fourSetup(c.formula.alg) : puzzleSetup(c.set, c.formula);
      setQuestion({ c, alg: c.formula.alg, scramble });
      return;
    }
    const colors = pickPracticeColors(c, colorPools, lastColors.current);
    lastColors.current = colors;
    if ('collection' in c) {
      setQuestion({ c, alg: c.formula.alg, scramble: '', colors });
    } else if (chain) {
      const second = pickCase(ZB_FINISHES, userRef.current, null)!;
      setQuestion({ c, alg: c.algs[0], scramble: '', colors, secondId: second.id });
    } else if (singleAlg) {
      setQuestion({ c: viewForPrimary(c, singleAlg), alg: singleAlg, scramble: '', colors });
    } else {
      const alg = primaryAlgOf(c, userRef.current);
      const { view, scramble } = practiceViewFor(c, alg);
      setQuestion({ c: view, alg, scramble, colors });
    }
  }, [pool, colorPools, singleAlg, chain]);

  useEffect(() => {
    if (!restore) next();
  }, [next, restore]);

  // 计时用 Date.now()：后台时 rAF 会暂停，所以离开前一律先冻结（见下面的 leave）
  useEffect(() => {
    if (phase !== 'running') return;
    let raf = 0;
    const tick = () => {
      setNow(Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);
  const elapsed = elapsedOf(timer, now);

  // 持久化：状态变化时存一份；切后台、pagehide、卸载时各存一次。
  // 这些时机都只保存当前快照，不改计时状态：计时不会因为离开页面而停。
  // 计时中的 4 秒心跳在 practiceSession 里（模块级），离开练习页之后也继续。
  const live = useRef({ question, timer, count, splitMs });
  live.current = { question, timer, count, splitMs };
  const poolIds = useMemo(() => pool.map((c) => c.id), [pool]);
  const persist = useCallback(
    (t: Timer) => {
      const { question: q, count: n, splitMs: split } = live.current;
      if (endedRef.current || !q) return;
      saveSession({
        poolIds,
        ...(singleAlg ? { singleCase: true } : {}),
        ...(q.secondId ? { chain: { secondId: q.secondId, splitMs: split } } : {}),
        question: { id: q.c.id, alg: q.alg, scramble: q.scramble, ...(q.prepared ? { prepared: q.prepared } : {}) },
        count: n,
        ...t,
        savedAt: Date.now(),
        docId: DOC_ID,
      });
    },
    [poolIds, singleAlg],
  );
  useEffect(() => {
    persist(timer);
  }, [question, timer, count, splitMs, persist]);
  useEffect(() => {
    const leave = () => persist(live.current.timer);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') leave();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', leave);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', leave);
      // 卸载（点“查看详情”、切 tab、系统返回）也存一次当前快照
      if (!endedRef.current) persist(live.current.timer);
    };
  }, [persist]);

  // 屏幕常亮：只在正在计时且页面可见时申请；暂停、停止、隐藏、退出都释放。不支持就静默降级
  const wakeLock = useRef<ScreenWakeLock | null>(null);
  if (!wakeLock.current) wakeLock.current = createWakeLock();
  useEffect(() => {
    const lock = wakeLock.current!;
    const sync = () => {
      if (phase === 'running' && document.visibilityState === 'visible') void lock.acquire();
      else void lock.release();
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      document.removeEventListener('visibilitychange', sync);
      void lock.release();
    };
  }, [phase]);

  /** 结束或放弃：清掉保存的会话，之后不再保存 */
  const finish = () => {
    endedRef.current = true;
    clearSession();
    onExit();
  };

  const retryQuestion = () => {
    setSplitMs(null);
    setBanner(false);
    setShowDiagram(false);
    setTimer(IDLE);
    padRef.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  };

  const advance = useCallback(() => {
    if (!question) return;
    const t = Date.now();
    setBanner(false);
    setShowDiagram(false);
    if (timer.phase === 'ready') {
      setNow(t);
      setTimer(startTimer(timer, t));
    } else if (timer.phase === 'paused') {
      setNow(t);
      setTimer(resumeTimer(timer, t));
    } else if (timer.phase === 'running') {
      if (question.secondId && splitMs === null) {
        setSplitMs(Math.round(elapsedOf(timer, t)));
        return;
      }
      const done = stopTimer(timer, t);
      const total = Math.round(done.elapsedMs);
      setTimer(done);
      if (question.secondId && splitMs !== null) addSplitTimes(question.c.id, splitMs, question.secondId, Math.max(0, total - splitMs));
      else addTime(question.c.id, total);
      setCount((n) => n + 1);
    } else {
      next();
    }
  }, [timer, question, splitMs, next]);

  useEffect(() => {
    const isSpace = (e: KeyboardEvent) => e.code === 'Space' || e.key === ' ';
    const context = (e: KeyboardEvent) => ({
      phase,
      blocked: !!(e.target as Element | null)?.closest?.('a,button,.practice-recognition'),
      pointerHeld: heldPointer.current !== null,
      enabled: question !== null && document.visibilityState === 'visible',
      repeat: e.repeat,
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isSpace(e)) return;
      const result = spaceDown(heldSpace.current, context(e));
      if (!result.handled) return;
      e.preventDefault();
      heldSpace.current = result.hold;
      setPressing(!!result.hold?.armed);
      if (result.advance) advance();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (!isSpace(e) || !heldSpace.current) return;
      const result = spaceUp(heldSpace.current, context(e));
      heldSpace.current = result.hold;
      setPressing(false);
      if (result.handled) e.preventDefault();
      if (result.advance) advance();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [advance, phase, question]);

  if (!question) return (
    <div className="practice practice-session">
      <div className="practice-bar"><button type="button" className="back" onClick={finish} aria-label="‹ 结束"><AppIcon name="chevron-left" size={15} />结束</button></div>
      <div className="session-loading">
        {!preparationError && <span className="spinner" aria-hidden="true" />}
        <p role={preparationError ? 'alert' : 'status'}>{preparationError ? '准备失败：' + preparationError : '正在准备训练打乱…'}</p>
        {preparationError && <button className="btn" onClick={() => setAttempt((n) => n + 1)}>重试</button>}
      </div>
    </div>
  );
  const { c, alg, scramble, prepared } = question;
  const colors = prepared && prepared.version !== 1 ? prepared.colors : question.colors;
  const palette = colors ? paletteFor(colors) : undefined;
  const bottom = prepared?.version === 1 ? prepared.bottom : colors ? colorBottom(colors) : question.bottom ?? prefs.bottomColor;
  const four = c.set === '4x4';
  const collection = 'collection' in c;
  const classic = !('formula' in c);
  const set = classic ? getSet(c.set)! : { name: four ? '四阶降阶法' : c.collection.name, view: 'iso' as const };
  const second = question.secondId ? getCase(question.secondId) : undefined;
  const secondStage = !!second && splitMs !== null && phase !== 'done';
  const conceal = (prefs.selfRecognition || !!second) && phase !== 'done';
  function setupInstructions() {
    if (prepared) return conceal ? practiceInstructions(prepared, true) : practiceInstructions(prepared);
    if (four) return '从已还原的四阶开始，黄顶绿前，按上面的转法摆出情形。';
    if (!collection) return setupText(bottom);
    if (c.set === 'clock') return '双面归十二点，正面朝自己，从左到右做打乱。' +
      (conceal && !showDiagram ? '做完后选择销位开始。' : '做完后按图设置正面的四个销。');
    if (c.set === 'square1') return '从方形还原态开始。括号内依次转上、下层，斜线表示切半圈。';
    if (c.set === '5x5x5' || c.set === '6x6x6' || c.set === '7x7x7' || c.set === 'skewb') {
      return '从还原态开始，黄顶绿前，从左到右做打乱。';
    }
    return '从已还原的' + c.collection.name + '开始，按公式演示的持法从左到右做打乱。';
  }
  const fullEolr = c.set === 'eolr' && c.continuationAlg && singleAlg === `${getCase(c.id)!.algs[0]} ${c.continuationAlg}`;
  const stats = timeStats(c.id, user);
  const hint =
    phase === 'ready'
      ? '按住后松手或按空格开始'
      : phase === 'running'
        ? second && splitMs === null ? '完成 ZBLS 后，点屏幕或按空格记分段' : '点屏幕或按空格停止'
        : phase === 'paused'
          ? '已暂停，松手或按空格继续'
          : '松手或按空格下一题';
  const padHint = pressing ? (phase === 'done' ? '松开下一题' : '松开开始') : hint;

  return (
    <div className="practice practice-session" data-phase={phase} data-size={sizeOfSet(c.set)} data-collection={collection || undefined}>
      <div className="practice-bar">
        <button type="button" className="back" onClick={finish} aria-label="‹ 结束">
          <AppIcon name="chevron-left" size={15} />结束
        </button>
        <span className="muted small">{second ? `ZB 连练 · ${secondStage ? '顶层' : 'ZBLS'}` : SIZE_NAME[sizeOfSet(c.set)]} · 本次 {count} 题</span>
      </div>
      {banner && (
        <div className="practice-bar session-restored" role="status">
          <span className="muted small">已恢复上次练习</span>
          <button className="link-btn danger" onClick={finish}>
            放弃
          </button>
        </div>
      )}
      <div
        className="practice-pad"
        ref={padRef}
        role="button"
        tabIndex={0}
        aria-label={padHint}
        data-pressing={pressing}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary || heldPointer.current || heldSpace.current) return;
          if ((e.target as Element).closest('a,button,.practice-recognition')) return;
          heldPointer.current = { id: e.pointerId, phase, pad: e.currentTarget, armed: phase !== 'running' };
          e.currentTarget.setPointerCapture(e.pointerId);
          if (phase === 'running') {
            // Keep ownership, without arming: this stop's pointerup must do nothing.
            advance();
            return;
          }
          setPressing(true);
        }}
        onPointerUp={(e) => {
          const held = heldPointer.current;
          if (!held || held.id !== e.pointerId) return;
          clearPress();
          if (held.armed && e.button === 0 && e.isPrimary && phase === held.phase && document.visibilityState === 'visible') advance();
        }}
        onPointerCancel={(e) => {
          if (heldPointer.current?.id === e.pointerId) clearPress();
        }}
        onLostPointerCapture={(e) => {
          if (heldPointer.current?.id === e.pointerId) clearPress();
        }}
        onKeyDown={(e) => {
          // 空格由全局监听处理，这里只处理回车；按住不放不连续触发
          if (e.key === 'Enter' && !e.repeat && e.target === e.currentTarget && !heldPointer.current && !heldSpace.current) advance();
        }}
      >
        {conceal && <button className="chip session-diagram-toggle" type="button" aria-expanded={showDiagram}
          onClick={() => setShowDiagram(!showDiagram)}>{showDiagram ? '收起图解' : '核对图解'}</button>}
        {(!conceal || showDiagram) && <div className="practice-case motion-reveal">
          {collection ? <PuzzleCaseDiagram puzzle={c.collection} formula={c.formula} palette={palette} label={conceal ? '本题起手图解' : undefined} /> :
            four ? <FourThumbnail formula={c.formula} /> : secondStage && second
            ? <CaseDiagram c={second} view="top" palette={palette} />
            : <PracticeQuestionDiagram c={c} set={set} bottom={bottom} prepared={prepared} phase={phase} palette={palette} />}
          {!conceal && <div className="session-case-name">
            <strong>{phase === 'ready' ? set.name : c.name}</strong>{' '}
            <span className="muted small">{phase !== 'ready' && set.name + ' '}· {c.group}{c.set === 'eolr' && <> · {fullEolr ? '接续 4b · LR 与顶角归位' : c.targetTier === 'tier1' ? '化归中间态' : c.targetTier === 'tier2' ? '底层双槽' : 'LR 与顶角归位'}</>}</span>
          </div>}
        </div>}
        {!secondStage && <div className="practice-scramble">
          {classic && !prepared && <span className="muted small">旧版会话：原底色未知，以下是旧版参考说明与图解；保留原题及计时，新题使用求解器。</span>}
          <span className="session-field-label">摆出情形（setup）</span>
          {scramble ? <AlgText text={scramble} puzzleNotation={collection} /> : <code className="alg">{scramble || '（已还原）'}</code>}
          <span className="muted small">{setupInstructions()}</span>
          {classic && !conceal && !is2x2Set(c.set) && <details className="practice-recognition session-source">
            <summary>打乱来源</summary>
            <p className="muted small">{prepared ? '训练打乱由目标状态求解生成；图解显示本题实际终态，不是 WCA 随机打乱。' : '定点练习的 setup 是这条公式的逆，用来精确摆出情形；WCA 4b3 的随机打乱用于比赛，不能瞄准某个情形。'}</p>
          </details>}
        </div>}
        {second && phase === 'ready' && <details className="practice-recognition chain-reference">
          <summary>核对首段转法</summary>
          <p>按这条 ZBLS 做完最后一槽，直接接着解顶层。</p><code className="alg">{alg}</code>
        </details>}
        {secondStage && <p className="split-mark">首段 {formatTime(splitMs!)} 秒 · 继续解顶层</p>}
        <div className="session-clock">
          <span className="session-clock-state"><AppIcon name="timer" size={15} />
            {phase === 'done' ? '本题用时' : phase === 'running' ? '计时中' : phase === 'paused' ? '已暂停' : '准备计时'}
          </span>
          <div className="practice-time" aria-live="off">{formatTime(elapsed)}</div>
          <p className="muted practice-hint">{padHint}</p>
        </div>
        {phase === 'done' && (
          <div className="practice-result">
            <p>
              <span className="muted small">{second ? c.name : '公式'}</span>
              <AlgText text={alg} puzzleNotation={collection} />
            </p>
            {second && splitMs !== null && <div className="chain-result">
              <p><span className="muted small">{second.name}</span><AlgText text={second.algs[0]} /></p>
              <p>首段 {formatTime(splitMs)} 秒 · 顶层 {formatTime(Math.max(0, timer.elapsedMs - splitMs))} 秒 · 总用时 {formatTime(timer.elapsedMs)} 秒</p>
              <Link className="link-btn" to={casePath(second)} state={{ fromPracticeResult: true }}>查看顶层公式</Link>
            </div>}
            {stats && !second && (
              <p className="muted small">
                最近 {stats.count} 次：平均 {formatTime(stats.avg)} 秒 · 最快 {formatTime(stats.best)} 秒
              </p>
            )}
            {classic && prepared?.version === 3 && palette && (
              <details className="practice-recognition">
                <summary>识别提示</summary>
                <Recognition2 c={c} palette={palette} showHeading={false} />
              </details>
            )}
            {classic && prefs.selfRecognition && !is2x2Set(c.set) &&
              <PracticeRecognition c={c} palette={palette ?? bottomPalette(bottom)} />}
            <div className="practice-result-actions">
              <button type="button" className="link-btn" onClick={retryQuestion}><AppIcon name="undo" size={15} />再练这题</button>
              <Link className="link-btn" to={casePath(c)} state={{ fromPracticeResult: true }}>
                查看详情<AppIcon name="chevron-right" size={14} />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
