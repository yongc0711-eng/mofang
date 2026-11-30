import { SANDBOX_PALETTE } from '../lib/colorScheme';
import { useEffect, useRef, useState } from 'react';
import { Sandbox, MAIN_KEYS, MORE_KEYS, TWO_KEYS, type Suffix } from '../lib/cubeSandbox';
import { easeMove } from '../lib/timeline';
import { movesToString } from '../lib/alg';
import { useDevicePrefs } from '../store/devicePrefs';
import type { CubeScene } from './CubeScene';

const keyLabels = {
  R: '右面', U: '顶面', F: '前面', L: '左面', D: '底面', B: '后面',
  x: '绕 X 轴', y: '绕 Y 轴', z: '绕 Z 轴',
  r: '右两层', l: '左两层', u: '上两层', d: '下两层', f: '前两层', b: '后两层',
  M: '左右中层', E: '上下中层', S: '前后中层',
} satisfies Record<(typeof MAIN_KEYS | typeof MORE_KEYS)[number], string>;

export function CubeSandbox({ size = 3 }: { size?: 2 | 3 }) {
  return <SandboxBody key={size} size={size} />;
}

/** A size change remounts the model and scene together, cancelling old async work. */
function SandboxBody({ size }: { size: 2 | 3 }) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<CubeScene | null>(null);
  const model = useRef(new Sandbox(size));
  const raf = useRef(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [, refresh] = useState(0);
  const [more, setMore] = useState(false);
  const prefs = useDevicePrefs();
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const draw = () => {
    const f = model.current.tick(0);
    scene.current?.render(f.state, f.move, easeMove(f.fraction));
  };
  useEffect(() => {
    let disposed = false;
    let created: CubeScene | null = null;
    import('./CubeScene').then(({ CubeScene }) => {
      if (disposed || !host.current) return;
      created = new CubeScene(host.current, prefsRef.current.finish, size, size === 2 ? 1.15 : 1);
      created.setPalette(SANDBOX_PALETTE);
      scene.current = created; setReady(true); draw();
    }).catch(() => { if (!disposed) setError(true); });
    return () => { disposed = true; cancelAnimationFrame(raf.current); created?.dispose(); scene.current = null; };
  }, []);
  useEffect(() => { scene.current?.setFinish(prefs.finish); }, [prefs.finish]);
  const run = () => {
    refresh(n => n + 1);
    if (raf.current) return;
    let last = performance.now();
    const tick = (now: number) => {
      const f = model.current.tick(Math.min(now - last, 100)); last = now;
      scene.current?.render(f.state, f.move, easeMove(f.fraction));
      refresh(n => n + 1);
      raf.current = model.current.pending ? requestAnimationFrame(tick) : 0;
    };
    raf.current = requestAnimationFrame(tick);
  };
  const m = model.current;
  return <div className="sandbox-layout" data-size={size}>
    <div className="sandbox-view">
      <div className="sandbox-stage" ref={host} role="img" aria-label="可拖动的试转魔方" />
      {ready && <div className="sandbox-history">
        <span>已转 {m.history.length} 步</span>
        {m.history.length > 0 && <code aria-label="最近转动">{movesToString(m.history.slice(-4))}</code>}
      </div>}
      {!ready && <p className="sandbox-loading" role="status">{error ? '3D 加载失败，请重新打开页面' : '正在加载魔方…'}</p>}
      <p className="sandbox-gesture">拖动魔方换视角，双击回正</p>
    </div>
    <div className="sandbox-controls">
      <div className="sandbox-toolbar">
        <div className="sandbox-modifier">
          <span className="sandbox-control-label" aria-hidden="true">后缀</span>
          <div className="sandbox-suffix" role="group" aria-label="转动后缀">
            {(['', "'", '2'] as Suffix[]).map(s => <button type="button" className="btn" key={s} aria-label={s ? `后缀 ${s}` : '无后缀'} aria-pressed={m.suffix === s} onClick={() => { m.suffix = s; refresh(n => n + 1); }}>{s || '无'}</button>)}
          </div>
        </div>
        {size === 3 && <button type="button" className="btn sandbox-more" aria-label="切换更多转法" aria-pressed={more} onClick={() => setMore(!more)}>{more ? '基础转法' : '更多转法'}<svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><path d="m6 4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg></button>}
      </div>
      <div className="sandbox-keys">
        {(size === 2 ? TWO_KEYS : more ? MORE_KEYS : MAIN_KEYS).map(key => (
          <button type="button" className="btn" key={key} aria-label={`转动 ${key}`} aria-description={keyLabels[key]}
            disabled={!ready || m.pending >= 16} onClick={() => { if (m.press(key)) run(); }}>
            <b>{key}</b><small>{keyLabels[key]}</small>
          </button>
        ))}
      </div>
      <div className="sandbox-footer">
        <div className="sandbox-actions">
          <button type="button" className="btn" aria-label="撤销最后一转" disabled={!ready || !m.canUndo} onClick={() => { if (m.undo()) run(); }}>撤销</button>
          <button type="button" className="btn" aria-label="复原魔方" onClick={() => { cancelAnimationFrame(raf.current); raf.current = 0; m.reset(); draw(); refresh(n => n + 1); }}>复原</button>
        </div>
        <p className="sandbox-queue muted small" aria-live="polite">待转 {m.pending} / 16</p>
      </div>
    </div>
  </div>;
}
