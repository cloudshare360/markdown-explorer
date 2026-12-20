export function initSplitters(): void {
  const left = document.getElementById('split-left');
  const right = document.getElementById('split-right');
  const tree = document.getElementById('tree');
  if (!left || !right || !tree) return;

  function setup(splitter: HTMLElement, target: HTMLElement, prop: 'width') {
    let startX = 0;
    let startVal = 0;
    let dragging = false;

    function onMove(e: MouseEvent) {
      if (!dragging) return;
      const dx = e.clientX - startX;
      let val = startVal + dx;
      if (val < 120) val = 120;
      target.style[prop] = val + 'px';
    }

    function onUp() {
      dragging = false;
      splitter.classList.remove('dragging');
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    }

    splitter.addEventListener('mousedown', (e) => {
      dragging = true;
      splitter.classList.add('dragging');
      startX = e.clientX;
      startVal = target.getBoundingClientRect()[prop === 'width' ? 'width' : 'height'];
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
      e.preventDefault();
    });

    splitter.addEventListener('dblclick', () => {
      target.style[prop] = '280px';
    });
  }

  setup(left, tree, 'width');
}
