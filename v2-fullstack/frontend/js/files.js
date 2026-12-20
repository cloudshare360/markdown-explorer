import { dom, state } from './state.js';
import { CHUNK_SIZE, BINARY_EXT } from './config.js';
import { extOf, isImage, formatSize } from './logic.js';
import { displayPath, setStatus } from './utils.js';
import { fetchFile, fetchChunk, putFile, rawUrl } from './api.js';
import { setCurrentDir, setPathInputValue } from './address.js';
import { markActive } from './tree.js';
import { render, renderImage } from './preview.js';
import { saveUiState } from './store.js';

export function showBinaryMessage(path) {
  state.chunkedFile = null;
  state.binaryFile = path;
  state.current = path;
  dom.editor.readOnly = true;
  dom.editor.value = 'Binary file: ' + displayPath(path) + '\n\nThis binary file cannot be displayed as text in the editor.';
  state.dirty = false;
  const slash = path.lastIndexOf('/');
  setCurrentDir(slash === -1 ? '' : path.slice(0, slash));
  setPathInputValue(displayPath(path));
  setStatus('Binary file (not editable)');
  markActive(path);
  render();
  dom.editor.scrollTop = 0;
  saveUiState();
}

export function openFile(path) {
  if (isImage(path)) return openImage(path);
  if (BINARY_EXT[extOf(path)]) {
    showBinaryMessage(path);
    return Promise.resolve();
  }
  if (state.dirty && !confirm('Discard unsaved changes?')) return Promise.resolve();
  return fetchFile(path).then(function (data) {
    if (data.error === 'File too large') return openChunked(path);
    if (data.binary) {
      showBinaryMessage(path);
      return;
    }
    if (data.error) { alert(data.error); return; }
    state.chunkedFile = null;
    state.binaryFile = null;
    state.current = data.path || path;
    dom.editor.readOnly = false;
    dom.editor.value = data.content;
    state.dirty = false;
    const slash = state.current.lastIndexOf('/');
    setCurrentDir(slash === -1 ? '' : state.current.slice(0, slash));
    setPathInputValue(displayPath(state.current));
    setStatus('');
    markActive(path);
    render();
    dom.editor.scrollTop = 0;
    saveUiState();
  }).catch(function () { alert('Failed to open ' + path); });
}

export function updateChunkStatus() {
  const c = state.chunkedFile;
  if (!c) return;
  setStatus('Large file (' + formatSize(c.size) + ') \u2014 read-only, loaded ' + formatSize(dom.editor.value.length) + (c.eof ? '' : ' (scroll for more)'));
}

export function loadMoreChunk() {
  const c = state.chunkedFile;
  if (!c || c.loading || c.eof) return;
  c.loading = true;
  fetchChunk(c.path, c.nextOffset, CHUNK_SIZE)
    .then(function (data) {
      c.loading = false;
      if (data.error) { setStatus('Failed to load more: ' + data.error); return; }
      if (!state.chunkedFile || state.chunkedFile !== c || state.current !== c.path) return;
      const top = dom.editor.scrollTop;
      dom.editor.value += data.content || '';
      dom.editor.scrollTop = top;
      c.nextOffset = data.nextOffset;
      c.size = data.size;
      c.eof = data.eof;
      updateChunkStatus();
      render();
    })
    .catch(function () { c.loading = false; setStatus('Failed to load more'); });
}

export function openChunked(path) {
  if (state.dirty && !confirm('Discard unsaved changes?')) return Promise.resolve();
  return fetchChunk(path, 0, CHUNK_SIZE).then(function (data) {
    if (data.error) { alert(data.error); return; }
    state.binaryFile = null;
    state.current = data.path || path;
    state.chunkedFile = { path: state.current, nextOffset: data.nextOffset, size: data.size, eof: data.eof, loading: false };
    dom.editor.readOnly = true;
    dom.editor.value = data.content || '';
    state.dirty = false;
    const slash = state.current.lastIndexOf('/');
    setCurrentDir(slash === -1 ? '' : state.current.slice(0, slash));
    setPathInputValue(displayPath(state.current));
    markActive(path);
    updateChunkStatus();
    render();
    dom.editor.scrollTop = 0;
    saveUiState();
  }).catch(function () { alert('Failed to open ' + path); });
}

export function openImage(path) {
  if (state.dirty && !confirm('Discard unsaved changes?')) return Promise.resolve();
  return fetch(rawUrl(path), { method: 'HEAD' }).then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    state.chunkedFile = null;
    state.binaryFile = null;
    state.current = path;
    dom.editor.readOnly = true;
    dom.editor.value = '';
    state.dirty = false;
    const slash = path.lastIndexOf('/');
    setCurrentDir(slash === -1 ? '' : path.slice(0, slash));
    setPathInputValue(displayPath(path));
    setStatus('Image preview (read-only)');
    markActive(path);
    renderImage(path);
    saveUiState();
  }).catch(function () { alert('Failed to open ' + path); });
}

export function save() {
  if (!state.current || isImage(state.current) || state.chunkedFile || state.binaryFile) return;
  putFile(state.current, dom.editor.value).then(function (data) {
    if (data.error) { alert(data.error); return; }
    state.dirty = false;
    setStatus('Saved ' + new Date().toLocaleTimeString());
  }).catch(function () { alert('Failed to save'); });
}
