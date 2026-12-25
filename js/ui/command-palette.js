import { state } from '../state.js';
import { openFile, createFile, createFolder } from '../core/file-manager.js';
import { loadFolderFromDevice } from '../core/folder-io.js';
import { exportProjectToZip } from '../core/zip-handler.js';
import { clearWorkspace } from '../core/storage.js';
import { runPreview, clearConsole } from '../editor/preview-console.js';

let modal = null;
let input = null;
let list = null;
let items = [];
let selectedIndex = 0;

function getCommands() {
  return [
    {
      label: 'File Baru',
      hint: 'Perintah',
      action: () => createFile()
    },
    {
      label: 'Folder Baru',
      hint: 'Perintah',
      action: () => createFolder()
    },
    {
      label: 'Jalankan Live Preview',
      hint: 'Run',
      action: () => runPreview()
    },
    {
      label: 'Load Folder dari Perangkat',
      hint: 'Import',
      action: () => loadFolderFromDevice()
    },
    {
      label: 'Ekspor Proyek ke .ZIP',
      hint: 'Export',
      action: () => exportProjectToZip('cairn-project')
    },
    {
      label: 'Bersihkan Mini Console',
      hint: 'Console',
      action: () => clearConsole()
    },
    {
      label: 'Reset Workspace ke Bawaan',
      hint: 'Bahaya',
      action: async () => {
        const ok = confirm('Reset seluruh workspace ke file awal Cairn?');
        if (ok) {
          await clearWorkspace();
        }
      }
    }
  ];
}

function buildSearchItems(query = '') {
  const q = query.trim().toLowerCase();

  const fileItems = Object.keys(state.files).map((path) => ({
    label: path,
    hint: 'File',
    action: () => openFile(path)
  }));

  const commandItems = getCommands();
  const combined = [...fileItems, ...commandItems];

  if (!q) return combined;

  return combined.filter(
    (item) =>
      item.label.toLowerCase().includes(q) ||
      item.hint.toLowerCase().includes(q)
  );
}

function renderList() {
  if (!list) return;

  list.innerHTML = '';

  if (items.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'palette-item';
    empty.style.color = 'var(--c-gray-500)';
    empty.textContent = 'Tidak ada hasil yang cocok.';
    list.appendChild(empty);
    return;
  }

  items.forEach((item, index) => {
    const li = document.createElement('li');
    li.className = 'palette-item';
    if (index === selectedIndex) {
      li.classList.add('selected');
    }

    const label = document.createElement('span');
    label.textContent = item.label;

    const hint = document.createElement('small');
    hint.style.color = 'var(--c-gray-300)';
    hint.style.fontSize = '0.72rem';
    hint.textContent = item.hint;

    li.appendChild(label);
    li.appendChild(hint);

    li.addEventListener('click', () => {
      executeItem(index);
    });

    list.appendChild(li);
  });

  const activeEl = list.querySelector('.palette-item.selected');
  if (activeEl) {
    activeEl.scrollIntoView({ block: 'nearest' });
  }
}

function executeItem(index) {
  const target = items[index];
  if (!target) return;
  closePalette();
  target.action();
}

export function openPalette() {
  if (!modal || !input) return;

  modal.classList.remove('hidden');
  input.value = '';
  selectedIndex = 0;
  items = buildSearchItems('');
  renderList();

  setTimeout(() => input.focus(), 10);
}

export function closePalette() {
  if (!modal) return;
  modal.classList.add('hidden');
}

export function initCommandPalette() {
  modal = document.getElementById('command-palette');
  input = document.getElementById('palette-input');
  list = document.getElementById('palette-list');

  const triggerBtn = document.getElementById('btn-command-palette');

  triggerBtn?.addEventListener('click', openPalette);

  modal?.addEventListener('click', (e) => {
    if (e.target === modal) {
      closePalette();
    }
  });

  input?.addEventListener('input', () => {
    selectedIndex = 0;
    items = buildSearchItems(input.value);
    renderList();
  });

  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closePalette();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (items.length > 0) {
        selectedIndex = (selectedIndex + 1) % items.length;
        renderList();
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (items.length > 0) {
        selectedIndex = (selectedIndex - 1 + items.length) % items.length;
        renderList();
      }
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      executeItem(selectedIndex);
    }
  });

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
      e.preventDefault();
      if (modal?.classList.contains('hidden')) {
        openPalette();
      } else {
        closePalette();
      }
    }
  });
}
