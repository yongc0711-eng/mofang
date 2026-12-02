import { useMemo, useState } from 'react';
import { AppIcon } from './AppIcon';
import type { PracticeList } from '../types';
import type { PracticeCase, PracticeSize } from '../lib/practiceCatalog';
import { matches, squash } from '../lib/search';
import { removePracticeList, savePracticeList, useUserData } from '../store/userStore';

const PAGE = 72;

export function PracticeLists({ size, candidates, picked, open, onToggle, onPick, onClear, onLoad }: {
  size: PracticeSize; candidates: PracticeCase[]; picked: string[]; open: boolean;
  onToggle: () => void; onPick: (id: string) => void; onClear: () => void;
  onLoad: (list: PracticeList, start: boolean) => void;
}) {
  const user = useUserData();
  const lists = user.practiceLists?.filter(list => list.size === size) ?? [];
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [name, setName] = useState('');
  const [editId, setEditId] = useState<string>();
  const [message, setMessage] = useState('');
  const results = useMemo(() => {
    const q = query.trim();
    if (!q) return candidates;
    return candidates.filter(c => c.set === '4x4'
      ? [c.name, c.id, c.group, c.formula.aliases].join(' ').toLowerCase().includes(q.toLowerCase()) || squash(c.formula.alg).includes(squash(q))
      : matches(c, q, user));
  }, [query, candidates, user]);
  const resetEditor = () => { setEditId(undefined); setName(''); setQuery(''); setLimit(PAGE); };
  return <>
    <h2>只练选中的情形 {picked.length > 0 && <span className="muted small">已选 {picked.length}，会忽略上面的筛选</span>}</h2>
    <div className="button-row">
      <button className="btn" aria-expanded={open} onClick={onToggle}>{open ? '收起列表' : '选择情形'}</button>
      {picked.length > 0 && <button className="link-btn" onClick={onClear}>清空选择</button>}
    </div>
    {open && <div className="list-editor motion-reveal">
      <input type="search" className="search-input" aria-label="搜索练习情形" placeholder="搜名称、编号或公式片段" value={query}
        onChange={e => { setQuery(e.target.value); setLimit(PAGE); }} />
      <div className="chips wrap" role="group" aria-label="选择情形">
        {results.slice(0, limit).map(c => <button key={c.id} type="button" className={`chip ${picked.includes(c.id) ? 'chip-on' : ''}`}
          aria-pressed={picked.includes(c.id)} onClick={() => onPick(c.id)}>{c.name}</button>)}
      </div>
      {results.length > limit && <button className="link-btn" onClick={() => setLimit(limit + PAGE)}>显示更多（还有 {results.length - limit} 个）</button>}
      {!results.length && <p className="muted">没有匹配的情形</p>}
      {(picked.length > 0 || editId) && <form className="list-name" onSubmit={e => {
        e.preventDefault();
        try {
          const saved = savePracticeList(size, name, picked, editId);
          resetEditor(); setMessage(`已保存「${saved.name}」`);
        } catch (error) { setMessage((error as Error).message); }
      }}>
        <input aria-label="练习单名称" placeholder="练习单名称" value={name} maxLength={80} onChange={e => setName(e.target.value)} />
        <button className="btn" disabled={!name.trim() || !picked.length}>{editId ? '保存修改' : '保存练习单'}</button>
        {editId && <button type="button" className="link-btn" onClick={resetEditor}>取消编辑</button>}
      </form>}
    </div>}
    {lists.length > 0 && <section className="saved-lists" aria-label="我的练习单">
      <h2>我的练习单</h2>
      {lists.map(list => <div key={list.id} className="saved-list">
        <button type="button" className="list-launch" aria-label={`练习 ${list.name}`} onClick={() => onLoad(list, true)}>
          <strong>{list.name}</strong><small>{list.caseIds.length} 个情形 · 开练 <AppIcon name="chevron-right" size={12} /></small>
        </button>
        <button type="button" className="link-btn" aria-label={`编辑 ${list.name}`} onClick={() => {
          onLoad(list, false); setName(list.name); setEditId(list.id); setQuery(''); setLimit(PAGE); setMessage('');
        }}>编辑</button>
        {editId === list.id && <button type="button" className="link-btn danger" onClick={() => {
          removePracticeList(list.id); resetEditor(); setMessage(`已删除「${list.name}」`);
        }}>删除</button>}
      </div>)}
    </section>}
    {message && <p role="status" className="muted small">{message}</p>}
  </>;
}
