export function initSplitter() {
  const splitter = document.getElementById('splitter');
  const previewPane = document.getElementById('preview-pane');
  const workspace = document.querySelector('.workspace');
  const previewFrame = document.getElementById('preview-frame');

  if (!splitter || !previewPane || !workspace) return;

  let isDragging = false;

  const startDrag = (e) => {
    if (window.innerWidth <= 768) return;
    isDragging = true;
    splitter.classList.add('dragging');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    if (previewFrame) {
      previewFrame.style.pointerEvents = 'none';
    }
    e.preventDefault();
  };

  const onDrag = (e) => {
    if (!isDragging) return;

    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const rect = workspace.getBoundingClientRect();
    const rightWidth = rect.right - clientX;
    const percent = (rightWidth / rect.width) * 100;
    const clamped = Math.max(20, Math.min(72, percent));

    previewPane.style.width = `${clamped.toFixed(1)}%`;
  };

  const stopDrag = () => {
    if (!isDragging) return;
    isDragging = false;
    splitter.classList.remove('dragging');
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    if (previewFrame) {
      previewFrame.style.pointerEvents = '';
    }
  };

  splitter.addEventListener('pointerdown', startDrag);
  window.addEventListener('pointermove', onDrag);
  window.addEventListener('pointerup', stopDrag);
  window.addEventListener('pointercancel', stopDrag);

  splitter.addEventListener('dblclick', () => {
    if (window.innerWidth <= 768) return;
    previewPane.style.width = '40%';
  });
}
