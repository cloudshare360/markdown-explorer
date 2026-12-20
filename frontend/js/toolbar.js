import { dom, state } from './state.js';
import { isImage, snippetFor } from './logic.js';
import { setStatus } from './utils.js';
import { render } from './preview.js';

export function insertMarkdownAtCursor(cmd) {
  if (!state.current || isImage(state.current) || state.chunkedFile || state.binaryFile) return;
  const selStart = dom.editor.selectionStart;
  const selEnd = dom.editor.selectionEnd;
  const selected = dom.editor.value.substring(selStart, selEnd);
  const snippet = snippetFor(cmd, selected);
  dom.editor.value = dom.editor.value.substring(0, selStart) + snippet + dom.editor.value.substring(selEnd);
  const pos = selStart + snippet.length;
  dom.editor.selectionStart = pos;
  dom.editor.selectionEnd = pos;
  dom.editor.focus();
  state.dirty = true;
  setStatus('Editing (unsaved)');
  clearTimeout(state.renderTimer);
  state.renderTimer = setTimeout(render, 150);
}
