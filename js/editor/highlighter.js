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

export function replaceRange(start, end, text, caret = text.length) {
  if (!codeInput) return;
  codeInput.focus();
  codeInput.setSelectionRange(start, end);
  const ok = document.execCommand(text ? 'insertText' : 'delete', false, text);
  if (!ok) {
    codeInput.setRangeText(text, start, end, 'end');
    handleContentChange();
  }
  codeInput.setSelectionRange(start + caret, start + caret);
}

export function insertTextAtCursor(text) {
  if (codeInput) replaceRange(codeInput.selectionStart, codeInput.selectionEnd, text);
}

let frame = 0;
function handleContentChange() {
  if (!codeInput) return;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(syncHighlight);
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
    replaceRange(start, end, indent);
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
        replaceRange(start, end, insert, 1 + indent.length);
        return;
      }
    }

    replaceRange(start, end, '\n' + indent);
    return;
  }

  if (Object.values(AUTO_PAIRS).includes(e.key) && value[start] === e.key && start === end) {
    e.preventDefault();
    codeInput.selectionStart = codeInput.selectionEnd = start + 1;
    return;
  }

  if (AUTO_PAIRS[e.key] && start === end) {
    const close = AUTO_PAIRS[e.key];
    e.preventDefault();
    replaceRange(start, end, e.key + close, 1);
    return;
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
