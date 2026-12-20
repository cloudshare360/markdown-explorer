import { state } from '../common/state.js';
import { CHUNK_SIZE, BINARY_EXT } from '../common/constants.js';
import { extOf, isImage, formatSize } from '../common/logic.js';
import { displayPath, setStatus, setPathInputValue } from '../common/utils.js';
import { fetchFile, fetchChunk, putFile, rawUrl, saveState } from '../common/api.js';
import { markActive } from './tree.js';
import { render, renderImage } from './preview.js';

export function showBinaryMessage(path: string): void {
  state.chunkedFile = null;
  state.binaryFile = path;
  state.current = path;
  const editorContainer = document.getElementById('editor-container') as any;
  const editorValue = 'Binary file: ' + displayPath(path, state.rootPath) + '\n\nThis binary file cannot be displayed as text in the editor.';
  if (editorContainer._monacoHandle) editorContainer._monacoHandle.setValue(editorValue);
  if (editorContainer._monacoHandle) editorContainer._monacoHandle.setReadOnly(true);
  state.dirty = false;
  const slash = path.lastIndexOf('/');
  state.curPath = slash === -1 ? '' : path.slice(0, slash);
  setPathInputValue(displayPath(path, state.rootPath));
  setStatus('Binary file (not editable)');
  markActive(path);
  render(editorValue, path);
  saveUiState();
}

export function openFile(path: string): Promise<void> {
  if (isImage(path)) return openImage(path);
  if (BINARY_EXT[extOf(path)]) {
    showBinaryMessage(path);
    return Promise.resolve();
  }
  if (state.dirty && !confirm('Discard unsaved changes?')) return Promise.resolve();
  return fetchFile(path).then((data: any) => {
    if (data.error === 'File too large') return openChunked(path);
    if (data.binary) {
      showBinaryMessage(path);
      return;
    }
    if (data.error) { alert(data.error); return; }
    state.chunkedFile = null;
    state.binaryFile = null;
    state.current = data.path || path;
    const editorContainer = document.getElementById('editor-container') as any;
    if (editorContainer._monacoHandle) editorContainer._monacoHandle.setValue(data.content);
    if (editorContainer._monacoHandle) editorContainer._monacoHandle.setReadOnly(false);
    state.dirty = false;
    const cur = state.current!;
    const slash = cur ? cur.lastIndexOf('/') : -1;
    state.curPath = slash === -1 ? '' : cur.slice(0, slash);
    setPathInputValue(displayPath(state.current!, state.rootPath));
    setStatus('');
    markActive(path);
    render(data.content, state.current!);
    saveUiState();
  }).catch(() => { alert('Failed to open ' + path); });
}

export function updateChunkStatus(): void {
  const c = state.chunkedFile;
  if (!c) return;
  const editorContainer = document.getElementById('editor-container') as any;
  const loaded = editorContainer._monacoHandle ? editorContainer._monacoHandle.getValue().length : 0;
  setStatus('Large file (' + formatSize(c.size) + ') \u2014 read-only, loaded ' + formatSize(loaded) + (c.eof ? '' : ' (scroll for more)'));
}

export function loadMoreChunk(): void {
  const c = state.chunkedFile;
  if (!c || c.loading || c.eof) return;
  c.loading = true;
  fetchChunk(c.path, c.nextOffset, CHUNK_SIZE)
    .then((data: any) => {
      c.loading = false;
      if (data.error) { setStatus('Failed to load more: ' + data.error); return; }
      if (!state.chunkedFile || state.chunkedFile !== c || state.current !== c.path) return;
      const editorContainer = document.getElementById('editor-container') as any;
      const handle = editorContainer._monacoHandle;
      if (handle) {
        const cur = handle.getValue();
        handle.setValue(cur + (data.content || ''));
        handle.setScrollTop(handle.scrollTop);
      }
      c.nextOffset = data.nextOffset;
      c.size = data.size;
      c.eof = data.eof;
      updateChunkStatus();
      render(handle.getValue(), c.path);
    })
    .catch(() => { c.loading = false; setStatus('Failed to load more'); });
}

export function openChunked(path: string): Promise<void> {
  if (state.dirty && !confirm('Discard unsaved changes?')) return Promise.resolve();
  return fetchChunk(path, 0, CHUNK_SIZE).then((data: any) => {
    if (data.error) { alert(data.error); return; }
    state.binaryFile = null;
    state.current = data.path || path;
    state.chunkedFile = { path: state.current!, nextOffset: data.nextOffset, size: data.size, eof: data.eof, loading: false };
    const editorContainer = document.getElementById('editor-container') as any;
    const handle = editorContainer._monacoHandle;
    if (handle) {
      handle.setValue(data.content || '');
      handle.setReadOnly(true);
    }
    state.dirty = false;
    const cur = state.current!;
    const slash = cur ? cur.lastIndexOf('/') : -1;
    state.curPath = slash === -1 ? '' : cur.slice(0, slash);
    setPathInputValue(displayPath(state.current!, state.rootPath));
    markActive(path);
    updateChunkStatus();
    render(handle.getValue(), state.current!);
    saveUiState();
  }).catch(() => { alert('Failed to open ' + path); });
}

export function openImage(path: string): Promise<void> {
  if (state.dirty && !confirm('Discard unsaved changes?')) return Promise.resolve();
  return fetch(rawUrl(path), { method: 'HEAD' }).then((r: Response) => {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    state.chunkedFile = null;
    state.binaryFile = null;
    state.current = path;
    const editorContainer = document.getElementById('editor-container') as any;
    const handle = editorContainer._monacoHandle;
    if (handle) {
      handle.setValue('');
      handle.setReadOnly(true);
    }
    state.dirty = false;
    const slash = path.lastIndexOf('/');
    state.curPath = slash === -1 ? '' : path.slice(0, slash);
    setPathInputValue(displayPath(path, state.rootPath));
    setStatus('Image preview (read-only)');
    markActive(path);
    renderImage(path);
    saveUiState();
  }).catch(() => { alert('Failed to open ' + path); });
}

export function save(): void {
  if (!state.current || isImage(state.current) || state.chunkedFile || state.binaryFile) return;
  const editorContainer = document.getElementById('editor-container') as any;
  const content = editorContainer._monacoHandle ? editorContainer._monacoHandle.getValue() : '';
  putFile(state.current, content).then((data: any) => {
    if (data.error) { alert(data.error); return; }
    state.dirty = false;
    setStatus('Saved ' + new Date().toLocaleTimeString());
  }).catch(() => { alert('Failed to save'); });
}

export function saveUiState(): void {
  const expanded: string[] = [];
  const tree = document.getElementById('tree');
  if (tree) {
    for (const d of tree.querySelectorAll('details[open]')) {
      const s = d.querySelector('summary');
      if (s) expanded.push(s.getAttribute('title') || '');
    }
  }
  saveState({ file: state.current, expanded: expanded });
}
