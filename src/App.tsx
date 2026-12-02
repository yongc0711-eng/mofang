import { type ReactNode, ViewTransition, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { HashRouter, Navigate, NavLink, Route, Routes, useLocation, useNavigate, useNavigationType, useSearchParams } from 'react-router-dom';
import { formulaTabTarget, isFormulaPath, shouldPopToFormula, tabLinkState } from './lib/nav';
import { useScrollRestoration } from './lib/scrollRestoration';
import { shouldShowUpdateNotice } from './lib/updateNotice';
import { getUi, setUi } from './lib/uiState';
import { forceReload, RELOAD_WARNING_MESSAGE, versionChecker, watchVersionChecks } from './lib/version';
import { CasePage } from './pages/CasePage';
import { HomePage } from './pages/HomePage';
import { FourByFourPage } from './pages/FourByFourPage';
import { MePage } from './pages/MePage';
import { MyCasesPage } from './pages/MyCasesPage';
import { MY_CASE_FILTERS } from './lib/myCaseFilters';
import { PracticePage } from './pages/PracticePage';
import { PlayPage } from './pages/PlayPage';
import { PuzzlePage } from './pages/PuzzlePage';
import { PUZZLES } from './data/puzzleCatalog';
import { SetPage } from './pages/SetPage';

const icon = (path: ReactNode) => (
  <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
    {path}
  </svg>
);

const ICONS = {
  formulas: icon(
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </>,
  ),
  search: icon(
    <>
      <path d="m12 2.5 8.2 4.7v9.6L12 21.5l-8.2-4.7V7.2Z" />
      <path d="m4 7.5 8 4.6 8-4.6M12 12v9" />
    </>,
  ),
  practice: icon(
    <>
      <circle cx="12" cy="13.5" r="7" />
      <path d="M12 9.5v4l2.5 1.5M9.5 3h5" />
    </>,
  ),
  me: icon(
    <>
      <circle cx="12" cy="8.5" r="4" />
      <path d="M4.5 20c1-4 4-6 7.5-6s6.500 2 7.500 6" />
    </>,
  ),
};

const NAV = [
  { to: '/search', label: '试转', icon: ICONS.search },
  { to: '/practice', label: '练习', icon: ICONS.practice },
  { to: '/me', label: '我的', icon: ICONS.me },
];

function Nav() {
  const location = useLocation();
  const { pathname } = location;
  const navigate = useNavigate();
  // 公式组和详情页都属于“公式”这个 tab
  const inFormulas = isFormulaPath(pathname);
  // 返回栈（T53）：详情和三个 tab 页是“临时落脚点”，从它们出去用 replace，不留在历史里；
  // 首页/组页出去用 push，保留，这样系统返回能回到首页/组页
  const inCase = pathname.startsWith('/case/');
  const inTab = pathname === '/search' || pathname === '/practice' || pathname === '/me';
  // 离开公式区前记住具体页面：组页没选公式时也要回到组页，而不是旧详情页
  useEffect(() => {
    if (isFormulaPath(pathname)) setUi('lastFormulaPath', pathname);
  }, [pathname]);
  // 其他 tab 点“公式”回到上次停留的公式页（只存在内存里，刷新后回首页）
  const formulaTo = formulaTabTarget(
    pathname,
    getUi<string | null>('lastFormulaPath', null),
    getUi<string | null>('lastCaseId', null),
  );
  // 去搜索/练习/我的的链接带上“从哪个公式页出来的”（T55）
  const tabState = tabLinkState(pathname, location.state);
  // 在别的 tab 点“公式”：这条历史就是从要回的公式页 push 出来的，直接后退一步，
  // 用 replace 会在历史里留下重复的一条，要按两次返回才能离开
  const onFormulaClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (shouldPopToFormula(pathname, location.state, getUi<string | null>('lastFormulaPath', null))) {
      event.preventDefault();
      navigate(-1);
    }
  };
  // 其他路径都会显示首页，所以找不到时滑块停在“公式”
  const active = Math.max(0, NAV.findIndex((n) => pathname.startsWith(n.to)) + 1);
  return (
    <nav className="nav" aria-label="主导航">
      <span className="nav-brand">{ICONS.search}魔方公式</span>
      <span className="nav-thumb" aria-hidden="true" style={{ transform: `translateX(${active * 100}%)` }} />
      <NavLink to={formulaTo} replace={!inFormulas || formulaTo === pathname} className={`nav-item ${inFormulas ? 'active' : ''}`} onClick={onFormulaClick}>
        {ICONS.formulas}
        <span>公式</span>
      </NavLink>
      {NAV.map((n) => (
        <NavLink key={n.to} to={n.to} replace={inCase || inTab} className="nav-item" state={tabState}>
          {n.icon}
          <span>{n.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

/** 全局滚动恢复（T53）：返回/切 tab 恢复位置，新打开页面回顶部 */
function ScrollRestoration() {
  useScrollRestoration();
  return null;
}

const motionPreference = () => window.matchMedia('(prefers-reduced-motion: reduce)');
function subscribeMotion(notify: () => void) {
  const media = motionPreference();
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
}
function PlayRoute() {
  const [params, setParams] = useSearchParams();
  const selected = PUZZLES.find(item => item.id === params.get('puzzle'));
  return <PlayPage puzzle={selected?.id} startFormula={selected?.formulas.find(item => item.id === params.get('case'))} initialSize={params.get('size') === '2' ? 2 : 3}
    onPuzzleChange={id => setParams(id ? { puzzle: id } : {}, { replace: true })} />;
}

function AnimatedRoutes() {
  const { pathname, key } = useLocation();
  const navigation = useNavigationType();
  const previous = useRef(pathname);
  const route = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // 浏览器的历史导航可以同步提交，直接在新页播放返回动效。
    const returning = previous.current !== pathname && navigation === 'POP';
    previous.current = pathname;
    const node = route.current;
    if (!node || !returning || motionPreference().matches) return;
    node.setAttribute('data-return', '');
    const clear = (event: AnimationEvent) => {
      if (event.target === node && event.animationName === 'route-in') node.removeAttribute('data-return');
    };
    node.addEventListener('animationend', clear);
    node.addEventListener('animationcancel', clear);
    return () => {
      node.removeAttribute('data-return');
      node.removeEventListener('animationend', clear);
      node.removeEventListener('animationcancel', clear);
    };
  }, [pathname, navigation]);
  return (
    <ViewTransition key={pathname} name="page-content" default="none" share="page-swap">
      <div ref={route} className="route" data-navigation={navigation}
        data-fallback={typeof document !== 'undefined' && !document.startViewTransition || undefined}>
        <Routes>
          <Route path="/" element={<HomePage key={key} />} />
          <Route path="/set/oll/lookup" element={<Navigate to="/set/oll" replace />} />
          <Route path="/set/:setId" element={<SetPage />} />
          <Route path="/set/4x4/:formulaId?" element={<FourByFourPage />} />
          <Route path="/set/puzzle/:puzzleId/:formulaId?" element={<PuzzlePage />} />
          <Route path="/case/:caseId" element={<CasePage />} />
          <Route path="/search" element={<PlayRoute />} />
          <Route path="/practice" element={<PracticePage />} />
          <Route path="/me" element={<MePage />} />
          {MY_CASE_FILTERS.map(list => <Route key={list.path} path={`/me/${list.path}`} element={<MyCasesPage list={list} />} />)}
          <Route path="*" element={<HomePage />} />
        </Routes>
      </div>
    </ViewTransition>
  );
}

/** In normal document flow: never overlays the pad, formula keyboard or player controls. */
function UpdateNotice() {
  const { pathname } = useLocation();
  const remote = useSyncExternalStore(versionChecker.subscribe, versionChecker.getAvailable, () => null);
  const [reloading, setReloading] = useState(false);
  const [error, setError] = useState('');
  // 版本检查全局运行，和当前在哪个页面无关；hooks 都在条件返回之前
  useEffect(() => watchVersionChecks(window, document), []);
  // 详情页和练习页不显示（会改变它们的首屏预算），离开后再显示
  if (!remote || !shouldShowUpdateNotice(pathname)) return null;
  return (
    <section className="update-notice" role="status" aria-live="polite">
      <button className="link-btn" disabled={reloading} onClick={() => {
        setReloading(true);
        setError('');
        void forceReload().then((result) => {
          if (!result.cleaned) setError(RELOAD_WARNING_MESSAGE);
        }).catch(() => {
          setReloading(false);
          setError('未能重新加载，请关闭后用系统浏览器重新打开。');
        });
      }}>{reloading ? '正在刷新…' : '有新版本，点此刷新'}</button>
      <span className="small muted">请在完成当前操作后刷新。</span>
      {error && <p className="small" role="alert">{error}</p>}
    </section>
  );
}

export function App() {
  const reduceMotion = useSyncExternalStore(subscribeMotion, () => motionPreference().matches, () => true);
  return (
    <HashRouter useTransitions={!reduceMotion}>
      <Nav />
      <ScrollRestoration />
      <main>
        <UpdateNotice />
        <AnimatedRoutes />
      </main>
    </HashRouter>
  );
}
