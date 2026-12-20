import { dom, state } from './state.js';
import { setStatus } from './utils.js';
import { resizePathInput } from './address.js';
import { goToPath } from './navigation.js';
import { insertMarkdownAtCursor } from './toolbar.js';
import { save, loadMoreChunk } from './files.js';
import { render } from './preview.js';
import { openDir, initTree } from './tree.js';
import { initSplitters } from './splitters.js';

dom.pathInput.addEventListener('keydown', function (ev) {
  if (ev.key === 'Enter') {
    ev.preventDefault();
    goToPath();
  }
});
dom.pathInput.addEventListener('input', resizePathInput);
window.addEventListener('resize', resizePathInput);

const pathGoBtn = document.getElementById('path-go');
pathGoBtn.addEventListener('click', function () { goToPath(); });

const toolbarBtns = document.querySelectorAll('[data-cmd]');
for (let i = 0; i < toolbarBtns.length; i++) {
  toolbarBtns[i].addEventListener('click', function () {
    const cmd = this.getAttribute('data-cmd');
    insertMarkdownAtCursor(cmd);
  });
}

dom.editor.addEventListener('input', function () {
  state.dirty = true;
  setStatus('Editing (unsaved)');
  clearTimeout(state.renderTimer);
  state.renderTimer = setTimeout(render, 150);
});

dom.editor.addEventListener('scroll', function () {
  const c = state.chunkedFile;
  if (!c || c.loading || c.eof) return;
  if (dom.editor.scrollTop + dom.editor.clientHeight >= dom.editor.scrollHeight - 200) loadMoreChunk();
});

dom.saveBtn.addEventListener('click', save);

dom.btnUp.addEventListener('click', function () {
  const idx = state.curPath.lastIndexOf('/');
  if (idx <= 0) openDir('');
  else openDir(state.curPath.slice(0, idx));
});

document.addEventListener('keydown', function (ev) {
  if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 's') {
    ev.preventDefault();
    save();
  }
});

window.addEventListener('beforeunload', function (e) {
  if (state.dirty) { e.preventDefault(); e.returnValue = ''; }
});

initSplitters();
initTree();
