import { state, getLanguage, updateFileContent } from '../state.js';
import { scheduleAutoSave } from '../core/storage.js';
import { highlightCode } from './syntax.js';

const AUTO_PAIRS = {
  '(': ')',
  '[': ']',
  '{': '}',
  '"': '"',
  "'": "'",
  '`': '`'
};

let codeInput = null;
let highlightEl = null;
let highlightLayer = null;
let lineNumbers = null;

function updateLineNumbers(text) {
  if (!lineNumbers) return;
  const count = text.split('\n').length;
  let nums = '';
  for (let i = 1; i <= count; i++) {
    nums += i + (i === count ? '' : '\n');
  }
  lineNumbers.textContent = nums;
}

export function syncHighlight() {
  if (!codeInput || !highlightEl) return;

  const value = codeInput.value;
  const lang = getLanguage(state.activeFile || '');
  const safeValue = value.endsWith('\n') ? value + ' ' : value;

  highlightEl.innerHTML = highlightCode(safeValue, lang);
  updateLineNumbers(value);
  syncScroll();
}

export function syncScroll() {
  if (!codeInput || !highlightLayer || !lineNumbers) return;
  highlightLayer.scrollTop = codeInput.scrollTop;
  highlightLayer.scrollLeft = codeInput.scrollLeft;
  lineNumbers.scrollTop = codeInput.scrollTop;
}

export function setEditorValue(content = '') {
  if (!codeInput) return;
  codeInput.value = content;
  syncHighlight();
}

export function insertTextAtCursor(text) {
  if (!codeInput) return;

  const start = codeInput.selectionStart;
  const end = codeInput.selectionEnd;
  const value = codeInput.value;

  codeInput.value = value.slice(0, start) + text + value.slice(end);
  const newPos = start + text.length;
  codeInput.selectionStart = newPos;
  codeInput.selectionEnd = newPos;
  codeInput.focus();

  handleContentChange();
}

function handleContentChange() {
  if (!codeInput) return;
  syncHighlight();
  if (state.activeFile) {
    updateFileContent(state.activeFile, codeInput.value);
    scheduleAutoSave();
  }
}

function handleKeyDown(e) {
  if (!codeInput) return;

  const start = codeInput.selectionStart;
  const end = codeInput.selectionEnd;
  const value = codeInput.value;

  if (e.key === 'Tab') {
    e.preventDefault();
    const indent = '  ';
    codeInput.value = value.slice(0, start) + indent + value.slice(end);
    codeInput.selectionStart = codeInput.selectionEnd = start + indent.length;
    handleContentChange();
    return;
  }

  if (e.key === 'Enter') {
    e.preventDefault();
    const lineStart = value.lastIndexOf('\n', start - 1) + 1;
    const currentLine = value.slice(lineStart, start);
    const indentMatch = currentLine.match(/^\s*/);
    let indent = indentMatch ? indentMatch[0] : '';

    const prevChar = value[start - 1];
    const nextChar = value[end];

    if (prevChar === '{' || prevChar === '(' || prevChar === '[') {
      indent += '  ';
      if (nextChar === '}' || nextChar === ')' || nextChar === ']') {
        const closingIndent = indentMatch ? indentMatch[0] : '';
        const insert = `\n${indent}\n${closingIndent}`;
        codeInput.value = value.slice(0, start) + insert + value.slice(end);
        codeInput.selectionStart = codeInput.selectionEnd = start + 1 + indent.length;
        handleContentChange();
        return;
      }
    }

    codeInput.value = value.slice(0, start) + '\n' + indent + value.slice(end);
    codeInput.selectionStart = codeInput.selectionEnd = start + 1 + indent.length;
    handleContentChange();
    return;
  }

  if (AUTO_PAIRS[e.key] && start === end) {
    const close = AUTO_PAIRS[e.key];
    e.preventDefault();
    codeInput.value = value.slice(0, start) + e.key + close + value.slice(end);
    codeInput.selectionStart = codeInput.selectionEnd = start + 1;
    handleContentChange();
    return;
  }

  if (Object.values(AUTO_PAIRS).includes(e.key) && value[start] === e.key && start === end) {
    e.preventDefault();
    codeInput.selectionStart = codeInput.selectionEnd = start + 1;
  }
}

export function initHighlighter() {
  codeInput = document.getElementById('code-input');
  highlightEl = document.getElementById('highlight-code');
  highlightLayer = document.getElementById('highlight-layer');
  lineNumbers = document.getElementById('line-numbers');

  if (!codeInput) return;

  codeInput.addEventListener('input', handleContentChange);
  codeInput.addEventListener('scroll', syncScroll);
  codeInput.addEventListener('keydown', handleKeyDown);
}
