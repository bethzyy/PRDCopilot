// 统一存储层 — IndexedDB + localStorage 抽象
// 清理全局变量，提供 Repository 接口

const DB_NAME = 'prd_copilot_db';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';

let _idb = null;
let _idbOk = false;
let _storageOk = false;
const _memStore = {};

// 检测 localStorage 可用性（Edge Tracking Prevention 可能阻止）
try { localStorage.setItem('_t', '1'); localStorage.removeItem('_t'); _storageOk = true; } catch (e) { _storageOk = false; }

function idbOpen() {
  if (_idb) return Promise.resolve(_idb);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = e => { e.target.result.createObjectStore(STORE_PROJECTS, { keyPath: 'id' }); };
    req.onsuccess = e => { _idb = e.target.result; _idbOk = true; resolve(_idb); };
    req.onerror = () => { _idbOk = false; resolve(null); };
  });
}

// ── IndexedDB 操作 ────────────────────────────────────────

export async function saveProject(id, data) {
  if (!_idbOk && _idb === null) await idbOpen();
  if (!_idb) return;
  return new Promise((resolve) => {
    try {
      const tx = _idb.transaction(STORE_PROJECTS, 'readwrite');
      tx.objectStore(STORE_PROJECTS).put({ id, ...data, updatedAt: new Date().toISOString() });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => { console.warn('[Storage] saveProject failed'); resolve(false); };
    } catch (e) { console.warn('[Storage] saveProject error:', e); resolve(false); }
  });
}

export async function loadProject(id) {
  if (!_idbOk && _idb === null) await idbOpen();
  if (!_idb) return null;
  return new Promise((resolve) => {
    try {
      const tx = _idb.transaction(STORE_PROJECTS, 'readonly');
      const req = tx.objectStore(STORE_PROJECTS).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch (e) { resolve(null); }
  });
}

export async function loadAllScores() {
  if (!_idbOk && _idb === null) await idbOpen();
  if (!_idb) return {};
  return new Promise((resolve) => {
    try {
      const tx = _idb.transaction(STORE_PROJECTS, 'readonly');
      const req = tx.objectStore(STORE_PROJECTS).getAll();
      req.onsuccess = () => {
        const map = {};
        (req.result || []).forEach(r => { if (r.scores) map[r.id] = r.scores; });
        resolve(map);
      };
      req.onerror = () => resolve({});
    } catch (e) { resolve({}); }
  });
}

export async function deleteProject(id) {
  if (!_idbOk && _idb === null) await idbOpen();
  if (!_idb) return;
  return new Promise((resolve) => {
    try {
      const tx = _idb.transaction(STORE_PROJECTS, 'readwrite');
      tx.objectStore(STORE_PROJECTS).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (e) { resolve(false); }
  });
}

export async function clearAll() {
  if (!_idbOk && _idb === null) await idbOpen();
  if (!_idb) return;
  return new Promise((resolve) => {
    try {
      const tx = _idb.transaction(STORE_PROJECTS, 'readwrite');
      tx.objectStore(STORE_PROJECTS).clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (e) { resolve(false); }
  });
}

// ── localStorage 操作 ─────────────────────────────────────

export function saveMeta(key, value) {
  const json = typeof value === 'string' ? value : JSON.stringify(value);
  if (_storageOk) { try { localStorage.setItem(key, json); return; } catch (e) { /* fall through */ } }
  _memStore[key] = json;
}

export function loadMeta(key) {
  if (_storageOk) { try { const v = localStorage.getItem(key); if (v !== null) return v; } catch (e) { /* fall through */ } }
  return _memStore[key] || null;
}

export function removeMeta(key) {
  if (_storageOk) { try { localStorage.removeItem(key); } catch (e) {} }
  delete _memStore[key];
}
