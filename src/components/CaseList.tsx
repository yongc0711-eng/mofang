import type { Ref } from 'react';
import { useUiValue } from '../lib/uiState';
import type { AlgCase } from '../types';
import { CaseCard } from './CaseCard';

// 两组常规 ZBLL 形状；小公式集仍一次显示完整列表。
const BATCH = 144;

export function CaseList({ cases, memoryKey, filterKey, ref }: {
  cases: AlgCase[]; memoryKey: string; filterKey: string; ref?: Ref<HTMLDivElement>;
}) {
  const [saved, save] = useUiValue(memoryKey, { filterKey, limit: BATCH });
  const limit = saved.filterKey === filterKey ? saved.limit : BATCH;
  const next = Math.min(BATCH, cases.length - limit);
  return (
    <div ref={ref} className="case-grid">
      {cases.slice(0, limit).map(c => <CaseCard key={c.id} c={c} />)}
      {next > 0 && <button className="chip case-load-more" type="button"
        onClick={() => save({ filterKey, limit: limit + next })}>显示更多（{next} 个情形）</button>}
    </div>
  );
}
