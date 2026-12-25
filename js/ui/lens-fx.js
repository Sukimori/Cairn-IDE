const LENS_SELECTOR = '.lens-btn, .lens-card, .lens-pill';

function updateLensPosition(el, clientX, clientY) {
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  const x = ((clientX - rect.left) / rect.width) * 100;
  const y = ((clientY - rect.top) / rect.height) * 100;

  const clampedX = Math.max(0, Math.min(100, x));
  const clampedY = Math.max(0, Math.min(100, y));

  el.style.setProperty('--lens-x', `${clampedX.toFixed(1)}%`);
  el.style.setProperty('--lens-y', `${clampedY.toFixed(1)}%`);
}

function resetLensPosition(el) {
  el.style.setProperty('--lens-x', '50%');
  el.style.setProperty('--lens-y', '20%');
}

export function initLensFX() {
  let activeEl = null;
  let rafId = null;
  let lastX = 0;
  let lastY = 0;

  const flushUpdate = () => {
    rafId = null;
    if (activeEl) {
      updateLensPosition(activeEl, lastX, lastY);
    }
  };

  const handlePointerMove = (e) => {
    const target = e.target.closest(LENS_SELECTOR);
    if (!target) {
      if (activeEl) {
        resetLensPosition(activeEl);
        activeEl = null;
      }
      return;
    }

    if (activeEl && activeEl !== target) {
      resetLensPosition(activeEl);
    }

    activeEl = target;
    lastX = e.clientX;
    lastY = e.clientY;

    if (!rafId) {
      rafId = requestAnimationFrame(flushUpdate);
    }
  };

  const handlePointerDown = (e) => {
    const target = e.target.closest(LENS_SELECTOR);
    if (!target) return;
    activeEl = target;
    updateLensPosition(target, e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    if (activeEl) {
      const el = activeEl;
      setTimeout(() => resetLensPosition(el), 180);
    }
  };

  const handlePointerLeave = () => {
    if (activeEl) {
      resetLensPosition(activeEl);
      activeEl = null;
    }
  };

  document.addEventListener('pointermove', handlePointerMove, { passive: true });
  document.addEventListener('pointerdown', handlePointerDown, { passive: true });
  document.addEventListener('pointerup', handlePointerUp, { passive: true });
  document.addEventListener('pointercancel', handlePointerLeave, { passive: true });
  document.addEventListener('mouseleave', handlePointerLeave, { passive: true });
}
