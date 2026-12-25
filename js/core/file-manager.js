import { state, notify } from '../state.js';
import { scheduleAutoSave } from './storage.js';

function getFileIcon(name) {
  const ext = name.split('.').pop().toLowerCase();
  switch (ext) {
    case 'html':
    case 'htm':
      return '🌐';
    case 'css':
      return '🎨';
    case 'js':
    case 'mjs':
    case 'cjs':
      return '⚡';
    case 'json':
      return '🧾';
    case 'md':
      return '📝';
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'svg':
    case 'webp':
      return '🖼️';
    default:
      return '📄';
  }
}

function normalizePath(path) {
  return path
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '')
    .replace(/\/{2,}/g, '/');
}

function buildTree() {
  const root = { name: '', path: '', type: 'folder', children: {} };

  const ensureFolder = (folderPath) => {
    const clean = normalizePath(folderPath);
    if (!clean) return root;
    const parts = clean.split('/');
    let current = root;
    let built = '';

    for (const part of parts) {
      built = built ? `${built}/${part}` : part;
      if (!current.children[part]) {
        current.children[part] = {
          name: part,
          path: built,
          type: 'folder',
          children: {}
        };
      }
      current = current.children[part];
    }
    return current;
  };

  for (const folder of state.folders) {
    ensureFolder(folder);
  }

  for (const filePath of Object.keys(state.files)) {
    const clean = normalizePath(filePath);
    if (!clean) continue;
    const parts = clean.split('/');
    const fileName = parts.pop();
    const parent = ensureFolder(parts.join('/'));

    parent.children[fileName] = {
      name: fileName,
      path: clean,
      type: 'file'
    };
  }

  return root;
}

const expandedFolders = new Set();

function renderNode(node, container, depth = 0) {
  const entries = Object.values(node.children).sort((a, b) => {
    if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  for (const item of entries) {
    const row = document.createElement('div');
    row.className = 'tree-item';
    row.style.paddingLeft = `${10 + depth * 14}px`;

    if (item.type === 'file' && item.path === state.activeFile) {
      row.classList.add('active');
    }

    const label = document.createElement('div');
    label.className = 'tree-item-label';

    const icon = document.createElement('span');
    const nameSpan = document.createElement('span');
    nameSpan.textContent = item.name;

    if (item.type === 'folder') {
      const isOpen = expandedFolders.has(item.path);
      icon.textContent = isOpen ? '📂' : '📁';
      nameSpan.className = 'folder-label';
    } else {
      icon.textContent = getFileIcon(item.name);
    }

    label.appendChild(icon);
    label.appendChild(nameSpan);

    const actions = document.createElement('div');
    actions.className = 'tree-item-actions';

    if (item.type === 'folder') {
      const addBtn = document.createElement('button');
      addBtn.className = 'icon-btn-sm';
      addBtn.title = 'File baru di folder ini';
      addBtn.textContent = '+';
      addBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        expandedFolders.add(item.path);
        createFile(item.path);
      });
      actions.appendChild(addBtn);
    }

    const renameBtn = document.createElement('button');
    renameBtn.className = 'icon-btn-sm';
    renameBtn.title = 'Ganti nama';
    renameBtn.textContent = '✎';
    renameBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (item.type === 'file') {
        renameFile(item.path);
      } else {
        renameFolder(item.path);
      }
    });

    const delBtn = document.createElement('button');
    delBtn.className = 'icon-btn-sm';
    delBtn.title = 'Hapus';
    delBtn.textContent = '×';
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (item.type === 'file') {
        deleteFile(item.path);
      } else {
        deleteFolder(item.path);
      }
    });

    actions.appendChild(renameBtn);
    actions.appendChild(delBtn);

    row.appendChild(label);
    row.appendChild(actions);

    row.addEventListener('click', () => {
      if (item.type === 'folder') {
        if (expandedFolders.has(item.path)) {
          expandedFolders.delete(item.path);
        } else {
          expandedFolders.add(item.path);
        }
        renderFileTree();
      } else {
        openFile(item.path);
        if (window.innerWidth <= 768) {
          state.sidebarOpen = false;
          document.getElementById('sidebar')?.classList.remove('open');
        }
      }
    });

    container.appendChild(row);

    if (item.type === 'folder' && expandedFolders.has(item.path)) {
      renderNode(item, container, depth + 1);
    }
  }
}

export function renderFileTree() {
  const container = document.getElementById('file-tree');
  if (!container) return;

  container.innerHTML = '';

  const hasContent = Object.keys(state.files).length > 0 || state.folders.length > 0;
  if (!hasContent) {
    const empty = document.createElement('div');
    empty.style.cssText = 'padding:16px 10px;text-align:center;font-size:0.8rem;color:var(--c-gray-500);';
    empty.textContent = 'Workspace kosong. Buat file baru atau load folder.';
    container.appendChild(empty);
    return;
  }

  const tree = buildTree();
  renderNode(tree, container, 0);
}

export function openFile(path) {
  const clean = normalizePath(path);
  if (!(clean in state.files)) return;

  if (!state.openTabs.includes(clean)) {
    state.openTabs.push(clean);
  }
  state.activeFile = clean;

  const parts = clean.split('/');
  parts.pop();
  let built = '';
  for (const part of parts) {
    built = built ? `${built}/${part}` : part;
    expandedFolders.add(built);
  }

  renderFileTree();
  notify('file-opened', { path: clean });
  scheduleAutoSave();
}

export function createFile(baseFolder = '') {
  const suggestion = baseFolder ? `${baseFolder}/baru.js` : 'baru.html';
  const input = prompt('Nama file baru (contoh: index.html atau src/app.js):', suggestion);
  if (!input) return;

  const clean = normalizePath(input);
  if (!clean) return;

  if (clean in state.files) {
    alert(`File "${clean}" sudah ada.`);
    return;
  }

  state.files[clean] = '';
  openFile(clean);
  notify('file-created', { path: clean });
  scheduleAutoSave();
}

export function createFolder() {
  const input = prompt('Nama folder baru (contoh: assets atau src/components):', 'src');
  if (!input) return;

  const clean = normalizePath(input);
  if (!clean) return;

  if (!state.folders.includes(clean)) {
    state.folders.push(clean);
  }
  expandedFolders.add(clean);
  renderFileTree();
  notify('folder-created', { path: clean });
  scheduleAutoSave();
}

export function renameFile(oldPath) {
  const input = prompt('Ganti nama file:', oldPath);
  if (!input) return;

  const newPath = normalizePath(input);
  if (!newPath || newPath === oldPath) return;

  if (newPath in state.files) {
    alert(`File "${newPath}" sudah ada.`);
    return;
  }

  state.files[newPath] = state.files[oldPath];
  delete state.files[oldPath];

  state.openTabs = state.openTabs.map((t) => (t === oldPath ? newPath : t));
  if (state.activeFile === oldPath) {
    state.activeFile = newPath;
  }

  renderFileTree();
  notify('file-renamed', { oldPath, newPath });
  scheduleAutoSave();
}

export function renameFolder(oldFolder) {
  const input = prompt('Ganti nama folder:', oldFolder);
  if (!input) return;

  const newFolder = normalizePath(input);
  if (!newFolder || newFolder === oldFolder) return;

  const prefix = `${oldFolder}/`;
  const updatedFiles = {};

  for (const [path, content] of Object.entries(state.files)) {
    if (path.startsWith(prefix)) {
      updatedFiles[`${newFolder}/${path.slice(prefix.length)}`] = content;
    } else {
      updatedFiles[path] = content;
    }
  }
  state.files = updatedFiles;

  state.folders = state.folders.map((f) => {
    if (f === oldFolder) return newFolder;
    if (f.startsWith(prefix)) return `${newFolder}/${f.slice(prefix.length)}`;
    return f;
  });

  state.openTabs = state.openTabs.map((t) =>
    t.startsWith(prefix) ? `${newFolder}/${t.slice(prefix.length)}` : t
  );
  if (state.activeFile && state.activeFile.startsWith(prefix)) {
    state.activeFile = `${newFolder}/${state.activeFile.slice(prefix.length)}`;
  }

  expandedFolders.delete(oldFolder);
  expandedFolders.add(newFolder);

  renderFileTree();
  notify('folder-renamed', { oldFolder, newFolder });
  scheduleAutoSave();
}

export function deleteFile(path) {
  const ok = confirm(`Hapus file "${path}"?`);
  if (!ok) return;

  delete state.files[path];
  state.openTabs = state.openTabs.filter((t) => t !== path);

  if (state.activeFile === path) {
    state.activeFile = state.openTabs[state.openTabs.length - 1] || Object.keys(state.files)[0] || null;
  }

  renderFileTree();
  notify('file-deleted', { path });
  scheduleAutoSave();
}

export function deleteFolder(folderPath) {
  const ok = confirm(`Hapus folder "${folderPath}" beserta seluruh isinya?`);
  if (!ok) return;

  const prefix = `${folderPath}/`;

  for (const path of Object.keys(state.files)) {
    if (path.startsWith(prefix)) {
      delete state.files[path];
    }
  }

  state.folders = state.folders.filter((f) => f !== folderPath && !f.startsWith(prefix));
  state.openTabs = state.openTabs.filter((t) => !t.startsWith(prefix));

  if (state.activeFile && state.activeFile.startsWith(prefix)) {
    state.activeFile = state.openTabs[state.openTabs.length - 1] || Object.keys(state.files)[0] || null;
  }

  expandedFolders.delete(folderPath);
  renderFileTree();
  notify('folder-deleted', { path: folderPath });
  scheduleAutoSave();
}
