import { state, notify } from '../state.js';
import { scheduleAutoSave } from '../core/storage.js';

function getFileIcon(name = '') {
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

export function renderBreadcrumbs() {
  const el = document.getElementById('breadcrumbs');
  if (!el) return;

  el.innerHTML = '';

  const root = document.createElement('span');
  root.textContent = 'workspace';
  el.appendChild(root);

  if (!state.activeFile) return;

  const parts = state.activeFile.split('/').filter(Boolean);
  parts.forEach((part, index) => {
    const sep = document.createTextNode(' / ');
    el.appendChild(sep);

    const crumb = document.createElement('span');
    crumb.textContent = part;
    if (index === parts.length - 1) {
      crumb.className = 'active-crumb';
    }
    el.appendChild(crumb);
  });
}

export function closeTab(path) {
  const idx = state.openTabs.indexOf(path);
  if (idx === -1) return;

  state.openTabs.splice(idx, 1);

  if (state.activeFile === path) {
    const nextFile =
      state.openTabs[idx] ||
      state.openTabs[idx - 1] ||
      Object.keys(state.files)[0] ||
      null;
    state.activeFile = nextFile;
  }

  renderTabs();
  notify('tab-closed', { path, activeFile: state.activeFile });
  scheduleAutoSave();
}

export function renderTabs() {
  const bar = document.getElementById('tabs-bar');
  if (!bar) return;

  bar.innerHTML = '';

  state.openTabs = state.openTabs.filter((p) => p in state.files);

  if (state.openTabs.length === 0) {
    renderBreadcrumbs();
    return;
  }

  let activeEl = null;

  for (const path of state.openTabs) {
    const fileName = path.split('/').pop();
    const tab = document.createElement('div');
    tab.className = 'tab-item';
    tab.title = path;

    if (path === state.activeFile) {
      tab.classList.add('active');
      activeEl = tab;
    }

    const icon = document.createElement('span');
    icon.textContent = getFileIcon(fileName);

    const label = document.createElement('span');
    label.textContent = fileName;

    const closeBtn = document.createElement('span');
    closeBtn.className = 'tab-close';
    closeBtn.textContent = '×';
    closeBtn.title = 'Tutup tab';
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeTab(path);
    });

    tab.appendChild(icon);
    tab.appendChild(label);
    tab.appendChild(closeBtn);

    tab.addEventListener('click', () => {
      if (state.activeFile !== path) {
        state.activeFile = path;
        renderTabs();
        notify('file-opened', { path });
        scheduleAutoSave();
      }
    });

    tab.addEventListener('auxclick', (e) => {
      if (e.button === 1) {
        e.preventDefault();
        closeTab(path);
      }
    });

    bar.appendChild(tab);
  }

  if (activeEl) {
    activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  }

  renderBreadcrumbs();
}

export function initTabs() {
  renderTabs();
}
