# 01-requirements.md — Functional / UI / Server Requirements

Reverse-engineered from the current code (`bin/markdown-explorer.js`, `public/index.html`, `start.sh`, `stop.sh`, `package.json`, `test/`).
Cross-verified with the implementation; supersedes the earlier draft notes (stale items are listed at the end).
Detailed ID-tagged spec: `docs/SPECIFICATION.md`.

## Overview

Browser-based markdown explorer / editor served by a small Node HTTP server (Node built-ins only).
Three-pane layout: file tree (left), toolbar + textarea editor (middle), live preview (right).
State persists in `/tmp/markdown-explorer-state.json`.

## Running & configuration

- `npm start` → `node bin/markdown-explorer.js` → `http://localhost:8088`, root = `process.cwd()`.
- `npm run dev` → `nodemon bin/markdown-explorer.js` (auto-restart).
- `node bin/markdown-explorer.js [folder] [-p port]` — args: `-p`/`--port` sets port (default 8088); `-h`/`--help` prints `Usage: markdown-explorer [folder] [-p port]`, exits 0; any other arg → `root = path.resolve(arg)` (last wins). Default `root = process.cwd()`.
- `./start.sh` — `ROOT="${MARKDOWN_EXPLORER_ROOT:-$PWD}"`, port 8088, background `node <script> "$ROOT" -p 8088`, pid → `/tmp/markdown-explorer.pid`, log → `/tmp/markdown-explorer.log`; restarts if pid file points to a live process.
- `./stop.sh` — stops pid-file process, `nodemon bin/markdown-explorer.js` processes, and any listener on 8088; prints `No running markdown-explorer found` if none.
- Server listens only when `require.main === module`; exports `{ ignored, buildTree, safePath, loadState, saveState }`; startup log `markdown-explorer serving <root> on http://localhost:<port>`.

## Server requirements (`bin/markdown-explorer.js`)

### Constants & limits
- `IGNORE_DIRS = { node_modules, .git, data, build, dist, target, .terraform, .kilo }`
- `MAX_READ = 2 MB` (plain GET cap), `MAX_WRITE = 10 MB` (PUT cap), `MAX_RAW = 25 MB` (`/api/raw` cap), `PROBE_BYTES = 8192`
- `RAW_TYPES`: `.png`, `.jpg`, `.jpeg`, `.gif`, `.svg`, `.bmp`, `.webp`, `.ico`, `.avif` → image content types; fallback `application/octet-stream`
- `STATE_FILE = /tmp/markdown-explorer-state.json`
- All responses carry `Cache-Control: no-store`; errors are `{ error: <string>, ... }` JSON.

### Path safety & ignored names
- `ignored(name)` true when: name starts with `.`; in `IGNORE_DIRS`; `terraform.tfstate` / `terraform.tfstate.backup`; matches `/\.tfstate/`.
- `safePath(rel)`: falsy `rel` → `root`; `abs = path.resolve(root, rel)`; `null` when `abs !== root && !abs.startsWith(root + path.sep)` (absolute paths inside root are accepted). `safePath` → null yields `403 { error: 'Forbidden path' }`.

### Tree building
- `buildTree(dir, rel, lazy)`: one-level `readdirSync` (`[]` on error), filter `ignored`, sort dirs first then `localeCompare`, emit dirs `{ type:'dir', name, path, lazy }` and regular files `{ type:'file', name, path }`; `path = rel ? rel + '/' + name : name`. `/api/tree` passes `lazy = true`.

### Content sniff & ranged reads
- `isBinaryBuffer(buf)`: empty → false; contains NUL → true; else binary when >30% of bytes satisfy `b < 7 || (b > 14 && b < 32)`.
- Binary probe = first 8 KB (`readRange(abs, 0, 8192)`) on every `/api/file` GET, before range/size handling → `415 { error: 'Binary file not editable', binary: true }`.
- `readRange(file, start, length, cb)` reads positionally in ≤64 KB chunks.
- `utf8SafeLength(buf, atEof)` trims an incomplete trailing UTF-8 sequence when not at EOF, so `nextOffset` is byte-exact and chunk concatenation is lossless.

### Endpoints

| Endpoint | Method | Params | Behavior |
|---|---|---|---|
| `/api/tree` | GET | `?path=` (rel, optional; absolute inside root accepted) | `200 { path, root, children }` — `path` relative (`''` at root), `root` absolute, `children` one lazy level. 403 outside root; 400 `Not a directory`; 404 on stat error. |
| `/api/file` | GET | `?path=` (+ optional `offset`, `limit`) | Probe binary → 415 `{ error, binary:true }`. **Range mode** (either `offset` or `limit` present): `200 { path, content, offset, nextOffset, size, eof }`, `limit` clamped 1..1 MB (default 65536), UTF-8-safe content, `offset >= size` → `{ content:'', eof:true }`; bypasses the 2 MB cap. **Plain mode**: `size > MAX_READ` → `413 { error: 'File too large', size, max }`; else `200 { path, content }`. 403 outside root, 404 `Not found`, 500 read error. |
| `/api/file` | PUT | `?path=` + `text/plain` body | Body ≤ 10 MB (else 413 `Too large`, request destroyed); `fs.writeFile(abs, body, 'utf8')` → `200 { ok:true, path, bytes }` (relative `path`). 403 outside root; 500 write error. No binary sniff on PUT. |
| `/api/raw` | GET | `?path=` | Raw bytes with content type from `RAW_TYPES`; 403 outside root; 404 missing/not file; 413 when `size > 25 MB`; else octet-stream; handler accepts any method (HEAD works). |
| `/api/state` | GET | — | Returns parsed `STATE_FILE` (default `{ file: null, expanded: [] }`). |
| `/api/state` | PUT | JSON body | Stores JSON verbatim → `200 { ok:true }`; invalid JSON → `400 { error }`; no schema/size validation. |
| `/` or `/index.html` | GET | — | Serves `public/index.html` (`text/html; charset=utf-8`); 500 text `index.html missing`. |
| `/favicon.ico` | GET | — | `204` empty. |
| any other | any | — | `404` text `Not found`. |
| `/api/file`, `/api/state` | other methods | — | `405 { error: 'Method not allowed' }`. |

### State helpers
- `loadState()` synchronous: parse `STATE_FILE`; any error → `{ file: null, expanded: [] }`.
- `saveState(state)` synchronous: `JSON.stringify` write to `STATE_FILE`.

## UI requirements (`public/index.html`)

### Layout
- Header (`flex-wrap`): title, `#btn-up` (←, title `Go up one level`), `#path-input` (`<textarea rows=1>`), `#path-go` (Go), `#crumb-nav`, `#status`, `#save` (💾 Save).
- `main` = flexbox: `#tree` (fixed default 280px, min 120px) | `#split-left` (6px col-resize) | `#mid` (flex `1 1 0`, min 120px; `#toolbar` + `#editor`) | `#split-right` (6px) | `#right` (flex `1 1 0`, min 120px; `#preview`).
- Tree rows (`summary`, `.file`, `.loading`) share base padding `3px 6px`; nesting only via `.indent` (`margin-left:18px; border-left:2px solid #c4c4c4; padding-left:12px`).
- `#path-input` monospace, `pre-wrap`, `break-all`, `resize:none`, `overflow:hidden`; auto-sized by JS.
- `#preview` max-width 900px centered; `.image-preview { max-width:100%; height:auto; display:block; margin:0 auto }`.
- External CDN assets: github-markdown-css 5.5.1, highlight.js 11.9.0 (css+js), marked 12.0.2, mermaid 11.4.0, drawio-viewer 1.0.0.

### State & maps
- Globals: `current`, `dirty`, `chunkedFile` (`null` or `{ path, nextOffset, size, eof, loading }`), `binaryFile`, `CHUNK_SIZE = 65536`, `renderTimer`, `loadedDirs` (`{relPath: bool}`), `curPath` (rel, `''` = root), `rootPath` (absolute), `treeBase`.
- `EXT_ICON`, `EXT_LANG` (tf/hcl→hcl, json, yml/yaml→yaml, sh→bash, js→javascript, py→python, html/xml→xml, css), `FOLDER_OPEN`/`FOLDER_CLOSED`/`FILE_ICON`.
- `BINARY_EXT` keys: pdf doc docx xlsx pptx xls ppt zip tar gz tgz bz2 xz 7z rar jar war dmg iso exe dll so dylib bin o a class png jpg jpeg gif svg bmp webp ico tif tiff psd mp3 mp4 mov avi wav ttf otf woff woff2 eot sqlite pkg img msi deb rpm apk vmdk vdi ova qcow2 wasm pyc epub mobi (+ `txt: null` — `.txt` is not binary).
- Predicates: `extOf` (lowercased ext), `isMarkdown` (`\.(md|markdown|mdown)$/i`), `isImage` (`\.(png|jpe?g|gif|svg|bmp|webp|ico|avif)$/i`).
- Helpers: `displayPath(rel)` = absolute path; `normalizeRel(p)` lexical normalize; `formatSize(n)` (`x.x MB` / `N KB` / `N B`); `escapeHtml`; `el(tag, attrs, text)`; `fetchTree(path)` → GET `/api/tree`.

### Startup (`initTree`, after `initSplitters()`)
1. `fetchTree('')` → `rootPath = data.root`; `buildTreeRoot('', children)`; `setCurrentDir('')` (address bar = absolute root; crumb `Root` only).
2. `loadState()` (`GET /api/state`) → restore `treeWidth` (min 120px) and `rightWidth` (min 120px, fixed width); restore `expanded` (match `details > summary.title`, set `open`, `expandDir`).
3. If `st.file` → `openFile(st.file)`; else auto-pick first `.file` that is markdown and not image/binary, else first non-image non-binary file.
4. Failure → status `Failed to load tree`.

### Address bar & breadcrumb
- `#path-input` always shows the absolute path: folder path on folder click (open or collapse), full file path on file/image/binary/chunked selection, current folder path after up/breadcrumb/Go/invalid fallback.
- `resizePathInput()`: width = `clamp(len + 10, 36, 200) ch`; height `auto` → `scrollHeight` px; runs on every path update, textarea `input`, and window `resize`. `setPathInputValue` sets `.value`, `.title`, then resizes.
- `setCurrentDir(path)`: normalizes `curPath`, `renderCrumb`, syncs address bar if different.
- Enter in `#path-input` (`preventDefault`) and `#path-go` click → `goToPath()`.
- `renderCrumb(p)`: `Root` segment (`title = rootPath`, click → `openDir('')`); each segment preceded by `/`, `title = acc`, last segment class `active`, click → `openDir(acc)`.

### Navigation
- `goToPath()`: absolute path must equal root or start with `rootPath + '/'` (else `fallbackToCurrent`); relative path resolved against `curPath`; `normalizeRel`; `fetchTree(rel)` → dir → `openDir(data.path || rel)`; image → `openImage(rel)`; else `GET /api/file` → error → `fallbackToCurrent(p)`; else `openFile(rel)`.
- `fallbackToCurrent(badPath)`: `fetchTree(curPath)` → find first markdown file → `openDir(curPath)` → open that file if any → status `Not found: <badPath>` (set after open completes).
- `openDir(path)`: normalize + `setCurrentDir`; `''` → rebuild root tree; else find `details` with `summary.title === path` → open/expand in place + smooth scroll; not found → `fetchTree(path)` → `buildTreeRoot(path, children)` or status `Not a folder: <path>`.
- Up button: parent of `curPath` (`openDir('')` when at root).
- Folder summary click (open or collapse) → `setCurrentDir(node.path)`.

### Tree rendering
- `buildTreeRoot(basePath, children)`: sets `treeBase`, resets `loadedDirs`, clears `#tree`, appends `.root-label` (open-folder icon + absolute base path), renders children.
- `renderDirNodes`: dirs → `<details>` + `<summary title=relPath>` (icon + `.name` with absolute-path title) + `.indent`; toggle: open → icon open + `expandDir` if not loaded; close → icon closed + `loadedDirs[path] = false`. Files → `.file[data-path=rel][title=absPath]`; click → `openFile(node.path)`.
- `expandDir`: guarded by `loadedDirs[path]`, clears `.indent`, shows `.loading` `loading…`, fetches one level, renders children; error → `failed to load`.
- `markActive(path)` toggles `.active` on the matching `.file[data-path]`.
- Hovering a row shows the absolute path (title attribute).

### Opening files (`openFile` routing order)
1. `isImage(path)` → `openImage(path)`.
2. `BINARY_EXT[extOf(path)]` → `showBinaryMessage(path)`.
3. `dirty` → confirm `Discard unsaved changes?` (cancel aborts).
4. `GET /api/file?path=` → `error === 'File too large'` → `openChunked(path)`; `data.binary` → `showBinaryMessage(path)`; other error → alert.
5. Success (text mode): `chunkedFile = binaryFile = null`, `current = data.path || path`, editor editable with content, `dirty = false`, `setCurrentDir(parent)`, address bar = file path, status cleared, `markActive`, `render()`, scroll top, `saveUiState()`.

- **`showBinaryMessage(path)`** (no alert): `chunkedFile = null`, `binaryFile = path`, `current = path`, editor read-only value `Binary file: <abs path>\n\nThis binary file cannot be displayed as text in the editor.`, address bar = file path, status `Binary file (not editable)`, preview note via `render()`, `saveUiState()`.
- **`openImage(path)`**: dirty confirm; `HEAD /api/raw?path=` (non-OK → alert `Failed to open`); success: flags cleared, `current = path`, editor read-only + empty, address bar = file path, status `Image preview (read-only)`, `renderImage` → `<img class="image-preview" src="/api/raw?path=...">`, `saveUiState()`.
- **`openChunked(path)`** (large text): dirty confirm; `GET /api/file?path&offset=0&limit=65536`; success: `binaryFile = null`, `current`, `chunkedFile = { path, nextOffset, size, eof, loading:false }`, editor read-only first chunk, address bar = file path, `updateChunkStatus()`, `render()`, `saveUiState()`.
- **`loadMoreChunk()`**: guarded (`chunkedFile && !loading && !eof`); `GET /api/file?path&offset=nextOffset&limit=65536`; error → status `Failed to load more: <err>`; stale-result guard; appends preserving `scrollTop`; updates counters; `updateChunkStatus()`; `render()`.
- Chunk status: `Large file (<total>) — read-only, loaded <loaded> (scroll for more)`; `(scroll for more)` omitted at EOF. Editor `scroll`: `scrollTop + clientHeight >= scrollHeight - 200` → `loadMoreChunk()`.

### Saving & unsaved state
- `save()` no-op when `!current`, `isImage(current)`, `chunkedFile`, or `binaryFile`. Otherwise `PUT /api/file?path=current` (`text/plain`, body = editor value); error → alert; success → `dirty = false`, status `Saved <locale time>`.
- Triggers: `#save` click; Cmd/Ctrl+S (`preventDefault`). Editor `input` → `dirty = true`, status `Editing (unsaved)`, 150 ms debounce → `render()`. Toolbar edits likewise set dirty + debounce.
- `beforeunload` when `dirty`: `preventDefault` + `returnValue = ''`.

### Preview rendering (`render()` order)
1. image → `renderImage(current)`
2. `binaryFile` → `<div class="note">Binary file — not supported for preview.</div>`
3. markdown → `marked.parse(content)` + `handleMermaid()` (replace `pre code.language-mermaid` with `div.mermaid`, `mermaid.run()`)
4. `drawio` → no-op branch (viewer loaded via CDN)
5. `BINARY_EXT` → `<div class="note">Binary file not supported for preview.</div>`
6. else → escaped `<pre><code class="language-<EXT_LANG>">` and `hljs.highlightElement` per block.

### Toolbar
- `data-cmd` buttons: undo, bold, italic, strike, code, h1, h2, h3, ul, ol, quote, codeblock, link, image, table, hr.
- `insertMarkdownAtCursor(cmd)` no-op when `!current || isImage || chunkedFile || binaryFile`; wraps selection (`**sel**`, `*sel*`, `~~sel~~`, `` `sel` ``, `#/##/### sel`, `- sel`, `1. sel`, `> sel`, code fence, `[sel](url)`, `![sel](url)`, table, `---`); `undo` returns selection unchanged; moves caret after snippet, focuses, marks dirty, debounces render 150 ms.

### Resizable panes
- `MIN = 120` px, `SPLIT = 12` px.
- Left drag: `tree.style.width = clamp(startTreeW + dx, 120, mainW - rightW - 12 - 120)` (also bounded by `mainW - 12 - 120`).
- Right drag: `setRightPaneWidth(clamp(startRightW - dx, 120, mainW - treeW - 12 - 120))` (`right.style.flex = '0 0 auto'; right.style.width = w+'px'`).
- Pointer capture, `.dragging` while active; `pointerup` → `saveUiState()`.
- Double-click left → tree width `280px`; double-click right → right `flex:1 1 0`, width `''`; both save state. Middle pane flexes.

### UI state persistence
- `saveUiState()` → `PUT /api/state` `{ file: current, expanded: [open details summary.title], treeWidth, rightWidth }` (widths rounded, when measurable). Called after text/image/binary/chunked open and splitter drag/reset.
- Restored in `initTree` (widths + expanded + file).

## Conventions (as practiced)
- No code comments unless requested.
- UI style inside `<style>` of `public/index.html`; no external CSS build step.
- Binary files never become editable text: images render in the rightmost pane via `/api/raw`; other binaries show a read-only message in the middle editor pane (no alert) with the file path kept in the address bar; save/toolbar are no-ops.
- Tree loading is lazy (one level per expand); dirs carry `lazy: true`.
- Tree rows share base padding; depth comes only from `.indent`.
- State (file, expanded dirs, pane widths) saved/restored via `/api/state`.
- Path-length-driven address bar (`len + 10` ch, wraps when constrained).
- Editor/toolbar changes debounce preview re-render at 150 ms.

## Superseded draft notes (removed after cross-verification)

The previous draft of this file described an earlier state of the code; these items were checked against the implementation and corrected above:
- `undoStack` / `stateToRestore` globals — do not exist.
- Toolbar buttons as inert stubs — implemented (`insertMarkdownAtCursor`).
- Binary files alerting `Binary file not editable` — replaced by the in-pane message (`showBinaryMessage`); alert only for server-sniffed binaries previously, now also in-pane.
- `loadState()` called directly (synchronous) in the UI — it is a `fetch('/api/state')` promise.
- `openDir('')` early-return bug, `path` stripping in `goToPath`, `openFile` overwriting `renderCrumb` — fixed; relative-path contract implemented.
- `BINARY_EXT` old short list — extended (see above).
- `.indent` 16px/10px dotted — now `18px / 2px solid #c4c4c4 / 12px`.
- `/api/raw` 2 MB cap — now 25 MB; `/api/file` gained binary sniff (415) and range reads.
- Duplicate `hljs` highlight loop — removed.
- Text `alert` on binary from server-sniff — now in-pane message + address bar update.
