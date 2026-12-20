import { dom } from './state.js';
import { saveUiState } from './store.js';

export function setRightPaneWidth(w) {
  if (!dom.rightPane || !dom.rightPane.style) return;
  dom.rightPane.style.flex = '0 0 auto';
  dom.rightPane.style.width = w + 'px';
}

export function initSplitters() {
  const splitLeft = document.getElementById('split-left');
  const splitRight = document.getElementById('split-right');
  if (!splitLeft || !splitRight || !dom.rightPane) return;
  const mainEl = splitLeft.parentNode;
  const MIN = 120;
  const SPLIT = 12;

  splitLeft.addEventListener('pointerdown', function (ev) {
    ev.preventDefault();
    const startX = ev.clientX;
    const startW = dom.tree.getBoundingClientRect().width;
    const maxW = mainEl.clientWidth - dom.rightPane.getBoundingClientRect().width - SPLIT - MIN;
    splitLeft.classList.add('dragging');
    try { splitLeft.setPointerCapture(ev.pointerId); } catch (e) {}
    function move(e2) {
      const w = Math.max(MIN, Math.min(maxW, startW + (e2.clientX - startX), mainEl.clientWidth - SPLIT - MIN));
      dom.tree.style.width = w + 'px';
    }
    function up() {
      splitLeft.classList.remove('dragging');
      splitLeft.removeEventListener('pointermove', move);
      splitLeft.removeEventListener('pointerup', up);
      saveUiState();
    }
    splitLeft.addEventListener('pointermove', move);
    splitLeft.addEventListener('pointerup', up);
  });

  splitRight.addEventListener('pointerdown', function (ev) {
    ev.preventDefault();
    const startX = ev.clientX;
    const startW = dom.rightPane.getBoundingClientRect().width;
    const maxW = mainEl.clientWidth - dom.tree.getBoundingClientRect().width - SPLIT - MIN;
    splitRight.classList.add('dragging');
    try { splitRight.setPointerCapture(ev.pointerId); } catch (e) {}
    function move(e2) {
      const w = Math.max(MIN, Math.min(maxW, startW - (e2.clientX - startX)));
      setRightPaneWidth(w);
    }
    function up() {
      splitRight.classList.remove('dragging');
      splitRight.removeEventListener('pointermove', move);
      splitRight.removeEventListener('pointerup', up);
      saveUiState();
    }
    splitRight.addEventListener('pointermove', move);
    splitRight.addEventListener('pointerup', up);
  });

  splitLeft.addEventListener('dblclick', function () {
    dom.tree.style.width = '280px';
    saveUiState();
  });
  splitRight.addEventListener('dblclick', function () {
    if (dom.rightPane.style) {
      dom.rightPane.style.flex = '1 1 0';
      dom.rightPane.style.width = '';
    }
    saveUiState();
  });
}
