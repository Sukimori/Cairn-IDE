import { state, DEFAULT_FILES, notify } from '../state.js';

const STORAGE_KEY = 'cairn_ide_workspace_v1';
const DB_NAME = 'CairnIDE_DB';
const DB_VERSION = 1;
const STORE_NAME = 'workspace';

let dbInstance = null;
let saveTimer = null;

function openDB() {
  return new Promise((resolve, reject) => {
    if (dbInstance) return resolve(dbInstance);
    if (!window.indexedDB) {
      return reject(new Error('IndexedDB tidak didukung'));
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = (event) => {
      dbInstance = event.target.result;
      resolve(dbInstance);
    };

    request.onerror = (event) => {
      reject(event.target.error);
    };
  });
}

function getPayload() {
  return {
    files: state.files,
    folders: state.folders,
    openTabs: state.openTabs,
    activeFile: state.activeFile,
    updatedAt: Date.now()
  };
}

function applyPayload(data) {
  if (!data || typeof data !== 'object') return false;

  const hasFiles = data.files && Object.keys(data.files).length > 0;
  state.files = hasFiles ? data.files : { ...DEFAULT_FILES };
  state.folders = Array.isArray(data.folders) ? data.folders : [];

  if (Array.isArray(data.openTabs) && data.openTabs.length > 0) {
    state.openTabs = data.openTabs.filter((path) => path in state.files);
  } else {
    state.openTabs = [Object.keys(state.files)[0]];
  }

  if (data.activeFile && data.activeFile in state.files) {
    state.activeFile = data.activeFile;
  } else {
    state.activeFile = state.openTabs[0] || Object.keys(state.files)[0] || null;
  }

  state.isDirty = false;
  return true;
}

export async function saveWorkspace() {
  const payload = getPayload();

  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(payload, STORAGE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (lsErr) {
      console.warn('Gagal menyimpan workspace:', lsErr);
      return false;
    }
  }

  state.isDirty = false;
  notify('saved', { updatedAt: payload.updatedAt });
  return true;
}

export function scheduleAutoSave(delay = 500) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveWorkspace();
  }, delay);
}

export async function loadWorkspace() {
  let loaded = false;

  try {
    const db = await openDB();
    const data = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STORAGE_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    if (data) loaded = applyPayload(data);
  } catch (err) {
    console.warn('Fallback ke localStorage:', err);
  }

  if (!loaded) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) loaded = applyPayload(JSON.parse(raw));
    } catch (lsErr) {
      console.warn('Gagal membaca localStorage:', lsErr);
    }
  }

  if (!loaded) {
    state.files = { ...DEFAULT_FILES };
    state.folders = [];
    state.openTabs = ['index.html'];
    state.activeFile = 'index.html';
    state.isDirty = false;
  }

  notify('workspace-loaded');
  return loaded;
}

export async function clearWorkspace() {
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(STORAGE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Gagal hapus IndexedDB:', err);
  }

  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (lsErr) {
    console.warn('Gagal hapus localStorage:', lsErr);
  }

  state.files = { ...DEFAULT_FILES };
  state.folders = [];
  state.openTabs = ['index.html'];
  state.activeFile = 'index.html';
  state.isDirty = false;

  notify('workspace-reset');
  return true;
}

export function getStorageInfo() {
  const fileCount = Object.keys(state.files).length;
  const totalBytes = new Blob([JSON.stringify(getPayload())]).size;
  return {
    fileCount,
    folderCount: state.folders.length,
    sizeKB: (totalBytes / 1024).toFixed(2)
  };
}
