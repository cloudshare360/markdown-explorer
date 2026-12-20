# Markdown Explorer — Detailed Specification

Status: reverse-engineered from the implementation (`bin/markdown-explorer.js`, `public/index.html`, `start.sh`, `stop.sh`, `package.json`, `test/`).
Companion summary: `docs/sdlc/01-requirements.md`. Requirement IDs (`SRV-*`, `UI-*`, `NFR-*`) are referenced nowhere else and exist for traceability.

---

## 1. Scope & context

Markdown Explorer is a local, single-user web application:

| Component | Implementation | Role |
|---|---|---|
| CLI server | `bin/markdown-explorer.js` (Node built-ins `http`, `fs`, `path`) | Serves static UI + JSON/raw file API rooted at one filesystem directory |
| SPA | `public/index.html` (inline CSS + inline JS) | File tree, editor, live preview, navigation, state |
| Externals (CDN) | github-markdown-css 5.5.1, highlight.js 11.9.0 (css+js), marked 12.0.2, mermaid 11.4.0, drawio-viewer 1.0.0 | Markdown/CSS rendering |
| State store | `/tmp/markdown-explorer-state.json` | Open file, expanded dirs, pane widths |
| Lifecycle | `start.sh`, `stop.sh` | Background start/restart (pid + log file), stop (pid file / nodemon / port 8088) |
| Tests | `test/server-functions.test.js`, `test/server-api.test.js` | `node --test test/*.js` |

Out of scope of the implementation: authentication, multi-user, file creation/deletion/rename, directory watching, WebSocket push, write conflict detection, server-side markdown rendering.

---

## 2. Terminology

- **root** — absolute filesystem directory the server exposes (default `process.cwd()`, or CLI arg).
- **rel path** — path relative to root, `/`-separated, `''` = root. Used in API payloads, `curPath`, node paths, state.
- **abs path** — `rootPath + '/' + rel` (or `rootPath` at root). Used for display in address bar, breadcrumbs, tooltips, messages.
- **tree base (`treeBase`)** — rel path of the folder currently used as the top of the rendered tree.
- **current file (`current`)** — rel path of the file shown in the editor (or image/binary placeholder state).
- **chunked mode** — read-only paged view for text files larger than the 2 MB plain read cap.
- **binary mode** — read-only placeholder message state for binary files (`binaryFile` set).
- **image mode** — read-only preview state for images.

---

## 3. Server specification

### 3.1 CLI & module (SRV-CLI)

| ID | Requirement |
|---|---|
| SRV-CLI-1 | Defaults: `port = 8088`, `root = process.cwd()`. |
| SRV-CLI-2 | Args after script: `-p`/`--port` consumes next arg as integer port; `-h`/`--help` prints `Usage: markdown-explorer [folder] [-p port]` and exits 0; any other arg sets `root = path.resolve(arg)` (last one wins). |
| SRV-CLI-3 | The server listens only when `require.main === module`; requiring the module does not start a listener. |
| SRV-CLI-4 | On listen: logs `markdown-explorer serving <root> on http://localhost:<port>`. |
| SRV-CLI-5 | Exports: `{ ignored, buildTree, safePath, loadState, saveState }`. |

### 3.2 Constants (SRV-CONST)

| Constant | Value |
|---|---|
| `IGNORE_DIRS` | `node_modules`, `.git`, `data`, `build`, `dist`, `target`, `.terraform`, `.kilo` |
| `MAX_READ` | `2 * 1024 * 1024` (2 MB) — plain text GET cap |
| `MAX_WRITE` | `10 * 1024 * 1024` (10 MB) — PUT body cap |
| `MAX_RAW` | `25 * 1024 * 1024` (25 MB) — `/api/raw` cap |
| `PROBE_BYTES` | `8192` |
| `STATE_FILE` | `/tmp/markdown-explorer-state.json` |
| `RAW_TYPES` | `.png→image/png`, `.jpg/.jpeg→image/jpeg`, `.gif→image/gif`, `.svg→image/svg+xml`, `.bmp→image/bmp`, `.webp→image/webp`, `.ico→image/x-icon`, `.avif→image/avif`; fallback `application/octet-stream` |

### 3.3 Listing & filtering (SRV-TREE, SRV-IGN)

| ID | Requirement |
|---|---|
| SRV-IGN-1 | `ignored(name)` is true iff: name starts with `.`; name ∈ `IGNORE_DIRS`; name is `terraform.tfstate` or `terraform.tfstate.backup`; or name matches `/\.tfstate/`. |
| SRV-TREE-1 | `buildTree(dir, rel, lazy)` reads one directory level synchronously; on any `readdirSync` error returns `[]`. |
| SRV-TREE-2 | Entries filtered by `ignored`; sorted directories-first, then `localeCompare` ascending. |
| SRV-TREE-3 | Only `isDirectory()` and `isFile()` entries are emitted (symlinks/sockets etc. skipped). |
| SRV-TREE-4 | Entry shapes: dir `{ type:'dir', name, path, lazy }`; file `{ type:'file', name, path }`; `path = rel ? rel + '/' + name : name`. |
| SRV-TREE-5 | `lazy` is true for every dir entry produced by `/api/tree` (the endpoint passes `lazy=true`). |

### 3.4 Path safety (SRV-SAFE)

| ID | Requirement |
|---|---|
| SRV-SAFE-1 | `safePath(rel)`: falsy `rel` (empty/null/undefined) → `root`. |
| SRV-SAFE-2 | Otherwise `abs = path.resolve(root, rel)`; return `null` when `abs !== root && !abs.startsWith(root + path.sep)` (with a guard when `root` already ends with the separator). |
| SRV-SAFE-3 | Absolute paths are accepted by `path.resolve` semantics; they are allowed only if they resolve inside root; otherwise `null`. |
| SRV-SAFE-4 | Endpoints receiving `null` from `safePath` respond `403 { "error": "Forbidden path" }`. |

### 3.5 Content classification & ranged reads (SRV-BIN, SRV-RANGE)

| ID | Requirement |
|---|---|
| SRV-BIN-1 | `isBinaryBuffer(buf)`: empty buffer → not binary. Contains byte `0x00` → binary. |
| SRV-BIN-2 | Otherwise binary iff ratio of "control bytes" (`b < 7 || (b > 14 && b < 32)`) exceeds `0.3` of the buffer length. |
| SRV-BIN-3 | The binary probe is the first `8192` bytes of the file (`readRange(file, 0, 8192)`), performed on every `/api/file` GET before size/range handling. |
| SRV-RANGE-1 | `readRange(file, start, length, cb)` performs positional `fs.read` in chunks of at most 64 KB and returns the concatenated buffer (may be shorter at EOF). |
| SRV-RANGE-2 | `utf8SafeLength(buf, atEof)`: when `!atEof`, inspect up to the last 3 continuation bytes (`0x80..0xBF`); find the sequence lead byte and expected sequence length (2/3/4 bytes for `110xxxxx`/`1110xxxx`/`11110xxx`); if the buffer ends before the sequence is complete, return the lead byte index (trim); else `buf.length`. |
| SRV-RANGE-3 | Ranged responses use the trimmed byte length so `nextOffset` is byte-exact and concatenating chunks reproduces the file's UTF-8 text without replacement characters. |

### 3.6 HTTP response conventions (SRV-RESP)

| ID | Requirement |
|---|---|
| SRV-RESP-1 | Every response includes header `Cache-Control: no-store`. |
| SRV-RESP-2 | JSON responses: `Content-Type: application/json`, body `JSON.stringify(obj)`. |
| SRV-RESP-3 | Error JSON bodies always contain `error` (string); specific fields add detail (`size`, `max`, `binary`). |

### 3.7 Endpoint: `GET /api/tree` (SRV-API-TREE)

**Request**: query `path` (rel; optional; absolute-inside-root also accepted).

| Case | Status | Body |
|---|---|---|
| `safePath` → null | 403 | `{ error: 'Forbidden path' }` |
| target not a directory (`statSync` ok, `!isDirectory()`) | 400 | `{ error: 'Not a directory' }` |
| `statSync` throws (missing) | 404 | `{ error: String(e) }` |
| success | 200 | `{ path: <rel to root, '' at root>, root: <abs root>, children: buildTree(abs, relOut, true) }` |

### 3.8 Endpoint: `GET /api/file` (SRV-API-FILEGET)

Order of checks: `safePath` (403) → `fs.stat` (404 `Not found` if error or not a regular file) → binary probe (415) → range mode / size cap / plain read.

**Query parameters**
- `path` — required rel path.
- `offset`, `limit` — optional; the presence of either switches to range mode.
  - `offset = Math.max(0, parseInt(offset || '0', 10) || 0)`
  - `limit = Math.min(1048576, Math.max(1, parseInt(limit || '65536', 10) || 65536))`

| Mode | Condition | Status | Body |
|---|---|---|---|
| any | binary probe true | 415 | `{ error: 'Binary file not editable', binary: true }` |
| range | `offset >= size` | 200 | `{ path, content: '', offset, nextOffset: size, size, eof: true }` |
| range | `offset < size` | 200 | `{ path, content, offset, nextOffset, size, eof }` where content = UTF-8 decode of `readRange(abs, offset, min(limit, size-offset))` trimmed by `utf8SafeLength`, `nextOffset = offset + consumedBytes`, `eof = nextOffset >= size` |
| plain | `size > MAX_READ` | 413 | `{ error: 'File too large', size, max: 2097152 }` |
| plain | `size <= MAX_READ` | 200 | `{ path, content }` (whole file as UTF-8) |
| any | read error | 500 | `{ error: String(err) }` |
| other method | — | 405 | `{ error: 'Method not allowed' }` |

Notes: range mode bypasses the 2 MB cap; `path` in all bodies is `path.relative(root, abs)`.

### 3.9 Endpoint: `PUT /api/file` (SRV-API-FILEPUT)

**Request**: query `path`; raw body (text/plain) = new content.
- Body is accumulated; if `body.length > MAX_WRITE` the request is destroyed and a 413 `{ error: 'Too large' }` is attempted.
- Otherwise `fs.writeFile(abs, body, 'utf8')` → `200 { ok: true, path: <rel>, bytes: body.length }`.
- Errors: 403 (outside root), 413 (too large), 500 `{ error }` on write failure.
- No binary sniff or content-type validation is performed on PUT.

### 3.10 Endpoint: `GET /api/raw` (SRV-API-RAW)

**Request**: query `path`.
- `safePath` null → 403 `{ error: 'Forbidden path' }`.
- `fs.stat` error or not file → 404 `{ error: 'Not found' }`.
- `size > MAX_RAW` → 413 `{ error: 'File too large' }`.
- Success: `200` raw bytes, `Content-Type` = `RAW_TYPES[lowercased extname]` or `application/octet-stream`; `Cache-Control: no-store`.
- Read error → 500 `{ error }`.
- Method is not restricted (any method reaching the route performs this handling; the UI uses GET and HEAD).

### 3.11 Endpoint: `GET|PUT /api/state` (SRV-API-STATE)

| Method | Behavior |
|---|---|
| GET | `200` with parsed contents of `STATE_FILE`; default `{ file: null, expanded: [] }` when missing or unparsable. |
| PUT | Body read fully, `JSON.parse`; valid → `saveState(state)` (verbatim JSON) → `200 { ok: true }`; invalid JSON → `400 { error: String(e) }`. No body-size cap, no schema validation. |
| other | `405 { error: 'Method not allowed' }` |

### 3.12 Static routes (SRV-API-STATIC)

| Route | Behavior |
|---|---|
| `/` or `/index.html` | streams `public/index.html` (path resolved relative to the server file: `../public/index.html`) with `text/html; charset=utf-8`; on read error `500` plain text `index.html missing` |
| `/favicon.ico` | `204` empty |
| any other path | `404` plain text `Not found` |

### 3.13 State helpers (SRV-STATE)

- `loadState()` → `JSON.parse(fs.readFileSync(STATE_FILE))`; any exception → `{ file: null, expanded: [] }`.
- `saveState(state)` → `fs.writeFileSync(STATE_FILE, JSON.stringify(state))` (synchronous, no error handling).

---

## 4. UI specification (`public/index.html`)

### 4.1 Layout & visual structure (UI-LAYOUT)

| ID | Requirement |
|---|---|
| UI-LAYOUT-1 | `<header>` (flex-wrap, gap 8px, white bg): title `📝 Markdown Explorer`; `#btn-up` (←, title `Go up one level`); `#path-input` textarea (rows=1, spellcheck=false, placeholder `Paste path (e.g. README.md or sub/folder)…`); `#path-go` (Go); `#crumb-nav`; `#status`; `#save` (`💾 Save`, title `Save (Ctrl/Cmd+S)`). |
| UI-LAYOUT-2 | `<main>` is a horizontal flexbox: `#tree` (flex `0 0 auto`, width 280px, min-width 120px, overflow auto) → `#split-left` (`.splitter`, 6px) → `#mid` (flex `1 1 0`, min-width 120px, column: `#toolbar` + `#editor`) → `#split-right` (6px) → `#right` (flex `1 1 0`, min-width 120px, overflow auto, contains `#preview.markdown-body`). |
| UI-LAYOUT-3 | `.splitter`: `cursor: col-resize`, grey `#e8e8e8`, 1px borders, `touch-action:none`; `:hover` / `.dragging` → `#0078d7`. |
| UI-LAYOUT-4 | `#path-input`: monospace `12px/1.4`, `min-width:280px`, `flex:1 1 auto`, `resize:none`, `overflow:hidden`, `white-space:pre-wrap`, `word-break:break-all`; inline `width`/`height` styles set by JS. |
| UI-LAYOUT-5 | `#editor`: textarea, flex 1, monospace 13px/1.6, `white-space:pre`, `overflow:auto`, `tab-size:2`, no border/outline, padding 14px. |
| UI-LAYOUT-6 | `#preview`: max-width 900px centered, padding 24px; `.image-preview`: max-width 100%, height auto, block, centered. |
| UI-LAYOUT-7 | Tree rows: `summary` and `.file` both `padding:3px 6px` (identical base indent), icons 18px wide, hover `#e5f3ff` with dotted border; `.file.active` `#cce4f7`; nesting indentation only from `.indent` (`margin-left:18px; border-left:2px solid #c4c4c4; padding-left:12px`); `.loading` text `loading…` italic grey. |
| UI-LAYOUT-8 | Breadcrumb `.crumb-seg` clickable (hover `#e5f3ff`); `.crumb-seg.active` bold blue `#0078d7` bg `#cce4f7`; `.crumb-arrow` grey `/`; `Root` label for root. |
| UI-LAYOUT-9 | External scripts/style are loaded from jsDelivr CDNs (see Scope); without network, markdown rendering/highlighting/mermaid degrade (script references fail), while core tree/edit/save logic still works. |

### 4.2 Module state & constants (UI-STATE)

| Variable | Meaning |
|---|---|
| `current` | rel path of the file in the editor (also set for image/binary/chunked states); `null` if none |
| `dirty` | unsaved edits flag |
| `chunkedFile` | `null` or `{ path, nextOffset, size, eof, loading }` for large text files |
| `binaryFile` | rel path when the binary placeholder message is shown, else `null` |
| `CHUNK_SIZE` | `65536` |
| `renderTimer` | debounce timer id |
| `loadedDirs` | `{ [relPath]: true }` cache of expanded dirs; reset in `buildTreeRoot`; entry cleared on collapse |
| `curPath` | rel path of current folder (`''` = root) |
| `rootPath` | absolute server root (from `data.root`) |
| `treeBase` | rel path at the top of the rendered tree |

Maps: `EXT_ICON` (md, markdown → 📝; tf → ⚙️; json, yml, yaml → 🔢; sh, py → 🐍; html → 🐌; css → 💫; js → 🐀; default `FILE_ICON` 📄); `EXT_LANG` (tf, hcl → `hcl`; json; yml, yaml → `yaml`; sh → `bash`; js → `javascript`; py → `python`; html, xml → `xml`; css); `FOLDER_OPEN` 📂, `FOLDER_CLOSED` 📁.

`BINARY_EXT` keys (value `1`, falsy for `txt`): `pdf doc docx xlsx pptx xls ppt zip tar gz tgz bz2 xz 7z rar jar war dmg iso exe dll so dylib bin o a class png jpg jpeg gif svg bmp webp ico tif tiff psd mp3 mp4 mov avi wav ttf otf woff woff2 eot sqlite pkg img msi deb rpm apk vmdk vdi ova qcow2 wasm pyc epub mobi` + `txt: null` (`.txt` is **not** binary).

Predicates:
- `extOf(name)` — lowercased last extension matching `/\.([a-z0-9]+)$/i`, else `''`.
- `isMarkdown(p)` — `/\.(md|markdown|mdown)$/i`.
- `isImage(p)` — `/\.(png|jpe?g|gif|svg|bmp|webp|ico|avif)$/i`.

Pure helpers:
- `displayPath(rel)` — `(rootPath without trailing '/') + '/' + rel`, or `rootPath` (or `/`) when rel empty.
- `normalizeRel(p)` — split on `/`; drop empty and `.`; `..` pops previous segment if any; join with `/`.
- `formatSize(n)` — ≥1 MB → `x.x MB`; ≥1 KB → rounded `N KB`; else `N B`.
- `escapeHtml(s)` — escapes `&`, `<`, `>`.
- `el(tag, attrs, text)` — createElement + setAttribute loop + textContent.
- `fetchTree(path)` — `GET /api/tree` + `?path=<encoded>` if truthy → `r.json()`.

### 4.3 Startup sequence (UI-INIT)

`<script>` bottom calls `initSplitters()` then `initTree()`.

| Step | Requirement |
|---|---|
| 1 | `fetchTree('')` → `rootPath = data.root || ''`; `buildTreeRoot('', data.children || [])`; `setCurrentDir('')` (address bar = absolute root; breadcrumb only `Root`). |
| 2 | `loadState()` (`GET /api/state`, catch → `{ file:null, expanded:[] }`). |
| 3 | Restore pane sizes: `st.treeWidth` → `tree.style.width = max(120, round)px`; `st.rightWidth` → `setRightPaneWidth(max(120, round))`. |
| 4 | Restore `expanded`: for each path p, scan `details`; where `summary.title === p`: set `open` attribute and call `expandDir(p, details, icon, indent)`. |
| 5 | If `st.file` → `openFile(st.file)` (routes to image/binary/chunked/text as usual). |
| 6 | Else auto-select: iterate `.file` elements in tree order; skip images and `BINARY_EXT`; pick first markdown; otherwise remember first non-image non-binary; open it if any. |
| 7 | Any rejection in step 1 → status `Failed to load tree`. |

### 4.4 Address toolbar & breadcrumb (UI-ADDR, UI-CRUMB)

| ID | Requirement |
|---|---|
| UI-ADDR-1 | `#path-input` always contains an absolute path (`displayPath`) of the current folder or selected file; it is a `<textarea rows=1>` so long paths wrap instead of scrolling horizontally. |
| UI-ADDR-2 | `resizePathInput()`: `width = clamp(value.length + 10, 36, 200) + 'ch'`; `height = 'auto'` then `scrollHeight + 'px'` when `scrollHeight` is truthy. Runs on every `setPathInputValue`, on textarea `input`, and on window `resize`. |
| UI-ADDR-3 | `setPathInputValue(val)` sets `.value`, `.title = val`, then resizes. |
| UI-ADDR-4 | `setCurrentDir(path)` normalizes to `curPath`, re-renders breadcrumb, and sets the address bar to `displayPath(curPath)` when different. |
| UI-ADDR-5 | Mirroring: folder summary click (open or collapse) → folder path; file click (text, image, binary, chunked) → `displayPath(file rel)`; up button / breadcrumb segments / Go → target folder or file path; invalid-path fallback → restored current folder (+ first markdown file if opened). |
| UI-ADDR-6 | Enter in the textarea and `#path-go` click both invoke `goToPath()`; Enter is `preventDefault`ed (no newline). |
| UI-CRUMB-1 | `renderCrumb(p)` rebuilds `#crumb-nav`: first segment `Root` (`title=rootPath||'/'`, click → `openDir('')`); if `p` non-empty each segment preceded by `/` arrow, `title=acc rel path`, last segment class `crumb-seg active`, click → `openDir(acc)`. |
| UI-CRUMB-2 | For an open file the breadcrumb shows the file's parent folder (segments only for directory components). |

### 4.5 Navigation (UI-NAV)

**`goToPath()`**
1. `p = pathInput.value.trim()`; empty → return.
2. Absolute (`p.startsWith('/')`): let `rp = rootPath` without trailing slashes.
   - `p === rp || p === rp + '/' || p === '/'` → `rel = ''`.
   - `p.startsWith(rp + '/')` → `rel = p.slice(rp.length + 1)`.
   - otherwise → `fallbackToCurrent(p)` and stop.
   - `rel = normalizeRel(rel)`.
3. Relative: `rel = normalizeRel(curPath ? curPath + '/' + p : p)`.
4. `fetchTree(rel)`:
   - response has `children` → `openDir(data.path || rel)`.
   - else if `isImage(rel)` → `openImage(rel)`.
   - else `GET /api/file?path=rel`: error → `fallbackToCurrent(p)`; else `openFile(rel)`.
   - fetch failure → `fallbackToCurrent(p)`.

**`fallbackToCurrent(badPath)`** — `fetchTree(curPath)`; collect children; find first entry with `type==='file' && isMarkdown(path)`; `openDir(curPath)`; if found → `openFile(firstMd)` then set status `Not found: <badPath>` (after the open resolves so the open's status clear does not overwrite it); else set status immediately; on fetch failure → `openDir(curPath)` + status.

**`openDir(path)`** — `normalizeRel`; `setCurrentDir(path)`;
- `path === ''` → `fetchTree('')` → `buildTreeRoot('', children)`.
- else search current tree's `details` for `summary.title === path`: if not open → set `open` + `expandDir`; else if not loaded → `expandDir`; then smooth-scroll summary into view (`block:center`).
- if not present in the tree → `fetchTree(path)` → `buildTreeRoot(path, children)` on success, status `Not a folder: <path>` otherwise.

**Up button** — `curPath.lastIndexOf('/') <= 0 ? openDir('') : openDir(curPath.slice(0, idx))`.

### 4.6 Tree rendering (UI-TREE)

| ID | Requirement |
|---|---|
| UI-TREE-1 | `buildTreeRoot(basePath, children)` sets `treeBase`, resets `loadedDirs = {}`, clears `#tree`, appends `.root-label` (open-folder icon + `displayPath(basePath)`), then renders children. |
| UI-TREE-2 | `renderDirNodes(container, children)` per child: dir → `<details>` containing `<summary title="rel path">` (closed-folder icon + `.name` span with `title=displayPath(node.path)`), plus `div.indent`; toggle handler: open → icon open + `expandDir` when `!loadedDirs[path]`; closed → icon closed + `loadedDirs[path] = false`. Summary click → `setCurrentDir(node.path)`. File → `div.file` with `data-path=node.path`, `title=displayPath(node.path)`, icon by `EXT_ICON[ext]`/`FILE_ICON`, `.name` span (title absolute); click → `openFile(node.path)`. |
| UI-TREE-3 | `expandDir(path, detailsEl, iconEl, indentEl)`: returns if `loadedDirs[path]`; sets flag, sets icon open, clears `indentEl.innerHTML`, appends `.loading` `loading…`, `fetchTree(path)` → removes loading and renders children; error → loading text `failed to load`. |
| UI-TREE-4 | Tree children are loaded lazily one level per expand via `/api/tree?path=`; children inherit their rel paths from the server. |
| UI-TREE-5 | `markActive(path)` removes `.active` from every `.file.active` and adds it to `.file[data-path="<CSS.escape(path)>"]` when present. |
| UI-TREE-6 | Hovering a file row or a folder name shows the absolute path (title attribute). |

### 4.7 Opening files (UI-OPEN)

**Routing in `openFile(path)`** (decision order):

| # | Condition | Action |
|---|---|---|
| 1 | `isImage(path)` | `openImage(path)` |
| 2 | `BINARY_EXT[extOf(path)]` | `showBinaryMessage(path)` (client-side; no server call) |
| 3 | `dirty` and user cancels `confirm('Discard unsaved changes?')` | abort (returns resolved promise) |
| 4 | `GET /api/file?path=` returns `error === 'File too large'` | `openChunked(path)` |
| 5 | `GET` returns `binary: true` (415) | `showBinaryMessage(path)` |
| 6 | `GET` returns other `error` | `alert(data.error)` |
| 7 | success | text mode (below) |

**Text mode success** — `chunkedFile = null; binaryFile = null; current = data.path || path; editor.readOnly = false; editor.value = data.content; dirty = false; setCurrentDir(parent); setPathInputValue(displayPath(current)); status ''; markActive(path); render(); editor.scrollTop = 0; saveUiState();`
Network/exception → `alert('Failed to open ' + path)`.

**`showBinaryMessage(path)`** — `chunkedFile = null; binaryFile = path; current = path; editor.readOnly = true; editor.value = 'Binary file: <displayPath(path)>\n\nThis binary file cannot be displayed as text in the editor.'; dirty = false; setCurrentDir(parent); setPathInputValue(displayPath(path)); status 'Binary file (not editable)'; markActive(path); render(); editor.scrollTop = 0; saveUiState();`
No alert popup is shown; the address bar keeps the clicked file's full path; `save()`/toolbar are no-ops because `binaryFile` is set.

**`openImage(path)`** — dirty confirm; `HEAD /api/raw?path=`; non-OK → `alert('Failed to open ' + path)`.
Success: `chunkedFile = null; binaryFile = null; current = path; editor.readOnly = true; editor.value = ''; dirty = false; setCurrentDir(parent); setPathInputValue(displayPath(path)); status 'Image preview (read-only)'; markActive(path); renderImage(path); saveUiState();`
`renderImage(path)`: clears `#preview`, appends `<img class="image-preview" src="/api/raw?path=<encoded>" alt="<path>">`.

**`openChunked(path)`** — dirty confirm; `GET /api/file?path&offset=0&limit=65536`; error → alert.
Success: `binaryFile = null; current = data.path || path; chunkedFile = { path: current, nextOffset, size, eof, loading: false }; editor.readOnly = true; editor.value = data.content || ''; dirty = false; setCurrentDir(parent); setPathInputValue(displayPath(current)); markActive(path); updateChunkStatus(); render(); editor.scrollTop = 0; saveUiState();`

**`loadMoreChunk()`** — requires `chunkedFile && !loading && !eof`; sets `loading`; `GET /api/file?path&offset=<nextOffset>&limit=65536`;
- `error` → status `Failed to load more: <error>`; `loading=false`.
- success → ignore if `chunkedFile` changed or `current !== path`; save `scrollTop`; append `data.content`; restore `scrollTop`; update `nextOffset/size/eof`; `updateChunkStatus()`; `render()`.
- network error → status `Failed to load more`.

**Chunked status text** (`updateChunkStatus`): `Large file (<formatSize(size)>) — read-only, loaded <formatSize(editor.value.length)>` + ` (scroll for more)` unless `eof`.

**Scroll trigger** — editor `scroll` listener: if chunked and `scrollTop + clientHeight >= scrollHeight - 200` → `loadMoreChunk()`.

### 4.8 Saving & unsaved state (UI-SAVE)

| ID | Requirement |
|---|---|
| UI-SAVE-1 | `save()` is a no-op when `!current`, `isImage(current)`, `chunkedFile` set, or `binaryFile` set. |
| UI-SAVE-2 | Otherwise `PUT /api/file?path=<current>` with `Content-Type: text/plain`, body `editor.value`; `data.error` → alert; success → `dirty = false`, status `Saved <HH:MM:SS locale>`; network failure → `alert('Failed to save')`. |
| UI-SAVE-3 | Save triggers: `#save` click and document `keydown` with `(metaKey || ctrlKey) && key === 's'` (case-insensitive; `preventDefault`). |
| UI-SAVE-4 | Editor `input` → `dirty = true`, status `Editing (unsaved)`, debounce 150 ms → `render()`. |
| UI-SAVE-5 | `beforeunload` when `dirty`: `preventDefault()` + `returnValue = ''`. |
| UI-SAVE-6 | Switching file/image/binary/chunked view when `dirty` requires confirm (cancel aborts). `showBinaryMessage` / `openImage` / `openChunked` / `openFile` all guard. |

### 4.9 Preview rendering (UI-PREVIEW)

`render()` decision order:

| # | Condition | Output |
|---|---|---|
| 1 | `isImage(current)` | `renderImage(current)` → `<img class="image-preview" src="/api/raw?path=...">` |
| 2 | `binaryFile` truthy | `<div class="note">Binary file — not supported for preview.</div>` |
| 3 | `isMarkdown(current)` | `marked.parse(editor.value)` into `#preview`, then `handleMermaid()` |
| 4 | `extOf(current) === 'drawio'` | no-op (preview left as-is; drawio-viewer CDN script present) |
| 5 | `BINARY_EXT[extOf(current)]` | `<div class="note">Binary file not supported for preview.</div>` |
| 6 | otherwise | `<pre><code class="language-<EXT_LANG[ext] or ''>">escapeHtml(content)</code></pre>` then `hljs.highlightElement` on each `pre code` (try/catch each) |

`handleMermaid()`: for every `pre code.language-mermaid`, replace the enclosing `<pre>` with `<div class="mermaid">` carrying the code text; then `mermaid.run()` in try/catch.

### 4.10 Markdown toolbar (UI-TOOLBAR)

Buttons carry `data-cmd`; click → `insertMarkdownAtCursor(cmd)`.

Guard: no-op when `!current`, `isImage(current)`, `chunkedFile`, or `binaryFile`.

Behavior: takes `editor.selectionStart/End`, wraps the selected text with `snippetFor(cmd, sel)`, replaces selection in `editor.value`, moves caret to end of snippet, focuses editor, marks `dirty = true`, status `Editing (unsaved)`, debounce 150 ms `render()`.

| cmd | snippet |
|---|---|
| bold | `**sel**` |
| italic | `*sel*` |
| strike | `~~sel~~` |
| code | `` `sel` `` |
| h1 / h2 / h3 | `# sel` / `## sel` / `### sel` |
| ul / ol | `- sel` / `1. sel` |
| quote | `> sel` |
| codeblock | ```` ```\nsel\n``` ```` |
| link / image | `[sel](url)` / `![sel](url)` |
| table | `\| col1 \| col2 \|\n\| --- \| --- \|\n\| sel \|` |
| hr | `---` |
| undo | returns `sel` unchanged (no-op) |

Button list in DOM: undo, bold, italic, strike, code, h1, h2, h3, ul, ol, quote, codeblock, link, image, table, hr (with `.sep` separators).

### 4.11 Resizable panes (UI-SPLIT)

| ID | Requirement |
|---|---|
| UI-SPLIT-1 | Constants `MIN = 120` px, `SPLIT = 12` px (two 6px bars). `mainEl = splitLeft.parentNode` (the `<main>`). |
| UI-SPLIT-2 | Left drag (`pointerdown` on `#split-left`): capture pointer; `startW = tree width`; `maxW = main.clientWidth - right width - SPLIT - MIN`; on move `w = max(MIN, min(maxW, startW + dx, main.clientWidth - SPLIT - MIN))`; `tree.style.width = w + 'px'`; adds `.dragging`. |
| UI-SPLIT-3 | Right drag: `startW = right width`; `maxW = main.clientWidth - tree width - SPLIT - MIN`; on move `w = max(MIN, min(maxW, startW - dx))`; `setRightPaneWidth(w)` → `right.style.flex = '0 0 auto'; right.style.width = w + 'px'`. |
| UI-SPLIT-4 | On `pointerup`: remove `.dragging`, detach move/up listeners, `saveUiState()`. |
| UI-SPLIT-5 | Double-click `#split-left` → `tree.style.width = '280px'`; double-click `#split-right` → `right.style.flex = '1 1 0'; right.style.width = ''` (right returns to 1:1 with middle); both call `saveUiState()`. |
| UI-SPLIT-6 | Middle pane always flexes (`flex: 1 1 0`) to absorb remaining space; min widths prevent collapsing below 120px. |

### 4.12 UI state persistence (UI-STATE)

`saveUiState()` → `PUT /api/state` JSON body:
```json
{
  "file": "<rel path or null>",
  "expanded": ["<rel dir path>", "..."],
  "treeWidth": 280,
  "rightWidth": 640
}
```
- `expanded` = `summary.title` of every `<details open>` in the tree (rel paths).
- `treeWidth`/`rightWidth` added only when `getBoundingClientRect` exists (browser), rounded.
- Called by: text open success, `showBinaryMessage`, `openImage`, `openChunked`, splitters drag end, splitter double-click resets.
- Restored in `initTree` (see UI-INIT). On reload the previous file is reopened through `openFile`, so image/binary/chunked states are restored too.

---

## 5. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-LIMITS-1 | Plain text read ≤ 2 MB; PUT body ≤ 10 MB; raw/image bytes ≤ 25 MB; `offset`/`limit` range chunks: `limit` clamped to 1..1,048,576 bytes (default 65,536). |
| NFR-PERF-1 | Tree listing is one `readdirSync` per expand (lazy); large trees are not walked on startup. |
| NFR-PERF-2 | Editor typing and toolbar actions debounce preview re-rendering at 150 ms. |
| NFR-PERF-3 | Large files are fetched in 64 KB chunks; scrolling near the bottom (≤200px) triggers the next chunk; completed results are dropped if the selection changed meanwhile. |
| NFR-SEC-1 | All filesystem endpoints validate paths through `safePath`; traversal (`..`, absolute outside root) → 403. |
| NFR-SEC-2 | Responses are `Cache-Control: no-store`. |
| NFR-SEC-3 | No authentication — intended for local single-user use (server listens on all interfaces via `server.listen(port)`). |
| NFR-COMPAT-1 | Node.js ≥ 18 assumed (global `fetch` only in browser; server uses built-ins `http`, `fs`, `path`, `URL`). |
| NFR-COMPAT-2 | UI uses pointer events (`pointerdown`, `setPointerCapture`), CSS `ch` units and flexbox (modern evergreen browsers). |
| NFR-DEGRADE-1 | CDN script/style failures do not break tree/navigation/save; only markdown/HTML preview, highlighting and mermaid degrade. |

---

## 6. Decision tables & flows

### 6.1 Selecting a node

| User action | Handler | Address bar | Breadcrumb | Other effects |
|---|---|---|---|---|
| Click folder summary (closed) | summary click + toggle | folder abs path | parent → folder (active) | expand; fetch children if not loaded |
| Click folder summary (open) | summary click + toggle | folder abs path | parent → folder (active) | collapse; `loadedDirs[path]=false` |
| Click file (text ≤ 2 MB) | `openFile` | file abs path | file's parent folder | editor editable, preview render, save state |
| Click image file | `openImage` | file abs path | parent | preview `<img>`; editor read-only empty |
| Click binary-extension file | `showBinaryMessage` | file abs path | parent | editor read-only message; preview note; state saved |
| Click unknown binary (415) | `showBinaryMessage` | file abs path | parent | same as above (after GET probe) |
| Click text file > 2 MB (413) | `openChunked` | file abs path | parent | first 64 KB, read-only, scroll loads more |
| Click up `←` | `openDir(parent)` | parent folder | … → parent | root when at top level |
| Click `Root` crumb | `openDir('')` | root abs path | `Root` | root tree rebuilt |
| Enter/Go absolute within root | `goToPath` → dir/file flow | target | target | as above |
| Enter/Go outside root or missing | `goToPath` → `fallbackToCurrent` | current folder (+ first md if opened) | current folder | status `Not found: <input>` |

### 6.2 Save guard matrix

| State | `save()` | toolbar insert | editor editable | preview |
|---|---|---|---|---|
| text file | PUT | allowed | yes | markdown/code |
| image | no-op | no-op | read-only (empty) | `<img>` |
| binary placeholder | no-op | no-op | read-only (message) | binary note |
| chunked large file | no-op | no-op | read-only (loaded chunks) | render loaded text |
| nothing open | no-op | no-op | — | — |

### 6.3 State lifecycle

`initTree` → GET state → apply widths → expand `expanded` → open `file` (or auto-pick). Any successful open / binary placeholder / image / chunked / splitter change → `PUT /api/state` with the full payload (`file`, `expanded`, `treeWidth`, `rightWidth`).

---

## 7. Acceptance criteria (current test coverage)

| Requirement area | Verified by |
|---|---|
| `ignored` filtering | `server-functions.test.js` — dotfiles and ignored dirs filtered |
| `safePath` traversal rejection / acceptance | `server-functions.test.js` — `..`, `../etc`, `a/../../b` → null; `bin` inside root ok |
| `buildTree` ordering, lazy flags | `server-functions.test.js` — dirs-first sorted, dirs have `lazy: true`, files do not |
| State roundtrip & default | `server-functions.test.js` |
| `/api/tree` root/subdir/403 | `server-api.test.js` (spawned server, port 18099): `path:''`, `root`, children names, `path:'sub'` children `['notes.md']`, `../..` 403 |
| `/api/file` GET/PUT/404/403 | `server-api.test.js`: GET content, missing 404, escape 403, PUT roundtrip returns relative `path` |
| Binary sniff | `server-api.test.js`: `blob.unknown` (NUL bytes) → 415 `{ binary: true }` |
| Size cap & range reads | `server-api.test.js`: `big.txt` 2.25 MB → 413 with `size`/`max`; `offset=0&limit=1000` → 1000-byte chunk, `nextOffset=1000`, `eof:false`; follow-up chunk at `offset=1000`; `offset=size` → `eof:true`, `content:''` |
| `/api/raw` images | `server-api.test.js`: `pixel.png` → 200, `image/png`, PNG signature; missing → 404; traversal → 403 |
| State endpoint | `server-api.test.js`: GET default, PUT `{ok:true}` |
| UI flows (navigation, address bar, image/binary/chunked modes, splitters, guards) | Verified manually with a DOM-stub harness + headless Chrome screenshots during development (no committed browser tests) |

---

## 8. Known limitations / quirks (as implemented)

- `BINARY_EXT.txt` is `null` → `.txt` opens as editable text (not guarded).
- `drawio` preview branch is a no-op placeholder; the CDN drawio-viewer script is loaded but the UI does not instantiate it.
- `undo` toolbar command returns the selection unchanged (no undo stack).
- `PUT /api/file` does not reject binary writes and has no optimistic concurrency check; last write wins.
- `GET /api/file` without `path` resolves to `root` (directory) → 404 `Not found`.
- `openImage` failure messages are generic (`Failed to open <path>`) because the HEAD probe only exposes HTTP status.
- Binary sniff inspects only the first 8 KB; UTF-16 text files with NUL bytes are classified binary (and thus not editable).
- `HEAD /api/raw` works because the route does not restrict methods (Node suppresses the body for HEAD).
- Server binds via `server.listen(port)` (all interfaces, no host restriction, no TLS).
- Tree uses synchronous `fs` calls (`readdirSync`, `statSync`) on the request path — acceptable for a local tool.
- State file is shared per machine (`/tmp/markdown-explorer-state.json`), not per root.
