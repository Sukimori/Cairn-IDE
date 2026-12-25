import { state } from '../state.js';

let previewFrame = null;
let consoleOutput = null;
let previewPane = null;
let consolePanel = null;
let splitterEl = null;

function formatLogArg(arg) {
  if (typeof arg === 'string') return arg;
  try {
    return JSON.stringify(arg, null, 2);
  } catch {
    return String(arg);
  }
}

export function appendConsole(level = 'info', args = []) {
  if (!consoleOutput) return;

  const entry = document.createElement('div');
  entry.className = `log-entry log-${level}`;
  entry.textContent = args.map(formatLogArg).join(' ');

  consoleOutput.appendChild(entry);
  consoleOutput.scrollTop = consoleOutput.scrollHeight;
}

export function clearConsole() {
  if (consoleOutput) {
    consoleOutput.innerHTML = '';
  }
}

function buildConsoleBridgeScript() {
  return `<script>
(function(){
  const send = (level, args) => {
    try {
      parent.postMessage({ source: 'cairn-console', level, args: Array.from(args).map(a => {
        if (a instanceof Error) return a.message;
        if (typeof a === 'object' && a !== null) {
          try { return JSON.stringify(a); } catch { return String(a); }
        }
        return String(a);
      })}, '*');
    } catch {}
  };
  ['log','info','warn','error'].forEach(fn => {
    const orig = console[fn];
    console[fn] = function() {
      send(fn === 'log' ? 'info' : fn, arguments);
      orig.apply(console, arguments);
    };
  });
  window.addEventListener('error', (e) => {
    send('error', [e.message + (e.lineno ? ' (baris ' + e.lineno + ')' : '')]);
  });
  window.addEventListener('unhandledrejection', (e) => {
    const reason = e.reason instanceof Error ? e.reason.message : String(e.reason);
    send('error', ['Unhandled Promise Rejection: ' + reason]);
  });
})();
<\/script>`;
}

function resolveLocalPath(ref) {
  const clean = ref.replace(/^\.\//, '').replace(/^\/+/, '');
  return clean in state.files ? clean : null;
}

function bundlePreviewHTML() {
  const allPaths = Object.keys(state.files);
  const entryPath =
    (state.activeFile && state.activeFile.endsWith('.html') ? state.activeFile : null) ||
    allPaths.find((p) => p === 'index.html') ||
    allPaths.find((p) => p.endsWith('index.html')) ||
    allPaths.find((p) => p.endsWith('.html'));

  let html = entryPath ? state.files[entryPath] : '<h3>Tidak ada file HTML ditemukan</h3>';

  html = html.replace(/<link[^>]+href=["']([^"']+)["'][^>]*>/gi, (tag, href) => {
    if (/^https?:\/\//i.test(href)) return tag;
    const matched = resolveLocalPath(href);
    if (matched) {
      return `<style>${state.files[matched]}</style>`;
    }
    return tag;
  });

  html = html.replace(/<script[^>]+src=["']([^"']+)["'][^>]*><\/script>/gi, (tag, src) => {
    if (/^https?:\/\//i.test(src)) return tag;
    const matched = resolveLocalPath(src);
    if (matched) {
      return `<script>${state.files[matched]}<\/script>`;
    }
    return tag;
  });

  const bridge = buildConsoleBridgeScript();
  if (/<head[^>]*>/i.test(html)) {
    html = html.replace(/<head[^>]*>/i, (m) => `${m}\n${bridge}`);
  } else {
    html = bridge + html;
  }

  return html;
}

export function runPreview() {
  if (!previewFrame) return;

  if (previewPane && previewPane.classList.contains('closed')) {
    previewPane.classList.remove('closed');
    splitterEl?.classList.remove('hidden');
    state.previewOpen = true;
  }

  clearConsole();
  const bundled = bundlePreviewHTML();
  previewFrame.srcdoc = bundled;
}

export function initPreviewConsole() {
  previewFrame = document.getElementById('preview-frame');
  consoleOutput = document.getElementById('console-output');
  previewPane = document.getElementById('preview-pane');
  consolePanel = document.getElementById('console-panel');
  splitterEl = document.getElementById('splitter');

  if (!state.previewOpen && previewPane) {
    previewPane.classList.add('closed');
    splitterEl?.classList.add('hidden');
  }

  window.addEventListener('message', (event) => {
    const data = event.data;
    if (data && data.source === 'cairn-console') {
      appendConsole(data.level, data.args);
    }
  });

  document.getElementById('btn-run-preview')?.addEventListener('click', runPreview);
  document.getElementById('btn-refresh-preview')?.addEventListener('click', runPreview);
  document.getElementById('btn-clear-console')?.addEventListener('click', clearConsole);

  document.getElementById('btn-toggle-console')?.addEventListener('click', () => {
    if (!consolePanel) return;
    state.consoleOpen = !state.consoleOpen;
    consolePanel.classList.toggle('open', state.consoleOpen);
  });

  document.getElementById('btn-close-preview')?.addEventListener('click', () => {
    if (!previewPane) return;
    state.previewOpen = false;
    previewPane.classList.add('closed');
    splitterEl?.classList.add('hidden');
  });
}
