import { state, notify } from '../state.js';
import { renderFileTree, openFile } from './file-manager.js';
import { scheduleAutoSave } from './storage.js';

const TEXT_EXTENSIONS = new Set([
  'html', 'htm', 'css', 'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx',
  'json', 'md', 'txt', 'xml', 'svg', 'csv', 'yml', 'yaml', 'env',
  'gitignore', 'ini', 'toml', 'sql', 'sh', 'py', 'php'
]);

const IGNORED_DIRS = new Set([
  'node_modules', '.git', '.vscode', 'dist', 'build', '.cache'
]);

function isTextFile(fileName) {
  const lower = fileName.toLowerCase();
  if (lower.startsWith('.')) return true;
  const ext = lower.includes('.') ? lower.split('.').pop() : '';
  return TEXT_EXTENSIONS.has(ext);
}

function normalizePath(path) {
  return path
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '')
    .replace(/\/{2,}/g, '/');
}

function applyLoadedFiles(newFiles, newFolders = [], replaceWorkspace = false) {
  if (replaceWorkspace) {
    state.files = { ...newFiles };
    state.folders = [...newFolders];
    state.openTabs = [];
    state.activeFile = null;
  } else {
    state.files = { ...state.files, ...newFiles };
    for (const folder of newFolders) {
      if (!state.folders.includes(folder)) {
        state.folders.push(folder);
      }
    }
  }

  const allPaths = Object.keys(state.files);
  const preferred =
    allPaths.find((p) => p.endsWith('index.html')) ||
    allPaths.find((p) => p.endsWith('.html')) ||
    allPaths[0] ||
    null;

  if (preferred) {
    openFile(preferred);
  } else {
    renderFileTree();
  }

  notify('folder-loaded', {
    fileCount: Object.keys(newFiles).length,
    folderCount: newFolders.length
  });
  scheduleAutoSave();
}

async function readDirectoryRecursive(dirHandle, basePath, fileMap, folderList) {
  for await (const [name, handle] of dirHandle.entries()) {
    if (handle.kind === 'directory') {
      if (IGNORED_DIRS.has(name)) continue;
      const folderPath = normalizePath(basePath ? `${basePath}/${name}` : name);
      if (!folderList.includes(folderPath)) {
        folderList.push(folderPath);
      }
      await readDirectoryRecursive(handle, folderPath, fileMap, folderList);
    } else if (handle.kind === 'file') {
      if (!isTextFile(name)) continue;
      try {
        const file = await handle.getFile();
        if (file.size > 2 * 1024 * 1024) continue;
        const content = await file.text();
        const filePath = normalizePath(basePath ? `${basePath}/${name}` : name);
        fileMap[filePath] = content;
      } catch (err) {
        console.warn(`Gagal membaca file ${name}:`, err);
      }
    }
  }
}

export async function loadFolderFromDevice() {
  if ('showDirectoryPicker' in window) {
    try {
      const dirHandle = await window.showDirectoryPicker({ mode: 'read' });
      const fileMap = {};
      const folderList = [];

      await readDirectoryRecursive(dirHandle, '', fileMap, folderList);

      const loadedCount = Object.keys(fileMap).length;
      if (loadedCount === 0 && folderList.length === 0) {
        alert('Folder kosong atau tidak berisi file teks yang didukung.');
        return false;
      }

      const replace = confirm(
        `Ditemukan ${loadedCount} file dari "${dirHandle.name}".\n\nOK = Ganti workspace saat ini\nCancel = Gabungkan ke workspace`
      );
      applyLoadedFiles(fileMap, folderList, replace);
      return true;
    } catch (err) {
      if (err && err.name === 'AbortError') return false;
      console.warn('DirectoryPicker gagal, beralih ke input file:', err);
    }
  }

  triggerFallbackUpload();
  return false;
}

export function triggerFallbackUpload() {
  const input = document.getElementById('input-upload-files');
  if (!input) return;
  input.value = '';
  input.click();
}

export async function handleUploadedFiles(fileList) {
  if (!fileList || fileList.length === 0) return 0;

  const fileMap = {};
  const folderSet = new Set();

  for (const file of Array.from(fileList)) {
    const rawPath = file.webkitRelativePath || file.name;
    const parts = normalizePath(rawPath).split('/');

    if (parts.some((p) => IGNORED_DIRS.has(p))) continue;
    if (!isTextFile(file.name)) continue;
    if (file.size > 2 * 1024 * 1024) continue;

    try {
      const content = await file.text();
      const cleanPath = parts.join('/');
      fileMap[cleanPath] = content;

      if (parts.length > 1) {
        let built = '';
        for (let i = 0; i < parts.length - 1; i++) {
          built = built ? `${built}/${parts[i]}` : parts[i];
          folderSet.add(built);
        }
      }
    } catch (err) {
      console.warn(`Gagal membaca ${file.name}:`, err);
    }
  }

  const count = Object.keys(fileMap).length;
  if (count === 0) {
    alert('Tidak ada file kode/teks yang valid untuk dimuat.');
    return 0;
  }

  applyLoadedFiles(fileMap, Array.from(folderSet), false);
  return count;
}

export function initFolderIO() {
  const btnLoad = document.getElementById('btn-load-folder');
  const inputUpload = document.getElementById('input-upload-files');

  btnLoad?.addEventListener('click', () => {
    loadFolderFromDevice();
  });

  inputUpload?.addEventListener('change', async (e) => {
    await handleUploadedFiles(e.target.files);
    e.target.value = '';
  });
}
