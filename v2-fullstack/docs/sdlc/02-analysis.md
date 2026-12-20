# 02-analysis.md — Reverse-Engineered Per-Module Behavior Analysis (v2-fullstack)

Analysis of each v2-fullstack module, derived from source. Backend first, then frontend.

## Backend (`backend/`)

### Entry & CLI
- `backend/bin/markdown-explorer.js` — shebang; `require('../src/cli').main(process.argv.slice(2))`. Thin entry.
- `backend/src/cli.js` — `parseArgs(args)`: defaults `port=8088`, `root=process.cwd()`; `-p`/`--port` consumes next as int; `-h`/`--help` sets flag (main prints usage, exits 0); any other arg → `root = path.resolve(a)` (last wins). `main(args)` builds server via `createServer(root)`, listens, logs `markdown-explorer serving <root> on http://localhost:<port>`, returns server. Exports `{ parseArgs, main }`.

### App / router
- `backend/src/app.js` — `createRequestHandler(root)` returns `(req,res)`: parses `new URL(req.url, 'http://localhost')`, dispatches `/api/tree`→`handleTree`, `/api/state`→`handleState`, `/api/file`→`handleFile`, `/api/raw`→`handleRaw`, else `handleStatic`. `createServer(root)` = `http.createServer(handler)`. Exports `{ createRequestHandler, createServer }`.

### Lib
- `backend/src/lib/constants.js` — `IGNORE_DIRS` (Set), `MAX_READ` (2 MB), `MAX_WRITE` (10 MB), `MAX_RAW` (25 MB), `PROBE_BYTES` (8192), `STATE_FILE`, `RAW_TYPES` (image map), `STATIC_TYPES` (MIME map). Exports all.
- `backend/src/lib/content.js` — `isBinaryBuffer(buf)`: empty→false; `buf.includes(0)`→true; else control-byte ratio (`b<7 || (b>14 && b<32)`) > 0.3 → binary. `readRange(file,start,length,cb)`: opens fd, loops `fs.read` in ≤64 KB chunks, concatenates, closes fd, `cb(err, Buffer)`. `utf8SafeLength(buf, atEof)`: if `atEof` or empty → full length; else scan up to last 3 continuation bytes (`0x80..0xBF`) back to a lead byte, determine needed length (2/3/4 via lead mask), if incomplete trim to lead index, else full. Exports all three.
- `backend/src/lib/paths.js` — `safePath(root, rel)`: falsy → root; `abs = path.resolve(root, rel)`; `rootPrefix` root with trailing sep; return null if `abs !== root && !abs.startsWith(rootPrefix)`. Exports `{ safePath }`.
- `backend/src/lib/respond.js` — `send(res, code, body, type)`: `writeHead` with `Content-Type` + `Cache-Control: no-store`, `res.end(body)`. `json(res, code, obj)`: `send` with `application/json` and `JSON.stringify`. Exports `{ send, json }`.
- `backend/src/lib/state.js` — `loadState()`: try parse `STATE_FILE`, catch → `{ file:null, expanded:[] }`. `saveState(state)`: `fs.writeFileSync(STATE_FILE, JSON.stringify(state))`. Exports both.
- `backend/src/lib/tree.js` — `ignored(name)`: dot-prefix / `IGNORE_DIRS.has` / tfstate names / `/\.tfstate/` → true. `buildTree(dir, rel, lazy)`: `readdirSync(dir, {withFileTypes:true})` (catch → `[]`), filter ignored, sort dirs-first then `localeCompare`, map dirs `{type:'dir',name,path,lazy}` and files `{type:'file',name,path}`, skipping symlinks/other. Exports `{ ignored, buildTree }`.

### Routes
- `backend/src/routes/tree.js` — `handleTree(req,res,{root,url})`: `rel = url.searchParams.get('path') || ''`; `safePath` → 403; `statSync` → 400 `Not a directory` if not dir, else 200 `{ path: path.relative(root,abs), root, children: buildTree(abs, relOut, true) }`; statSync throw → 404 `{ error: String(e) }`. (Note: uses `statSync` here, async in file route.)
- `backend/src/routes/file.js` — `handleFile(req,res,{root,url})`: `rel = url.searchParams.get('path')`; `safePath` → 403. GET: `fs.stat` (err or not file → 404 `Not found`); read probe 8 KB (err → 500); binary probe → 415 `{ error:'Binary file not editable', binary:true }`; range mode if `offset` or `limit` present (offset clamp ≥0, limit clamp 1..1 MB default 65536; `offset >= size` → 200 `{content:'', offset, nextOffset:size, size, eof:true}`; else readRange min(limit, size-offset), `atEof`, `utf8SafeLength`, fallback safeLen=buf.length when 0, 200 with `content` utf8, `nextOffset = offset + safeLen`, `eof = offset+safeLen >= size`); plain mode: `size > MAX_READ` → 413 `{ error:'File too large', size, max }`, else `fs.readFile` utf8 → 200 `{ path, content }`. PUT: accumulate body, destroy+tooBig when > MAX_WRITE (end → 413 `Too large`), else `fs.writeFile` utf8 → 200 `{ ok:true, path: path.relative(root,abs), bytes: body.length }` (err → 500). Other → 405. Exports `{ handleFile }`.
- `backend/src/routes/raw.js` — `handleRaw(req,res,{root,url})`: safePath → 403; stat (err/not file → 404 `Not found`); `size > MAX_RAW` → 413 `File too large`; `fs.readFile` → 200 raw bytes with `RAW_TYPES[extname] || 'application/octet-stream'` (err → 500). Any method. Exports `{ handleRaw }`.
- `backend/src/routes/state.js` — `handleState(req,res)`: GET → 200 `loadState()`; PUT accumulate body → `JSON.parse` then `saveState` → 200 `{ ok:true }`, parse error → 400 `{ error }`; other → 405. Exports `{ handleState }`.
- `backend/src/routes/static.js` — `handleStatic(req,res,{url})`: `/favicon.ico` → 204; else decode pathname (`/`→`index.html`), `resolveStatic` against `FRONTEND_DIR` (path.join(__dirname,'..','..','..','frontend')) with traversal guard → 403 `Forbidden`; stat (err/not file → 404 `Not found`); readFile → 200 with `STATIC_TYPES[ext] || 'application/octet-stream'` (err → 500 `Read failed`). Exports `{ handleStatic, FRONTEND_DIR }`.

## Frontend (`frontend/`)

### Bootstrap (`index.html` + `main.js`)
- `index.html` loads CDN `marked`, `highlight.min.js`, `mermaid`, `drawio-viewer`, then `<script type="module" src="/js/main.js">`.
- `frontend/js/main.js` — imports `dom/state` from `state.js`, wires: `#path-input` Enter→`goToPath`, input/resize→`resizePathInput`; `#path-go` click→`goToPath`; toolbar `[data-cmd]` click→`insertMarkdownAtCursor`; `#editor` input→`dirty=true`, status, debounced 150ms `render`; `#editor` scroll→near-bottom (`scrollTop+clientHeight >= scrollHeight-200`) & chunked & !loading & !eof → `loadMoreChunk`; `#save` click→`save`; `#btn-up` click→up one level (or root); Ctrl/Cmd+S→`save`; `beforeunload` confirm if dirty; then `initSplitters(); initTree();`.

### Modules
- `frontend/js/state.js` — central `dom` (element refs) and `state` object: `current`, `dirty`, `chunkedFile`, `binaryFile`, `CHUNK_SIZE` (re-export from config), `renderTimer`, `loadedDirs`, `curPath`, `rootPath`, `treeBase`.
- `frontend/js/config.js` — constants `CHUNK_SIZE=65536`, `EXT_ICON`, `EXT_LANG`, `FOLDER_CLOSED/OPEN`, `FILE_ICON`, `BINARY_EXT` (with `txt:null`).
- `frontend/js/utils.js` — `setStatus`, `displayPath`, `normalizeRel`, `formatSize`, `escapeHtml`, `el` (element factory), `resizePathInput`.
- `frontend/js/logic.js` — `extOf` (lowercase ext), `isMarkdown`, `isImage`, `isBinaryExt` helpers.
- `frontend/js/api.js` — `fetchTree`, `fetchFile`, `fetchChunk`, `putFile` (text/plain), `rawUrl` (returns `/api/raw?path=` string).
- `frontend/js/tree.js` — `initTree`, `openDir` (lazy fetch children, toggle `<details>`/`<summary>`, `markActive`), `markActive`.
- `frontend/js/navigation.js` — `goToPath` (breadcrumb/path-input jump, invalid → status message).
- `frontend/js/address.js` — `setCurrentDir`, `setPathInputValue`, `resizePathInput`, breadcrumb/`#crumb-nav` update, `#btn-up`.
- `frontend/js/toolbar.js` — `insertMarkdownAtCursor(cmd)` inserts at cursor/selection, marks dirty.
- `frontend/js/splitters.js` — `initSplitters` (col-resize drag on `#split-left`/`#split-right`, double-click reset).
- `frontend/js/store.js` — `saveUiState` persists `{ file, expanded }` via `/api/state` PUT.
- `frontend/js/files.js` — `showBinaryMessage`, `openFile` (image→openImage; binary ext→showBinaryMessage; dirty confirm; `fetchFile` → 413/415 handling: large→`openChunked`, binary→showBinaryMessage, error→alert, else load content, reset chunked, set current/editor/status/markActive/render/saveUiState), `updateChunkStatus`, `loadMoreChunk` (fetch next CHUNK_SIZE at `nextOffset`, append preserving scroll, update chunk state, render, guard stale), `openChunked` (fetch first chunk, read-only, set chunkedFile, status, render, saveUiState), `openImage` (HEAD `/api/raw` check, read-only, `renderImage`), `save` (no-op for image/chunked/binary; `putFile`, status or alert).
- `frontend/js/preview.js` — `renderImage` (`<img class="image-preview" src=rawUrl>`), `render` (image→renderImage; binaryFile→note; markdown→`marked.parse` + `handleMermaid`; drawio→noop; other BINARY_EXT→note; else highlight code block, skipping `hljs.highlightElement` when `state.chunkedFile`), `handleMermaid` (replace `pre code.language-mermaid` with `.mermaid` div, `mermaid.run()`).
- `frontend/js/main.js` wiring as above; editor scroll triggers chunk loading; debounce 150ms.

## Tests (`test/`)
- `backend/test/unit/cli.test.js`, `content.test.js`, `paths.test.js`, `routes.test.js`, `state.test.js`, `tree.test.js` — Jest unit coverage of lib/routes/cli.
- `backend/test/features/api.feature` + `steps/api-steps.js` + `support/{world,hooks}.js` — Cucumber API scenarios.
- `frontend/test/unit/logic.test.js` — Jest for `logic.js`.
- `frontend/test/e2e/app.spec.js` + `start-server.cjs` — Playwright E2E (10 tests) against fixture root.