import { insertTextAtCursor } from '../editor/highlighter.js';

export function initMobileBar() {
  const bar = document.getElementById('mobile-symbol-bar');
  if (!bar) return;

  const buttons = bar.querySelectorAll('button[data-insert]');

  buttons.forEach((btn) => {
    const insertValue = btn.getAttribute('data-insert');
    if (insertValue === null) return;

    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      insertTextAtCursor(insertValue);
    });
  });

  if (window.visualViewport) {
    const adjustPosition = () => {
      if (window.innerWidth > 768) {
        bar.style.bottom = '';
        return;
      }

      const vv = window.visualViewport;
      const offset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      bar.style.bottom = offset > 0
        ? `${offset + 8}px`
        : 'calc(8px + env(safe-area-inset-bottom))';
    };

    window.visualViewport.addEventListener('resize', adjustPosition);
    window.visualViewport.addEventListener('scroll', adjustPosition);
  }
}
