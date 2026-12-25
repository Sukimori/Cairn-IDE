import { state, notify } from '../state.js';
import { renderFileTree, openFile } from './file-manager.js';
import { scheduleAutoSave } from './storage.js';

const TEXT_EXTENSIONS = new Set([
  'html', 'htm', 'css', 'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx',
  'json', 'md', 'txt', 'xml', 'svg', 'csv', 'yml', 'yaml', 'env',
  'gitignore', 'ini', 'toml', 'sql', 'sh', 'py', 'php'
]);

const IGNORED_PREFIXES = ['__MACOSX/', '.git/', 'node_modules/'];

function normalizePath(path) {
  return path
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '')
    .replace(/\/{2,}/g, '/');
}

function isTextFile(fileName) {
  const lower = fileName.toLowerCase();
  if (lower.startsWith('.')) return true;
  const ext = lower.includes('.') ? lower.split('.').pop() : '';
  return TEXT_EXTENSIONS.has(ext);
}

function ensureJSZip() {
  if (typeof window.JSZip === 'undefined') {
    alert('Library JSZip belum dimuat. Pastikan assets/lib/jszip.min.js tersedia.');
    return false;
  }
  return true;
}

export async function exportProjectToZip(projectName) {
  if (!ensureJSZip()) return false;

  const filePaths = Object.keys(state.files);
  if (filePaths.length === 0 && state.folders.length === 0) {
    alert('Workspace kosong. Tidak ada file untuk diekspor.');
    return false;
  }

  const defaultName = (projectName || 'cairn-project')
    .trim()
    .replace(/[^a-zA-Z0-9-_]/g, '-');

  const finalName = prompt('Nama file ZIP:', defaultName);
  if (!finalName) return false;

  const cleanZipName = finalName.endsWith('.zip') ? finalName : `${finalName}.zip`;
  const zip = new window.JSZip();

  for (const folder of state.folders) {
    const cleanFolder = normalizePath(folder);
    if (cleanFolder) {
      zip.folder(cleanFolder);
    }
  }

  for (const [path, content] of Object.entries(state.files)) {
    const cleanPath = normalizePath(path);
    if (cleanPath) {
      zip.file(cleanPath, content ?? '');
    }
  }

  try {
    const blob = await zip.generateAsync({ type: 'blob' });
    if (window.CairnNative) {
      const reader = new FileReader();
      reader.onload = () => window.CairnNative.postMessage(JSON.stringify({ type: 'save', name: cleanZipName, data: reader.result.split(',')[1] }));
      reader.readAsDataURL(blob);
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = cleanZipName;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('zip-exported', { name: cleanZipName, count: filePaths.length });
    return true;
  } catch (err) {
    console.error('Gagal membuat ZIP:', err);
    alert('Gagal mengekspor proyek ke ZIP.');
    return false;
  }
}

export async function importProjectFromZip(zipFile) {
  if (!zipFile || !ensureJSZip()) return false;

  try {
    const zip = await window.JSZip.loadAsync(zipFile);
    const newFiles = {};
    const newFolders = new Set();

    const entries = Object.entries(zip.files);

    for (const [rawPath, entry] of entries) {
      const cleanPath = normalizePath(rawPath);
      if (!cleanPath) continue;
      if (IGNORED_PREFIXES.some((prefix) => cleanPath.startsWith(prefix))) continue;

      if (entry.dir) {
        newFolders.add(cleanPath);
        continue;
      }

      const fileName = cleanPath.split('/').pop();
      if (!isTextFile(fileName)) continue;

      const content = await entry.async('string');
      newFiles[cleanPath] = content;

      const parts = cleanPath.split('/');
      if (parts.length > 1) {
        let built = '';
        for (let i = 0; i < parts.length - 1; i++) {
          built = built ? `${built}/${parts[i]}` : parts[i];
          newFolders.add(built);
        }
      }
    }

    const count = Object.keys(newFiles).length;
    if (count === 0) {
      alert('Tidak ada file kode/teks yang didukung di dalam ZIP tersebut.');
      return false;
    }

    const replace = confirm(
      `Ditemukan ${count} file di dalam "${zipFile.name}".\n\nOK = Ganti workspace saat ini\nCancel = Gabungkan ke workspace`
    );

    if (replace) {
      state.files = newFiles;
      state.folders = Array.from(newFolders);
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

    notify('zip-imported', { name: zipFile.name, count });
    scheduleAutoSave();
    return true;
  } catch (err) {
    console.error('Gagal membaca ZIP:', err);
    alert('File ZIP tidak valid atau rusak.');
    return false;
  }
}

export function initZipHandler() {
  const btnExport = document.getElementById('btn-export-zip');
  const btnImport = document.getElementById('btn-import-zip');
  const inputImport = document.getElementById('input-import-zip');

  btnExport?.addEventListener('click', () => {
    exportProjectToZip('cairn-project');
  });

  btnImport?.addEventListener('click', () => {
    if (!inputImport) return;
    inputImport.value = '';
    inputImport.click();
  });

  inputImport?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      await importProjectFromZip(file);
    }
    e.target.value = '';
  });
}
