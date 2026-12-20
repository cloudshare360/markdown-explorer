# 01-requirements.md — Functional / UI / Server Requirements (v2-fullstack)

Reverse-engineered from the current v2-fullstack implementation (`backend/bin/markdown-explorer.js`, `backend/src/{cli,app}.js`, `backend/src/lib/*`, `backend/src/routes/*`, `frontend/index.html`, `frontend/js/*`, `backend/test/unit/*`, `frontend/test/unit/logic.test.js`, `frontend/test/e2e/app.spec.js`). Cross-verified with the implementation; supersedes the earlier v1 draft notes. Detailed ID-tagged spec: `docs/SPECIFICATION.md`.

## Overview

Browser-based markdown explorer / editor. A Node HTTP server (Node built-ins only, no framework) serves a single-page app (`frontend/index.html` + ES-module frontend `frontend/js/*`) at `http://localhost:8088`. Three-pane layout: file tree (left), toolbar + textarea editor (middle), live preview (right). State persisted to `/tmp/markdown-explorer-state.json`.

## Running & configuration

- `npm start` → `node backend/bin/markdown-explorer.js` → `http://localhost:8088`, root = `process.cwd()`.
- `npm run dev` → `nodemon backend/bin/markdown-explorer.js` (auto-restart).
- `node backend/bin/markdown-explorer.js [folder] [-p port]` — `-p`/`--port` sets port (default 8088); `-h`/`--help` prints `Usage: markdown-explorer [folder] [-p port]`, exits 0; any other arg → `root = path.resolve(arg)` (last wins). Default `root = process.cwd()`.
- `./start.sh` / `./stop.sh` (at `v2-fullstack/`) — background start/stop (pid file `/tmp/markdown-explorer.pid`, log `/tmp/markdown-explorer.log`), port 8088, root defaults to launch dir (`$PWD`) or `MARKDOWN_EXPLORER_ROOT`.
- Server listens only when `require.main === module` (via `backend/bin/markdown-explorer.js` → `backend/src/cli.js` `main`); requiring the module does not start a listener. Startup log `markdown-explorer serving <root> on http://localhost:<port>`.

## Server requirements (`backend/`)

### Constants (`backend/src/lib/constants.js`)
- `IGNORE_DIRS` = Set{node_modules, .git, data, build, dist, target, .terraform, .kilo}
- `MAX_READ` = 2 MB (plain GET cap), `MAX_WRITE` = 10 MB (PUT cap), `MAX_RAW` = 25 MB (`/api/raw` cap), `PROBE_BYTES` = 8192
- `STATE_FILE` = `/tmp/markdown-explorer-state.json`
- `RAW_TYPES`: image extensions → content types; fallback `application/octet-stream`
- `STATIC_TYPES`: `.html/.css/.js/.json/.svg/.png/.ico` → MIME types; fallback `application/octet-stream`

### Path safety (`backend/src/lib/paths.js`)
- `safePath(root, rel)`: falsy `rel` → `root`; `abs = path.resolve(root, rel)`; returns `null` when `abs !== root && !abs.startsWith(root + path.sep)` (root separator-guarded). `null` → `403 { error: 'Forbidden path' }`.

### Listing & filtering (`backend/src/lib/tree.js`)
- `ignored(name)`: true when name starts with `.`, ∈ `IGNORE_DIRS`, is `terraform.tfstate`/`terraform.tfstate.backup`, or matches `/\.tfstate/`.
- `buildTree(dir, rel, lazy)`: one-level `readdirSync({ withFileTypes: true })` (`[]` on error), filter `ignored`, sort dirs-first then `localeCompare`, emit dirs `{ type:'dir', name, path, lazy }` and regular files `{ type:'file', name, path }`; `path = rel ? rel + '/' + name : name`.

### Content classification & ranged reads (`backend/src/lib/content.js`)
- `isBinaryBuffer(buf)`: empty → false; contains NUL (`0`) → true; else binary when >30% of bytes satisfy `b < 7 || (b > 14 && b < 32)`.
- `readRange(file, start, length, cb)`: positional `fs.read` in ≤64 KB chunks, concatenates buffers.
- `utf8SafeLength(buf, atEof)`: when `!atEof`, trims an incomplete trailing UTF-8 sequence so `nextOffset` is byte-exact and chunk concatenation is lossless.

### HTTP response conventions (`backend/src/lib/respond.js`)
- Every response carries `Cache-Control: no-store`. JSON: `application/json` + `JSON.stringify`. Errors: `{ error: <string>, ... }`.

### Endpoints

| Endpoint | Method | Params | Behavior |
|---|---|---|---|
| `/api/tree` | GET | `?path=` (rel, optional; absolute inside root accepted) | `200 { path, root, children }` — one lazy level; 403 outside root; 400 `Not a directory`; 404 on stat error. |
| `/api/file` | GET | `?path=` (+ optional `offset`, `limit`) | Probe binary (first 8 KB) → 415 `{ error:'Binary file not editable', binary:true }`. **Range mode** (either `offset` or `limit` present): `200 { path, content, offset, nextOffset, size, eof }`, `limit` clamped 1..1 MB (default 65536), UTF-8-safe, `offset >= size` → `{ content:'', eof:true }`; bypasses 2 MB cap. **Plain mode**: `size > MAX_READ` → `413 { error:'File too large', size, max }`; else `200 { path, content }`. 403 outside root, 404 `Not found`, 500 read error. |
| `/api/file` | PUT | `?path=` + `text/plain` body | Body ≤ 10 MB (else 413 `Too large`, request destroyed); `fs.writeFile(abs, body, 'utf8')` → `200 { ok:true, path, bytes }`. 403 outside root; 500 write error. No binary sniff on PUT. |
| `/api/raw` | GET | `?path=` | Raw bytes with content type from `RAW_TYPES`; 403 outside root; 404 missing/not file; 413 when `size > 25 MB`; else octet-stream. |
| `/api/state` | GET | — | Returns parsed `STATE_FILE` (default `{ file: null, expanded: [] }`). |
| `/api/state` | PUT | JSON body | Stores JSON verbatim → `200 { ok:true }`; invalid JSON → `400 { error }`; no schema/size validation. |
| `/` or `/index.html` or any static file | GET | — | Serves from `frontend/` (`STATIC_TYPES` MIME); `/` → `index.html`; 404 `Not found`; 403 outside frontend dir; `/favicon.ico` → `204`. |
| any other | any | — | `404` text `Not found` (static fallback). |
| `/api/file`, `/api/state` | other methods | — | `405 { error: 'Method not allowed' }`. |

### State helpers (`backend/src/lib/state.js`)
- `loadState()` synchronous: parse `STATE_FILE`; any error → `{ file: null, expanded: [] }`.
- `saveState(state)` synchronous: `JSON.stringify` write to `STATE_FILE`.

## UI requirements (`frontend/`)

### Layout & modules (`frontend/index.html` + `frontend/js/*.js`)
- 3-pane grid: tree (fixed 280px, min 120px) | toolbar + editor | preview. Splitters (`#split-left`/`#split-right`, 6px col-resize) resize tree pane; double-click resets.
- Header: title, `#btn-up` (←), `#path-input` (textarea, auto-sized), `#path-go` (Go), `#crumb-nav`, `#status`, `#save` (Save).
- Editor: `<textarea id="editor">`; `input` → debounced 150ms `render()`; `dirty` flag; Ctrl/Cmd+S saves; `beforeunload` confirm when dirty.
- Preview: `marked.parse` for markdown; `hljs.highlightElement` for non-chunked code blocks (skipped when `state.chunkedFile` to avoid main-thread blocking); `language-mermaid` → mermaid; `drawio` → drawio viewer; binary → note div; images → `<img>` via `/api/raw`.
- Tree rows (`summary`, `.file`, `.loading`) share base padding; nesting via `.indent` only. Lazy loading one level per expand; dirs marked `lazy`.
- Large text files (>2 MB): opened read-only in paged mode; first 64 KB chunk loads, scrolling near bottom loads the next chunk; `hljs.highlightElement` skipped for chunked files.

### State & maps (`frontend/js/config.js`, `state.js`, `store.js`)
- Globals via `state.js`: `current`, `dirty`, `chunkedFile` (`null` or `{ path, nextOffset, size, eof, loading }`), `binaryFile`, `CHUNK_SIZE = 65536`, `renderTimer`, `loadedDirs`, `curPath`, `rootPath`, `treeBase`.
- `EXT_ICON`, `EXT_LANG` (tf/hcl→hcl, json, yml/yaml→yaml, sh→bash, js→javascript, py→python, html/xml→xml, css), `FOLDER_OPEN`/`FOLDER_CLOSED`/`FILE_ICON`, `BINARY_EXT` (with `txt: null`).
- `logic.js`: `extOf`, `isMarkdown`, `isImage`, `displayPath`, `normalizeRel`, `formatSize`, `escapeHtml`, `el`.
- `api.js`: `fetchTree`, `fetchFile`, `fetchChunk`, `putFile`, `rawUrl`.
- `store.js`: `saveUiState` persists open file + expanded dirs via `/api/state`.

## Non-functional requirements (NFR)
- No runtime dependencies/framework; no build step.
- Path traversal outside root rejected (403).
- Binary files never loaded into editor as editable text (read-only message; images render via `/api/raw`, read-only).
- Large files (>2 MB) paged read-only (first 64 KB, scroll loads next) to avoid blocking.
- Editor input debounced 150ms before preview re-render.

## Out of scope of the implementation
Authentication, multi-user, file creation/deletion/rename, directory watching, WebSocket push, write conflict detection, server-side markdown rendering.

## Stale items from earlier drafts
- v1 references (`bin/markdown-explorer.js`, `public/index.html`) superseded by v2-fullstack paths (`backend/bin/markdown-explorer.js` → `backend/src/`, `frontend/index.html` + `frontend/js/*`).
- v2 has split server into `app.js` (router) + `routes/*` + `lib/*` modules; v1 was a single monolithic file.
