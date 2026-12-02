import { AppIcon } from '../components/AppIcon';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ALL_PRACTICE_CASES, sizeOfSet } from '../lib/practiceCatalog';
import { COLLECTION_CASES } from '../data/formulaCollections';
import { matchesMyCase, MY_CASE_FILTERS } from '../lib/myCaseFilters';
import { clearReloadWarning, CURRENT_BUILD_ID, forceReload, hasReloadWarning, RELOAD_WARNING_MESSAGE, versionChecker } from '../lib/version';
import { setDevicePrefs, useDevicePrefs } from '../store/devicePrefs';
import { exportUserData, importUserData, useUserData } from '../store/userStore';

/** 本地日期 YYYY-MM-DD（toISOString 是 UTC，东八区凌晨会差一天） */
function localDate(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function MePage() {
  const user = useUserData();
  const prefs = useDevicePrefs();
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateMessage, setUpdateMessage] = useState('');
  const [confirmReload, setConfirmReload] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [reloadWarning] = useState(() => hasReloadWarning());
  useEffect(() => { if (reloadWarning) clearReloadWarning(); }, [reloadWarning]);

  const checkUpdates = async () => {
    setCheckingUpdate(true);
    setUpdateMessage('');
    try {
      const result = await versionChecker.check(true);
      setUpdateMessage(result?.status === 'new' ? '有新版本，请点击上方通知刷新。' : result?.status === 'latest' ? '已是最新版本。' : '检查失败，请检查网络后重试。');
    } finally { setCheckingUpdate(false); }
  };
  const refresh = async () => {
    setReloading(true);
    try {
      const result = await forceReload();
      if (!result.cleaned) setUpdateMessage(RELOAD_WARNING_MESSAGE);
    } catch {
      setReloading(false);
      setUpdateMessage('未能重新加载，请关闭后用系统浏览器重新打开。');
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportUserData()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `mofang-backup-${localDate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      importUserData(await f.text());
      setMessage('已导入');
    } catch (e) {
      setMessage(`导入失败：${(e as Error).message}`);
    }
    if (file.current) file.current.value = '';
  };

  const stats = MY_CASE_FILTERS.map(({ filter, label, path }) => {
    const cases = ALL_PRACTICE_CASES.filter(c => matchesMyCase(c, user, filter));
    const extra = COLLECTION_CASES.filter(c => matchesMyCase(c, user, filter));
    const size = [3, 2, 4].find(n => cases.some(c => sizeOfSet(c.set) === n))
      ?? (extra.some(c => c.collection.id === 'ortega') ? 2 : extra.length ? 'extra' : 3);
    return { filter, label, path, size, count: cases.length + extra.length };
  });
  const mastered = stats.find(stat => stat.filter === 'mastered')!.count;
  return (
    <div className="page profile-page">
      <h1 className="page-title">我的</h1>
      <section className="profile-progress">
        <div className="progress-heading">
          <h2>学习进度</h2>
          <span>掌握率 {Math.round(mastered / (ALL_PRACTICE_CASES.length + COLLECTION_CASES.length) * 100)}%</span>
        </div>
        <progress value={mastered} max={ALL_PRACTICE_CASES.length + COLLECTION_CASES.length} aria-label="公式掌握进度" />
        <div className="stats">
          {stats.map(({ label, path, size, count }) => (
            <Link key={path} to={`/me/${path}?size=${size}`} state={{ fromMe: true }}>
              <strong>{count}</strong><span className="small">{label} <AppIcon name="chevron-right" size={13} /></span>
            </Link>
          ))}
        </div>
      </section>
      <div className="profile-settings">
        <section className="tool-panel profile-finish">
          <h2>魔方表面</h2>
          <div className="segmented" role="group" aria-label="魔方表面">
            <span className="seg-thumb seg-thumb-2" aria-hidden="true" style={{ transform: `translateX(${prefs.finish === 'uv' ? 0 : 100}%)` }} />
            <button className={prefs.finish === 'uv' ? 'seg-on' : ''} aria-pressed={prefs.finish === 'uv'} onClick={() => setDevicePrefs({ finish: 'uv' })}>
              UV 亮面
            </button>
            <button className={prefs.finish === 'matte' ? 'seg-on' : ''} aria-pressed={prefs.finish === 'matte'} onClick={() => setDevicePrefs({ finish: 'matte' })}>
              普通面
            </button>
          </div>
          <p className="muted small setting-note">只对这台设备生效。手机卡顿或发热时可以选普通面。</p>
        </section>
        <section className="tool-panel profile-backup">
          <h2>备份和迁移</h2>
          <p className="muted">进度和自定义公式只保存在这台设备的浏览器里。换设备时先导出，再到另一台设备导入。导入会覆盖那台设备上现有的数据。</p>
          <div className="button-row">
            <button className="btn" onClick={download}>导出备份</button>
            <button className="btn" onClick={() => file.current?.click()}>导入备份</button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
          </div>
          {message && <p className="muted motion-reveal" role="status">{message}</p>}
        </section>
        <section className="tool-panel profile-update">
          <h2>应用更新</h2>
          {reloadWarning && <p className="small setting-note" role="status">{RELOAD_WARNING_MESSAGE}</p>}
          <div className="button-row">
            <button className="btn" disabled={checkingUpdate || reloading} onClick={() => void checkUpdates()}>{checkingUpdate ? '检查中…' : '检查更新'}</button>
            <button className="btn" disabled={reloading} onClick={() => setConfirmReload(true)}>强制刷新</button>
          </div>
          <p className="muted small update-build">当前版本：<code>{CURRENT_BUILD_ID}</code></p>
          {updateMessage && <p className="small setting-note motion-reveal" role="status">{updateMessage}</p>}
          {confirmReload && (
            <div className="update-confirm motion-reveal" role="group" aria-label="确认强制刷新">
              <p className="small">将尝试清理本应用的离线缓存并重新加载；请先完成当前操作。进度和自定义公式会保留。</p>
              <div className="button-row">
                <button className="btn" disabled={reloading} onClick={() => void refresh()}>{reloading ? '正在刷新…' : '确认刷新'}</button>
                <button className="btn" disabled={reloading} onClick={() => setConfirmReload(false)}>取消</button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
