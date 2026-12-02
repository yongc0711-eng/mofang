import { useId, useMemo, useState } from 'react';
import { AppIcon } from './AppIcon';
import type { PracticeList } from '../types';
import type { PracticeCase, PracticeSize } from '../lib/practiceCatalog';
import { matches, squash } from '../lib/search';
import { removePracticeList, savePracticeList, useUserData } from '../store/userStore';
import './practiceLists.css';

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
  const editorId = useId();
  const results = useMemo(() => {
    const q = query.trim();
    if (!q) return candidates;
    return candidates.filter(c => {
      if (!('formula' in c)) return matches(c, q, user);
      const aliases = 'collection' in c ? c.collection.aliases : c.formula.aliases;
      return [c.name, c.id, c.group, aliases].join(' ').toLowerCase().includes(q.toLowerCase()) ||
        squash(c.formula.alg).includes(squash(q));
    });
  }, [query, candidates, user]);
  const resetEditor = () => { setEditId(undefined); setName(''); setQuery(''); setLimit(PAGE); };
  const toggleLabel = open ? '收起列表' : '选择情形';
  return <div className="practice-list-tools">
    <button type="button" className="practice-list-toggle" aria-expanded={open} aria-controls={editorId}
      aria-label={toggleLabel} aria-describedby={`${editorId}-summary`} onClick={onToggle}>
      <AppIcon name="library" size={18} />
      <strong>{toggleLabel}</strong>
      <small id={`${editorId}-summary`}>{picked.length ? `仅练已选 ${picked.length} 个` : '按范围出题'}</small>
      <AppIcon name="chevron-down" size={15} className="practice-list-chevron" />
    </button>
    <div id={editorId} className={open ? 'list-editor motion-reveal' : undefined} hidden={!open}>
      {open && <>
        <input type="search" className="search-input" aria-label="搜索练习情形" placeholder="搜名称、编号或公式片段" value={query}
          onChange={e => { setQuery(e.target.value); setLimit(PAGE); }} />
        {results.length > 0 && <div key={query} className="practice-list-scroll">
          <div className="practice-list-options" role="group" aria-label="选择情形">
            {results.slice(0, limit).map(c => {
              const selected = picked.includes(c.id);
              return <button key={c.id} type="button" className="practice-list-choice"
                aria-pressed={selected} onClick={() => onPick(c.id)}>
                {c.name}
                <span className="practice-list-check" aria-hidden="true">{selected && <AppIcon name="check" size={11} />}</span>
              </button>;
            })}
          </div>
          {results.length > limit && <button type="button" className="link-btn practice-list-more"
            onClick={() => setLimit(limit + PAGE)}>显示更多（还有 {results.length - limit} 个）</button>}
        </div>}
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
          {picked.length > 0 && <button type="button" className="link-btn" onClick={onClear}>清空选择</button>}
        </form>}
      </>}
    </div>
    {lists.length > 0 && <section className="saved-lists" aria-label="我的练习单">
      <h2>我的练习单</h2>
      {lists.map(list => <div key={list.id} className="saved-list">
        <button type="button" className="list-launch" aria-label={`练习 ${list.name}`} onClick={() => onLoad(list, true)}>
          <strong>{list.name}</strong><small>{list.caseIds.length} 个情形 · 开练 <AppIcon name="chevron-right" size={12} /></small>
        </button>
        <button type="button" className="link-btn" aria-label={`编辑 ${list.name}`} onClick={() => {
          onLoad(list, false); setName(list.name); setEditId(list.id); setQuery(''); setLimit(PAGE); setMessage('');
        }}>编辑</button>
        {open && editId === list.id && <button type="button" className="link-btn danger" onClick={() => {
          removePracticeList(list.id); resetEditor(); setMessage(`已删除「${list.name}」`);
        }}>删除</button>}
      </div>)}
    </section>}
    {message && <p role="status" className="muted small practice-list-message">{message}</p>}
  </div>;
}
