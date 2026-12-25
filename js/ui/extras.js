import { state, getLanguage } from '../state.js';
import { replaceRange } from '../editor/highlighter.js';

const $ = (s) => document.querySelector(s);
const SNIPPETS = {
  html: { '!': '<!DOCTYPE html>\n<html lang="id">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>Dokumen</title>\n</head>\n<body>\n  |\n</body>\n</html>', a: '<a href="|"></a>', img: '<img src="|" alt="">', link: '<link rel="stylesheet" href="|">', script: '<script src="|"></script>', input: '<input type="|">' },
  css: { df: 'display: flex;|', dg: 'display: grid;|', jcc: 'justify-content: center;|', aic: 'align-items: center;|', m: 'margin: |;', p: 'padding: |;', bg: 'background: |;' },
  js: { cl: 'console.log(|);', fn: 'function |() {\n  \n}', af: '(|) => {\n  \n}', fori: 'for (let i = 0; i < |; i++) {\n  \n}', qs: "document.querySelector('|')", ael: "addEventListener('|', () => {\n  \n});" }
};
const TAGS = /^(div|span|p|h[1-6]|ul|ol|li|button|section|nav|header|footer|main|form|label|table|tr|td|style)((?:[.#][\w-]+)*)$/;
let input;

function expand() {
  const pos = input.selectionStart;
  if (pos !== input.selectionEnd) return false;
  const before = input.value.slice(0, pos);
  const word = before.match(/[!\w.#-]*$/)[0];
  if (!word) return false;
  const lang = getLanguage(state.activeFile);
  const set = SNIPPETS[lang] || {};
  let out = Object.hasOwn(set, word) ? set[word] : null;
  const tag = lang === 'html' && !out && word.match(TAGS);
  if (tag) {
    const cls = [...tag[2].matchAll(/\.([\w-]+)/g)].map((m) => m[1]).join(' ');
    const id = tag[2].match(/#([\w-]+)/)?.[1];
    out = `<${tag[1]}${id ? ` id="${id}"` : ''}${cls ? ` class="${cls}"` : ''}>|</${tag[1]}>`;
  }
  if (!out) return false;
  const indent = before.slice(before.lastIndexOf('\n') + 1).match(/^\s*/)[0];
  out = out.replace(/\n/g, '\n' + indent);
  const caret = out.indexOf('|');
  replaceRange(pos - word.length, pos, out.replace('|', ''), caret);
  return true;
}

function format() {
  const fn = { html: window.html_beautify, css: window.css_beautify, js: window.js_beautify, json: window.js_beautify }[getLanguage(state.activeFile)];
  if (!fn) return;
  const out = fn(input.value, { indent_size: 2, preserve_newlines: true, max_preserve_newlines: 2 });
  if (out !== input.value) replaceRange(0, input.value.length, out);
}

const matches = () => {
  const q = $('#find-q').value.toLowerCase();
  const found = [];
  if (!q) return found;
  const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  for (const m of input.value.matchAll(re)) found.push([m.index, m.index + m[0].length]);
  return found;
};

function find(dir = 1) {
  const list = matches();
  if (!list.length) { $('#find-count').textContent = '0'; return; }
  let i = dir > 0 ? list.findIndex(([s]) => s >= input.selectionEnd) : list.findLastIndex(([, e]) => e <= input.selectionStart);
  if (i < 0) i = dir > 0 ? 0 : list.length - 1;
  input.focus();
  input.setSelectionRange(...list[i]);
  const line = input.value.slice(0, list[i][0]).split('\n').length - 1;
  input.scrollTop = line * parseFloat(getComputedStyle(input).lineHeight) - input.clientHeight / 2;
  $('#find-count').textContent = `${i + 1}/${list.length}`;
}

function replaceOne() {
  const hit = matches().find(([s, e]) => s === input.selectionStart && e === input.selectionEnd);
  if (hit) replaceRange(hit[0], hit[1], $('#find-r').value);
  find();
}

function replaceAll() {
  const list = matches();
  if (!list.length) return;
  let out = input.value;
  const r = $('#find-r').value;
  for (const [s, e] of list.reverse()) out = out.slice(0, s) + r + out.slice(e);
  replaceRange(0, input.value.length, out);
  $('#find-count').textContent = `${list.length} diganti`;
}

function prefs(change = {}) {
  let p = { theme: 'raspberry', size: 14 };
  try { Object.assign(p, JSON.parse(localStorage.getItem('cairn-prefs'))); } catch {}
  Object.assign(p, change);
  p.size = Math.min(24, Math.max(10, p.size));
  try { localStorage.setItem('cairn-prefs', JSON.stringify(p)); } catch {}
  document.documentElement.dataset.theme = p.theme;
  document.documentElement.style.setProperty('--code-size', p.size + 'px');
  const color = p.theme === 'milk' ? '#f7f5f2' : '#1e1f24';
  $('meta[name="theme-color"]').content = color;
  window.CairnNative?.postMessage(JSON.stringify({ type: 'theme', color, light: p.theme === 'milk' }));
  return p;
}

export function initExtras() {
  input = $('#code-input');
  prefs();
  $('#breadcrumbs').insertAdjacentHTML('afterend', `
    <div class="tool-row">
      <button data-act="undo" title="Undo">↶</button><button data-act="redo" title="Redo">↷</button>
      <button data-act="find">Cari</button><button data-act="format">Format</button>
    </div>
    <div id="find-bar" class="tool-row" hidden>
      <input id="find-q" placeholder="Cari"><input id="find-r" placeholder="Ganti dengan">
      <span id="find-count"></span>
      <button data-act="prev">↑</button><button data-act="next">↓</button>
      <button data-act="one">Ganti</button><button data-act="all">Semua</button><button data-act="close">×</button>
    </div>`);
  document.body.insertAdjacentHTML('beforeend', `
    <div id="settings" class="modal-backdrop hidden"><div class="settings-box glass-panel">
      <h3>Pengaturan</h3>
      <label>Tema <select id="theme-select"><option value="raspberry">Raspberry</option><option value="gray">Gray</option><option value="milk">Pure Milk</option></select></label>
      <label>Ukuran font <span><button data-size="-1">A−</button> <output id="size-out"></output> <button data-size="1">A+</button></span></label>
      <button data-close>Tutup</button>
    </div></div>`);
  $('#btn-run-preview').insertAdjacentHTML('beforebegin', '<button id="btn-settings" class="icon-btn lens-btn" title="Pengaturan">⚙</button>');
  const modal = $('#settings');
  $('#btn-settings').addEventListener('click', () => { $('#size-out').textContent = prefs().size; modal.classList.remove('hidden'); });
  modal.addEventListener('click', (e) => {
    if (e.target === modal || 'close' in e.target.dataset) modal.classList.add('hidden');
    if (e.target.dataset.size) $('#size-out').textContent = prefs({ size: prefs().size + Number(e.target.dataset.size) }).size;
  });
  const openFind = () => { $('#find-bar').hidden = false; $('#find-q').select(); };
  const closeFind = () => { $('#find-bar').hidden = true; input.focus(); };
  const acts = {
    undo: () => { input.focus(); document.execCommand('undo'); },
    redo: () => { input.focus(); document.execCommand('redo'); },
    find: openFind, close: closeFind, format,
    prev: () => find(-1), next: () => find(1), one: replaceOne, all: replaceAll
  };
  $('.editor-pane').addEventListener('click', (e) => acts[e.target.dataset.act]?.());
  $('#theme-select').value = prefs().theme;
  $('#theme-select').addEventListener('change', (e) => prefs({ theme: e.target.value }));
  $('#find-bar').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); find(e.shiftKey ? -1 : 1); }
    if (e.key === 'Escape') closeFind();
  });
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && (k === 'f' || k === 'h')) { e.preventDefault(); openFind(); }
    else if (e.shiftKey && e.altKey && e.code === 'KeyF') { e.preventDefault(); format(); }
    else if (k === 'tab' && !e.shiftKey && e.target === input && expand()) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  // Tombol Tab di bar HP juga memicu snippet
  $('#mobile-symbol-bar button').addEventListener('pointerdown', (e) => {
    if (expand()) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
}
