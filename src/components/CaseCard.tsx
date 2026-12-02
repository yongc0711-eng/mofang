import { browsePalette } from '../lib/colorScheme';
import { AppIcon } from './AppIcon';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getSet } from '../data';
import { viewCaseFor } from '../lib/cases';
import { diagramColors2, is2x2Set, viewCaseFor2 } from '../lib/cases2';
import { scrambleFor } from '../lib/practice';
import { useDevicePrefs } from '../store/devicePrefs';
import { primaryAlgOf, STATUS_LABEL, statusOf, useUserData } from '../store/userStore';
import { type AlgCase } from '../types';
import { AlgText } from './AlgText';
import { displayAlg } from '../lib/algDisplay';
import { CaseDiagram } from './CaseDiagram';
import { CaseDiagram2 } from './CaseDiagram2';

/**
 * 外面的图解（卡片、首页封面、练习页）按主公式的起手画，和详情页一致（T33）。
 * 没设主公式或主公式就是 algs[0] 时原样返回 c，不解析。
 */
export function viewForPrimary(c: AlgCase, alg: string): AlgCase {
  if (alg === c.algs[0]) return c;
  return is2x2Set(c.set) ? viewCaseFor2(c, alg) : viewCaseFor(c, alg);
}

/**
 * 练习题的图解和 setup 必须用同一个 view。主公式前面的 U 如果夹在整体转体前面（如 PLL Aa 的 "U x ..."），
 * scrambleFor 会因为“中间含整体转体”抛错，这时整题回退到 c（图解和 setup 都按 algs[0]），不能让练习页崩。
 */
export function practiceViewFor(c: AlgCase, alg: string, rand?: () => number): { view: AlgCase; scramble: string } {
  const view = viewForPrimary(c, alg);
  try {
    return { view, scramble: scrambleFor(view, rand) };
  } catch {
    return { view: c, scramble: scrambleFor(c, rand) };
  }
}

export function CaseCard({ c }: { c: AlgCase }) {
  const user = useUserData();
  const prefs = useDevicePrefs();
  const palette = useMemo(() => browsePalette(c, prefs), [c, prefs]);
  const set = getSet(c.set)!;
  const primary = primaryAlgOf(c, user);
  const view = useMemo(() => viewForPrimary(c, primary), [c, primary]);
  const status = statusOf(c, user);
  const favorite = user.cases[c.id]?.favorite;
  return (
    <Link to={`/case/${c.id}`} className={`case-card${c.isBadCase ? ' case-card-bad' : ''}`}>
      {set.view === 'top2' || set.view === 'both2'
        ? <CaseDiagram2 colors={diagramColors2(view, palette)} view={set.view} />
        : <CaseDiagram c={view} view={set.view} palette={palette} />}
      <div className="case-card-body">
        <div className="case-card-title">
          <span className="case-name">{c.name}</span>
          {c.isBadCase && <span className="tag">BAD CASE</span>}
          {favorite && <span className="fav-mark" aria-label="已收藏"><AppIcon name="bookmark" size={14} /></span>}
          {status !== 'none' && <span className={`case-state case-state-${status}`}>{STATUS_LABEL[status]}</span>}
        </div>
        <AlgText text={displayAlg(c.id, primary)} className="alg alg-small" />
      </div>
      <AppIcon name="chevron-right" size={16} className="case-card-arrow" />
    </Link>
  );
}
