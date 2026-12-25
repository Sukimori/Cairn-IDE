import { state, subscribe, getActiveContent } from './state.js';
import { loadWorkspace, saveWorkspace } from './core/storage.js';
import { renderFileTree, createFile, createFolder } from './core/file-manager.js';
import { initFolderIO } from './core/folder-io.js';
import { initZipHandler } from './core/zip-handler.js';
import { initHighlighter, setEditorValue } from './editor/highlighter.js';
import { initPreviewConsole, runPreview } from './editor/preview-console.js';
import { initTabs, renderTabs } from './ui/tabs.js';
import { initLensFX } from './ui/lens-fx.js';
import { initMobileBar } from './ui/mobile-bar.js';
import { initSplitter } from './ui/splitter.js';
import { initExtras } from './ui/extras.js';
import { initCommandPalette } from './ui/command-palette.js';

function syncEditorFromState() {
  setEditorValue(getActiveContent());
  renderTabs();
  renderFileTree();
}

function initSidebarToggle() {
  const sidebar = document.getElementById('sidebar');
  const toggleBtn = document.getElementById('btn-toggle-sidebar');
  const newFileBtn = document.getElementById('btn-new-file');
  const newFolderBtn = document.getElementById('btn-new-folder');

  if (sidebar) {
    sidebar.classList.toggle('open', state.sidebarOpen);
  }

  toggleBtn?.addEventListener('click', () => {
    if (!sidebar) return;
    state.sidebarOpen = !state.sidebarOpen;
    sidebar.classList.toggle('open', state.sidebarOpen);
  });

  newFileBtn?.addEventListener('click', () => createFile());
  newFolderBtn?.addEventListener('click', () => createFolder());
}

function initGlobalShortcuts() {
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      saveWorkspace();
    }
  });
}

async function bootstrap() {
  initHighlighter();
  initPreviewConsole();
  initTabs();
  initFolderIO();
  initZipHandler();
  initLensFX();
  initMobileBar();
  initSplitter();
  initCommandPalette();
  initExtras();
  initSidebarToggle();
  initGlobalShortcuts();

  subscribe((event) => {
    switch (event) {
      case 'workspace-loaded':
      case 'workspace-reset':
      case 'file-opened':
      case 'file-created':
      case 'file-renamed':
      case 'file-deleted':
      case 'folder-renamed':
      case 'folder-deleted':
      case 'tab-closed':
      case 'folder-loaded':
      case 'zip-imported':
        syncEditorFromState();
        break;
      default:
        break;
    }
  });

  await loadWorkspace();
  syncEditorFromState();

  if (state.previewOpen) {
    runPreview();
  }
}

document.addEventListener('DOMContentLoaded', bootstrap);
