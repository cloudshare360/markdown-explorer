import { state } from '../common/state.js';
import { fetchFile, fetchChunk, putFile, rawUrl, loadState, saveState } from '../common/api.js';
import { extOf, isImage, isMarkdown, formatSize, escapeHtml, displayPathFor } from '../common/logic.js';
import { EXT_LANG, BINARY_EXT, CHUNK_SIZE } from '../common/constants.js';
import { el, setStatus, setPathInputValue } from '../common/utils.js';
import { createEditor } from './editor.js';
import { render, renderImage } from './preview.js';
import { openFile, openChunked, openImage, showBinaryMessage, loadMoreChunk, updateChunkStatus, saveUiState, save } from './files.js';
import { initTree, openDir } from './tree.js';
import { initSplitters } from './splitter.js';
import { resizePathInput } from './address.js';

declare const hljs: any;

let editorHandle: any = null;

export async function main(rootPath: string): Promise<void> {
  state.rootPath = rootPath;

  // wait for monaco to be ready
  await new Promise<void>((resolve) => {
    const check = () => {
      if ((window as any).monaco) return resolve();
      setTimeout(check, 50);
    };
    check();
  });

  // load persisted state
  try {
    const saved = await loadState();
    if (saved.file) state.current = saved.file;
    if (saved.expanded) state.loadedDirs = {};
    saved.expanded?.forEach((p: string) => { if (p) state.loadedDirs[p] = true; });
  } catch (e) {}

  // init tree
  initTree(rootPath);

  // init splitters
  initSplitters();

  // header wiring
  const pathInput = document.getElementById('path-input');
  const pathGo = document.getElementById('path-go');
  const btnUp = document.getElementById('btn-up');
  const saveBtn = document.getElementById('save');

  pathInput?.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') { ev.preventDefault(); goToPath(); }
  });
  pathInput?.addEventListener('input', resizePathInput);
  window.addEventListener('resize', resizePathInput);
  pathGo?.addEventListener('click', goToPath);

  const toolbarBtns = document.querySelectorAll('[data-cmd]');
  for (let i = 0; i < toolbarBtns.length; i++) {
    toolbarBtns[i].addEventListener('click', function (this: HTMLElement) {
      const cmd = this.getAttribute('data-cmd');
      if (!cmd) return;
      const sel = getSelectionText();
      const snippet = insertMarkdown(cmd, sel);
      if (editorHandle) {
        const pos = editorHandle.getPosition();
        editorHandle.executeEdits('', [{ range: pos.range, text: snippet }]);
        state.dirty = true;
        setStatus('Editing (unsaved)');
      }
    });
  }

  // create Monaco editor
  const editorContainer = document.getElementById('editor-container');
  if (!editorContainer) return;
  editorHandle = createEditor(editorContainer, '', '', false);
  (editorContainer as any)._monacoHandle = editorHandle;

  editorHandle.onDidChangeModelContent(() => {
    state.dirty = true;
    setStatus('Editing (unsaved)');
    if (state.renderTimer) clearTimeout(state.renderTimer);
    state.renderTimer = setTimeout(() => {
      const val = editorHandle.getValue();
      render(val, state.current || '');
    }, 150);
  });

  editorContainer.addEventListener('scroll', () => {
    const c = state.chunkedFile;
    if (!c || c.loading || c.eof) return;
    if (editorHandle.scrollTop + editorHandle.clientHeight >= editorHandle.scrollHeight - 200) {
      loadMoreChunk();
    }
  });

  saveBtn?.addEventListener('click', save);

  btnUp?.addEventListener('click', () => {
    const idx = state.curPath.lastIndexOf('/');
    if (idx <= 0) openDir('');
    else openDir(state.curPath.slice(0, idx));
  });

  document.addEventListener('keydown', (ev) => {
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 's') {
      ev.preventDefault();
      save();
    }
  });

  window.addEventListener('beforeunload', (e) => {
    if (state.dirty) { e.preventDefault(); e.returnValue = ''; }
  });

  // restore open file
  if (state.current) {
    openFile(state.current);
  }
}

function goToPath(): void {
  const pi = document.getElementById('path-input');
  if (!pi) return;
  const p = (pi as HTMLInputElement).value.trim();
  openFile(p);
}

function getSelectionText(): string {
  const sel = window.getSelection();
  return sel ? sel.toString() : '';
}

function insertMarkdown(cmd: string, sel: string): string {
  switch (cmd) {
    case 'bold': return '**' + sel + '**';
    case 'italic': return '*' + sel + '*';
    case 'strike': return '~~' + sel + '~~';
    case 'code': return '`' + sel + '`';
    case 'h1': return '# ' + sel;
    case 'h2': return '## ' + sel;
    case 'h3': return '### ' + sel;
    case 'ul': return '- ' + sel;
    case 'ol': return '1. ' + sel;
    case 'quote': return '> ' + sel;
    case 'codeblock': return '\'\'\'\n' + sel + '\n\'\'\'';
    case 'link': return '[' + sel + '](url)';
    case 'image': return '![' + sel + '](url)';
    case 'table': return '| col1 | col2 |\n| --- | --- |\n| ' + sel + '|';
    case 'hr': return '---';
    case 'undo': return sel;
    default: return sel;
  }
}

// entry: rootPath passed via data-root attribute on body or default to ''
(function () {
  const root = document.body.getAttribute('data-root') || '';
  main(root);
})();
