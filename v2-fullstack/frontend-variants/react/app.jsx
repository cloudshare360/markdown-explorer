/* Markdown Explorer — React frontend variant
   Implements docs/URL-DESIGN.md API contract.
   CDN React + @babel/standalone JSX, no build step. */

const { useState, useEffect, useRef, useCallback } = React;

const API_BASE = (typeof window !== 'undefined' && window.API_BASE) || 'http://localhost:8088';
const CHUNK_SIZE = 65536;
const MAX_READ = 2 * 1024 * 1024;

const FOLDER_CLOSED = '\uD83D\uDCC1';
const FOLDER_OPEN = '\uD83D\uDCC2';
const FILE_ICON = '\uD83D\uDCC4';

const EXT_LANG = {
  tf: 'hcl', hcl: 'hcl', json: 'json', yml: 'yaml', yaml: 'yaml', sh: 'bash',
  js: 'javascript', py: 'python', html: 'xml', xml: 'xml', css: 'css'
};

const BINARY_EXT = {
  pdf: 1, doc: 1, docx: 1, xlsx: 1, pptx: 1, xls: 1, ppt: 1, zip: 1, tar: 1, gz: 1, tgz: 1,
  bz2: 1, xz: 1, '7z': 1, rar: 1, jar: 1, war: 1, dmg: 1, iso: 1, exe: 1, dll: 1, so: 1,
  dylib: 1, bin: 1, o: 1, a: 1, class: 1, png: 1, jpg: 1, jpeg: 1, gif: 1, svg: 1, bmp: 1,
  webp: 1, ico: 1, tif: 1, tiff: 1, psd: 1, mp3: 1, mp4: 1, mov: 1, avi: 1, wav: 1, ttf: 1,
  otf: 1, woff: 1, woff2: 1, eot: 1, sqlite: 1, pkg: 1, img: 1, msi: 1, deb: 1, rpm: 1,
  apk: 1, vmdk: 1, vdi: 1, ova: 1, qcow2: 1, wasm: 1, pyc: 1, epub: 1, mobi: 1
};

const IMG_RE = /\.(png|jpe?g|gif|svg|bmp|webp|ico|avif)$/i;
const MD_RE = /\.(md|markdown|mdown)$/i;

function extOf(name) {
  const m = /\.([a-z0-9]+)$/i.exec(name || '');
  return m ? m[1].toLowerCase() : '';
}

function isMarkdown(p) { return MD_RE.test(p || ''); }
function isImage(p) { return IMG_RE.test(p || ''); }
function isBinaryExt(p) { return Boolean(BINARY_EXT[extOf(p)]); }
function escapeHtml(s) {
  return s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
}
function normalizeRel(p) {
  const parts = (p || '').split('/');
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    if (!parts[i] || parts[i] === '.') continue;
    if (parts[i] === '..') { if (out.length) out.pop(); continue; }
    out.push(parts[i]);
  }
  return out.join('/');
}
function formatSize(n) {
  if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
  if (n >= 1024) return Math.round(n / 1024) + ' KB';
  return n + ' B';
}
function displayPath(rel, rootPath) {
  const base = (rootPath || '').replace(/\/+$/, '');
  return rel ? base + '/' + rel : (base || '/');
}

// ---------- API ----------
async function fetchTree(path) {
  const url = API_BASE + '/api/tree' + (path ? '?path=' + encodeURIComponent(path) : '');
  const r = await fetch(url);
  return r.json();
}
async function fetchFile(path) {
  const r = await fetch(API_BASE + '/api/file?path=' + encodeURIComponent(path));
  return r.json();
}
async function fetchChunk(path, offset, limit) {
  const r = await fetch(API_BASE + '/api/file?path=' + encodeURIComponent(path) + '&offset=' + offset + '&limit=' + limit);
  return r.json();
}
async function putFile(path, content) {
  const r = await fetch(API_BASE + '/api/file?path=' + encodeURIComponent(path), {
    method: 'PUT', headers: { 'Content-Type': 'text/plain' }, body: content
  });
  return r.json();
}
function rawUrl(path) {
  return API_BASE + '/api/raw?path=' + encodeURIComponent(path);
}
async function loadState() {
  const r = await fetch(API_BASE + '/api/state');
  return r.json();
}
async function saveState(stateObj) {
  const r = await fetch(API_BASE + '/api/state', {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(stateObj)
  });
  return r.json();
}

// ---------- Components ----------
function CmdButton({ cmd, sel, editorRef, setDirty, setStatus }) {
  const insert = (cmd, sel) => {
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
  };
  const handleClick = () => {
    const sel = window.getSelection() ? window.getSelection().toString() : '';
    const snippet = insert(cmd, sel);
    const el = editorRef.current;
    if (el && typeof el.setRangeText === 'function') {
      const start = el.selectionStart, end = el.selectionEnd;
      el.setRangeText(snippet, start, end, 'end');
      el.focus();
    }
    setDirty(true);
    setStatus('Editing (unsaved)');
  };
  return React.createElement('button', { 'data-cmd': cmd, title: cmd, onClick: handleClick, className: 'toolbar-btn' }, cmd === 'undo' ? '\u21BA' : cmd === 'bold' ? 'B' : cmd === 'italic' ? 'I' : cmd === 'strike' ? 'S' : cmd === 'code' ? '<>' : cmd === 'h1' ? 'H1' : cmd === 'h2' ? 'H2' : cmd === 'h3' ? 'H3' : cmd === 'ul' ? '\u2022 List' : cmd === 'ol' ? '1. List' : cmd === 'quote' ? '\u300E' : cmd === 'codeblock' ? 'Code block' : cmd === 'link' ? '\u2709' : cmd === 'image' ? '\u2709\uFE0F' : cmd === 'table' ? 'Table' : cmd === 'hr' ? '\u2500\u2500\u2500' : cmd);
}

function CrumbNav({ curPath, onNavigate }) {
  const segments = curPath ? curPath.split('/') : [];
  const crumbs = [];
  let acc = '';
  for (let i = 0; i < segments.length; i++) {
    acc = acc ? acc + '/' + segments[i] : segments[i];
    crumbs.push(acc);
  }
  const parts = [];
  parts.push(React.createElement('span', { key: 'root', className: 'crumb-seg', onClick: () => onNavigate('') }, '\u22EE'));
  crumbs.forEach((c, i) => {
    parts.push(React.createElement('span', { key: i, className: 'crumb-arrow', style: { margin: '0 2px' } }, '\u2192'));
    parts.push(React.createElement('span', { key: 'c' + i, className: 'crumb-seg' + (i === crumbs.length - 1 ? ' active' : ''), onClick: () => onNavigate(c) }, c));
  });
  return React.createElement('div', { className: 'crumb-nav', id: 'crumb-nav' }, parts);
}

function TreeItem({ item, loaded, loadedDirs, openFile, openDir, setLoaded, setCurPath, current, setLoadedDirs }) {
  const expanded = !!loadedDirs[item.path];
  const icon = item.type === 'dir' ? (expanded ? FOLDER_OPEN : FOLDER_CLOSED) : FILE_ICON;
  const cls = item.type === 'file' ? 'file' + (current === item.path ? ' active' : '') : '';
  const onClickDir = () => {
    if (!expanded) {
      setLoadedDirs({ ...loadedDirs, [item.path]: true });
      if (!loaded[item.path]) {
        fetchTree(item.path).then(data => {
          setLoaded(prev => ({ ...prev, [item.path]: data.children }));
          openDir(item.path, data.children);
        }).catch(() => {});
      } else {
        openDir(item.path);
      }
    } else {
      setLoadedDirs({ ...loadedDirs, [item.path]: false });
    }
  };
  const onClickFile = () => { openFile(item.path); };
  const children = (loaded[item.path] || []).map(child =>
    React.createElement(TreeItem, { key: child.path, item: child, loaded: loaded, loadedDirs: loadedDirs, openFile: openFile, openDir: openDir, setLoaded: setLoaded, setCurPath: setCurPath, current: current, setLoadedDirs: setLoadedDirs })
  );
  if (item.type === 'dir') {
    return React.createElement('details', { key: item.path, open: expanded, onClick: onClickDir },
      React.createElement('summary', null,
        React.createElement('span', { className: 'icon' }, icon),
        React.createElement('span', null, item.name)
      ),
      React.createElement('div', { className: 'indent' }, children)
    );
  }
  return React.createElement('div', { className: cls, title: item.path, onClick: onClickFile },
    React.createElement('span', { className: 'icon' }, icon),
    React.createElement('span', { className: 'name' }, item.name)
  );
}

function Tree({ path, loaded, loadedDirs, openFile, openDir, setLoaded, setCurPath, current, setLoadedDirs }) {
  return React.createElement(TreeItem, {
    item: { type: 'dir', name: path || '/', path: path || '' },
    loaded, loadedDirs, openFile, openDir, setLoaded, setCurPath, current, setLoadedDirs
  });
}

function Editor({ value, readOnly, dirty, onChange, onSave, editorRef }) {
  const handleInput = (e) => { onChange(e.target.value); };
  const handleKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
      e.preventDefault(); onSave();
    }
  };
  return React.createElement('textarea', {
    id: 'editor', ref: editorRef, value: value, readOnly: readOnly,
    onInput: handleInput, onKeyDown: handleKeyDown,
    spellCheck: false, placeholder: 'Select a file from the left pane\u2026'
  });
}

function Preview({ current, content, chunkedFile, binaryFile, isImageFile, isBinaryFile }) {
  const [drawioDone, setDrawioDone] = useState(false);

  useEffect(() => {
    if (!current) return;
    if (isImageFile) return;
    if (isBinaryFile) return;
    const el = document.getElementById('preview');
    if (!el) return;
    el.innerHTML = '';
    if (chunkedFile) {
      el.textContent = content;
      return;
    }
    const md = marked.parse(content || '');
    const tmp = document.createElement('div');
    tmp.innerHTML = md;
    // mermaid
    tmp.querySelectorAll('pre code.language-mermaid').forEach(block => {
      const div = document.createElement('div');
      div.className = 'mermaid';
      div.textContent = block.textContent;
      block.parentNode.replaceChild(div, block);
    });
    // draw.io
    tmp.querySelectorAll('pre code.language-drawio, pre code.language-drawio-svg').forEach(block => {
      const div = document.createElement('div');
      div.className = 'mxgraph';
      div.textContent = block.textContent;
      block.parentNode.replaceChild(div, block);
    });
    el.appendChild(tmp);
    // mermaid render
    (async () => {
      try {
        mermaid.initialize({ startOnLoad: false });
        await mermaid.run();
      } catch (e) { console.error('mermaid render failed', e); }
    })();
    // draw.io render
    if (typeof drawio !== 'undefined' && drawio.GraphViewer && !drawioDone) {
      setDrawioDone(true);
      try { drawio.GraphViewer.processElements(tmp.querySelectorAll('.mxgraph')); } catch (e) {}
    }
    // hljs (skip for chunked)
    if (!chunkedFile && window.hljs) {
      tmp.querySelectorAll('pre code').forEach(block => {
        if (!block.classList.contains('language-mermaid') && !block.classList.contains('language-drawio') && !block.classList.contains('language-drawio-svg')) {
          try { hljs.highlightElement(block); } catch (e) {}
        }
      });
    }
  }, [current, content, chunkedFile, isImageFile, isBinaryFile, drawioDone]);

  if (isBinaryFile) return React.createElement('div', { className: 'binary-note' }, 'Binary file \u2014 read-only (not editable)');
  if (isImageFile) return React.createElement('img', { className: 'image-preview', src: rawUrl(current), alt: current });
  if (!current) return React.createElement('div', { className: 'empty-note' }, 'Select a file to preview');
  return null;
}

function AddressBar({ current, rootPath, curPath, onGo }) {
  const inputRef = useRef();
  const [resizeQueued, setResizeQueued] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const handleKeyDown = (e) => { if (e.key === 'Enter') { e.preventDefault(); onGo(inputRef.current.value.trim()); } };
  const handleInput = (e) => { setInputValue(e.target.value); setResizeQueued(true); };
  const handleGo = () => { onGo(inputRef.current.value.trim()); };
    useEffect(() => {
      if (inputRef.current) inputRef.current.value = displayPath(current || curPath, rootPath);
    }, [current, curPath, rootPath]);
  useEffect(() => {
    if (!resizeQueued) return;
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = (el.scrollHeight + 2) + 'px';
    setResizeQueued(false);
  }, [resizeQueued]);
  return React.createElement('div', { style: { display: 'flex', gap: 5, alignItems: 'center' } },
    React.createElement('textarea', {
      id: 'path-input', ref: inputRef, defaultValue: displayPath(current || curPath, rootPath), rows: 1, spellCheck: false,
      placeholder: 'Paste path\u2026', title: 'Navigate to a path',
      onKeyDown: handleKeyDown, onInput: handleInput
    }),
    React.createElement('button', { id: 'path-go', title: 'Go', onClick: handleGo }, 'Go')
  );
}

function Splitter({ id, onDrag }) {
  const dragging = useRef(false);
  const startX = useRef(0);
  const startWidth = useRef(0);
  const onMouseDown = (e) => {
    dragging.current = true; startX.current = e.clientX; startWidth.current = e.target.parentElement.querySelector('#tree').offsetWidth;
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    e.target.classList.add('dragging');
  };
  const onMouseMove = (e) => { if (!dragging.current) return; onDrag(startWidth.current + (e.clientX - startX.current)); };
  const onMouseUp = () => { dragging.current = false; document.removeEventListener('mousemove', onMouseMove); document.removeEventListener('mouseup', onMouseUp); document.querySelectorAll('.splitter').forEach(s => s.classList.remove('dragging')); };
  return React.createElement('div', { id, className: 'splitter', title: 'Drag to resize (double-click to reset)', onMouseDown: onMouseDown, onDoubleClick: () => onDrag(280) });
}

// ---------- App ----------
function App() {
  const [rootPath, setRootPath] = useState('');
  const [current, setCurrent] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [chunkedFile, setChunkedFile] = useState(null);
  const [binaryFile, setBinaryFile] = useState(null);
  const [loaded, setLoaded] = useState({});
  const [loadedDirs, setLoadedDirs] = useState({});
  const [curPath, setCurPath] = useState('');
  const [treeChildren, setTreeChildren] = useState([]);
  const [editorValue, setEditorValue] = useState('');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState('');
  const editorRef = useRef(null);
  const renderTimerRef = useRef(null);
  const treeWidthRef = useRef(280);
  const rightWidthRef = useRef(1014);

  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  useEffect(() => {
    loadState().then(saved => {
      if (saved.file) {
        setCurrent(saved.file);
        openFile(saved.file);
      }
      if (saved.expanded) {
        const ld = {};
        saved.expanded.forEach(p => { if (p) ld[p] = true; });
        setLoadedDirs(ld);
      }
      // load root tree so files are visible immediately
      fetchTree('').then(data => {
        setLoaded({ ...loaded, '': data.children });
        setLoadedDirs({ ...loadedDirs, '': true });
        // auto-open the first markdown file when no file was restored
        if (!saved.file) {
          const kids = data.children || [];
          let pick = null;
          for (const k of kids) {
            if (k.type === 'file') {
              if (isImage(k.path) || isBinaryExt(k.path)) continue;
              if (isMarkdown(k.path)) { pick = k.path; break; }
              if (!pick) pick = k.path;
            }
          }
          if (pick) openFile(pick);
        }
      }).catch(() => {});
      if (saved.treeWidth) treeWidthRef.current = saved.treeWidth;
      if (saved.rightWidth) rightWidthRef.current = saved.rightWidth;
    }).catch(() => {});
    const beforeUnload = (e) => { if (dirtyRef.current) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', beforeUnload);
    const onKey = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveFile(); } };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('beforeunload', beforeUnload); window.removeEventListener('keydown', onKey); };
  }, []);

  const openFile = async (path) => {
    if (dirty && !confirm('Discard unsaved changes?')) return;
    setBinaryFile(null);
    setChunkedFile(null);
    // root navigation
    if (!path || path === '/') {
      setCurPath('');
      setCurrent(null);
      fetchTree('').then(data => {
        setLoaded({ ...loaded, '': data.children });
        setLoadedDirs({ ...loadedDirs, '': true });
        const kids = data.children || [];
        let pick = null;
        for (const k of kids) {
          if (k.type === 'file') {
            if (isImage(k.path) || isBinaryExt(k.path)) continue;
            if (isMarkdown(k.path)) { pick = k.path; break; }
            if (!pick) pick = k.path;
          }
        }
        if (pick) openFile(pick);
      }).catch(() => {});
      saveUiState();
      return;
    }
    // client-side prechecks (image renders in preview; binary shows read-only message)
    if (isImage(path)) { openImage(path); return; }
    if (isBinaryExt(path)) { showBinaryMessage(path); return; }
    try {
      const data = await fetchFile(path);
      if (data.error) {
        setStatus('Not found: ' + path);
        setCurrent(path);
        setCurPath(normalizeRel(path).split('/').slice(0, -1).join('/'));
        setContent(''); setEditorValue(''); setDirty(false);
        saveUiState();
        return;
      }
      setCurrent(data.path || path);
      setCurPath(data.path ? normalizeRel(data.path).split('/').slice(0, -1).join('/') : '');
      if (data.error && data.binary) { setBinaryFile(data.path || path); setContent(''); setEditorValue(''); setDirty(false); return; }
      if (data.error && data.error === 'File too large') {
        setChunkedFile({ path: data.path || path, nextOffset: 0, size: data.size, eof: false, loading: false });
        const first = await fetchChunk(data.path || path, 0, CHUNK_SIZE);
        setChunkedFile({ path: data.path || path, nextOffset: first.nextOffset, size: first.size, eof: first.eof, loading: false });
        setContent(first.content || '');
        setEditorValue(first.content || '');
        setDirty(false);
        return;
      }
      setContent(data.content || '');
      setEditorValue(data.content || '');
      setDirty(false);
    } catch (e) { alert('Failed to open ' + path); }
    saveUiState();
  };

  const openImage = (path) => {
    setCurrent(path);
    setCurPath(normalizeRel(path).split('/').slice(0, -1).join('/'));
    setContent('');
    setEditorValue('');
    setDirty(false);
    setStatus('Image: ' + path);
    saveUiState();
  };

  const showBinaryMessage = (path) => {
    setBinaryFile(path);
    const msg = 'Binary file: ' + path + '\n';
    setContent(msg);
    setEditorValue(msg);
    setDirty(false);
    setStatus('Binary file: ' + path);
    saveUiState();
  };

  const openDir = (path, children) => {
    setCurPath(path);
    setCurrent(null);
    setLoadedDirs(prev => (path ? { ...prev, [path]: true } : prev));
    if (children) setLoaded(prev => ({ ...prev, [path]: children }));
    saveUiState();
  };

  const loadMoreChunk = async () => {
    const c = chunkedFile;
    if (!c || c.loading || c.eof) return;
    setChunkedFile({ ...c, loading: true });
    try {
      const data = await fetchChunk(c.path, c.nextOffset, CHUNK_SIZE);
      setChunkedFile({ ...c, loading: false, nextOffset: data.nextOffset, size: data.size, eof: data.eof });
      const next = (content || '') + (data.content || '');
      setContent(next);
      setEditorValue(next);
    } catch (e) { setChunkedFile({ ...c, loading: false }); }
  };

  const saveFile = async () => {
    if (!current) return;
    try {
      await putFile(current, editorValue);
      setDirty(false);
      setStatus('Saved ' + new Date().toLocaleTimeString());
      saveUiState();
    } catch (e) { alert('Failed to save ' + current); }
  };

  const saveUiState = () => {
    saveState({ file: current, expanded: Object.keys(loadedDirs), treeWidth: treeWidthRef.current, rightWidth: rightWidthRef.current }).catch(() => {});
  };

  const handleEditorChange = (val) => {
    setEditorValue(val);
    setDirty(true);
    setStatus('Editing (unsaved)');
    if (renderTimerRef.current) clearTimeout(renderTimerRef.current);
    renderTimerRef.current = setTimeout(() => { /* preview re-renders via content state */ }, 150);
  };

  const isImageFile = current && isImage(current);
  const isBinaryFile = Boolean(binaryFile || (current && isBinaryExt(current) && !isImage(current)));

  return React.createElement('div', null,
    React.createElement('header', null,
      React.createElement('span', { className: 'title' }, '\uD83D\uDCCD Markdown Explorer (React)'),
      React.createElement('button', { id: 'btn-up', title: 'Go up one level', onClick: () => { const idx = curPath.lastIndexOf('/'); if (idx <= 0) openDir(''); else openDir(curPath.slice(0, idx)); } }, '\u2190'),
      React.createElement(AddressBar, { current: current || '', rootPath: rootPath, curPath: curPath, onGo: (p) => openFile(p) }),
      React.createElement('div', { id: 'crumb-nav' }),
      React.createElement('span', { className: 'status', id: 'status' }, status),
      React.createElement('button', { id: 'save', title: 'Save (Ctrl/Cmd+S)', onClick: saveFile }, '\uD83D\uDCBE Save')
    ),
    React.createElement('main', null,
      React.createElement('nav', { id: 'tree' },
        React.createElement('div', { className: 'root-label' }, React.createElement('span', { className: 'icon' }, FOLDER_CLOSED), rootPath || '/'),
        React.createElement(Tree, { path: curPath, loaded: loaded, loadedDirs: loadedDirs, openFile: openFile, openDir: openDir, setLoaded: setLoaded, setCurPath: setCurPath, current: current || '', setLoadedDirs: setLoadedDirs })
      ),
      React.createElement(Splitter, { id: 'split-left', onDrag: (w) => { treeWidthRef.current = w; document.getElementById('tree').style.width = w + 'px'; saveUiState(); } }),
      React.createElement('section', { id: 'mid' },
        React.createElement('div', { id: 'toolbar' },
          ['undo', 'bold', 'italic', 'strike', 'code'].map(cmd => React.createElement(CmdButton, { key: cmd, cmd: cmd, editorRef: editorRef, setDirty: setDirty, setStatus: setStatus })),
          React.createElement('span', { className: 'sep' }),
          ['h1', 'h2', 'h3'].map(cmd => React.createElement(CmdButton, { key: cmd, cmd: cmd, editorRef: editorRef, setDirty: setDirty, setStatus: setStatus })),
          React.createElement('span', { className: 'sep' }),
          ['ul', 'ol', 'quote', 'codeblock', 'link', 'image', 'table', 'hr'].map(cmd => React.createElement(CmdButton, { key: cmd, cmd: cmd, editorRef: editorRef, setDirty: setDirty, setStatus: setStatus }))
        ),
        React.createElement(Editor, { value: editorValue, readOnly: Boolean(isBinaryFile), dirty: dirty, onChange: handleEditorChange, onSave: saveFile, editorRef: editorRef })
      ),
      React.createElement(Splitter, { id: 'split-right', onDrag: (w) => { rightWidthRef.current = w; document.getElementById('right').style.width = w + 'px'; saveUiState(); } }),
      React.createElement('section', { id: 'right' },
        React.createElement('article', { id: 'preview', className: 'markdown-body' },
          React.createElement(Preview, { current: current, content: content, chunkedFile: chunkedFile, binaryFile: binaryFile, isImageFile: isImageFile, isBinaryFile: isBinaryFile })
        )
      )
    )
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(React.createElement(App));
