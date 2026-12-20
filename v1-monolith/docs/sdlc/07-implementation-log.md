# 07-implementation-log.md — Per-task implementation records

Completed tasks are listed below with code changes and verification status. Each record corresponds to an entry in `docs/sdlc/05-project-tracker.md`.

## C1 — Fix root crash: `loadState()` called with `.then()` despite being synchronous

- **Code change**: `public/index.html` initTree — replaced `loadState().then(function (st) { ... })` with direct `var st = loadState()`.
- **Result**: tree init no longer throws; tree renders; saved state restores correctly.

## C2 — Fix root navigation dead in `openDir('')`

- **Code change**: `public/index.html` openDir — early return after setting crumb/path input when `path === ''`.
- **Result**: `←` up button and root breadcrumb segment work correctly.

## C3 — Fix `curPath` desync in `openFile()`

- **Code change**: `public/index.html` openFile — after loading file, sets `curPath` to parent dir and calls `renderCrumb(curPath)`.
- **Result**: breadcrumb + up button reflect correct path after opening a file.

## C4 — Breadcrumb root labeled `Root`, full path visible, last segment active

- **Code change**: `public/index.html` — header CSS wraps (`flex-wrap: wrap`); `#path-input` styled; `renderCrumb` root segment labeled `Root`; last path segment gets `.active`; breadcrumb is no longer ellipsized/clipped.
- **Result**: user can see full path and recognize which folder is root.

## C5 — Add **Go** button next to path input; shared `goToPath()` for Enter/Go

- **Code change**: `public/index.html` — added `#path-go` button in header markup; introduced `goToPath()` shared by Enter key and Go button click; removed inline duplicated Enter handler.
- **Result**: user can navigate via path input + Enter or mouse click on Go.

## C6 — Invalid-path fallback

- **Code change**: `public/index.html` — `fallbackToCurrent(badPath)`: on path not found, sets status message, fetches current folder tree via `fetchTree(curPath)`, opens the first markdown child if one exists, and calls `openDir(curPath)` to keep UI in sync.
- **Result**: typing an invalid path shows current folder contents + first markdown file instead of an alert/blank screen.

## T1 — Implement toolbar `data-cmd` button handlers

- **Code changes** (`public/index.html`):
  - Added `snippetFor(cmd, sel)` mapping `bold|italic|strike|code|h1|h2|h3|ul|ol|quote|codeblock|link|image|table|hr|undo` to markdown snippets.
  - Added `insertMarkdownAtCursor(cmd)` — reads editor selection, inserts snippet, restores cursor, focuses editor, sets `dirty`, schedules debounced `render()`.
  - Wired click listeners on every `document.querySelectorAll('[data-cmd]')` button → `insertMarkdownAtCursor(cmd)`.
- **Status**: completed. Toolbar buttons no longer UI stubs.

## T2 — Remove redundant double `hljs.highlightElement` loop in `render()`

- **Code changes** (`public/index.html`): removed the post-if/else duplicate `hljs.highlightElement` loop; kept branch-internal highlight loop for plain-text case only.
- **Status**: completed. Single highlight pass per render; behavior identical for all branches.

## T3 — Remove dead code (`fetchJSON`, `getState`, `stateToRestore`, `undoStack`)

- **Code changes** (`public/index.html`):
  - Removed unused `function fetchJSON(url)`.
  - Removed unused `var stateToRestore`.
  - Removed unused `function getState()`.
  - Removed unused `var undoStack` and its reset line in `openFile()`.
- **Status**: completed. No remaining references to removed symbols; `npm test` passes.

## T5 — start.sh defaults root to invocation directory (COMPLETED)

- **Code changes** (start.sh): replaced hardcoded `ROOT="/Users/sri/adhoc-tasks/aws-emulator-floci/floci-terraform-aws-ec2"` with `ROOT="${MARKDOWN_EXPLORER_ROOT:-$PWD}"`. Passing a positional folder arg still overrides (server-side arg parsing).

## T6 — Server exposes absolute root path in `/api/tree` response (COMPLETED)

- **Code changes** (bin/markdown-explorer.js): `/api/tree` response changed from `json(200, {path: rel, children: ...})` to `json(200, {path: rel, root: root, children: ...})`.

## T7 — UI shows actual root location (COMPLETED)

- **Code changes** (public/index.html):
  - Module-level `var rootPath = '';` added next to `curPath`.
  - `initTree()` sets `rootPath = data.root || '';` after fetching root tree; tree root-label displays `data.root || data.path || '/'` (absolute path).
  - `renderCrumb(p)` root segment now `title: rootPath || ''` — hover shows full absolute path. Every `renderCrumb` call rebuilds rootSeg with the current root path.

## T4 — Create test suite under `test/` so `npm test` runs unit + integration tests

- **Prerequisite refactor** (`bin/markdown-explorer.js`):
  - Wrapped `server.listen(...)` in `if (require.main === module)` so requiring the module no longer starts the server.
  - Added `module.exports = { ignored, buildTree, safePath, loadState, saveState }`.
- **Test files created**:
  - `test/server-functions.test.js` — unit tests for `ignored`, `safePath`, `buildTree`, `loadState`/`saveState` (roundtrip + default when absent).
  - `test/server-api.test.js` — integration tests spawning the server on port 18099 with a temp dir: `/api/tree` root+subdir+sorted+lazy+403-escape, `/api/file` GET valid/missing/escape/PUT roundtrip, `/api/state` GET/PUT roundtrip.
- **package.json**: `test` script changed to `node --test test/*.js`.
- **Status**: completed. `npm test` → 7 tests, 7 pass, 0 fail.

## Iteration 2 — 2026-12-19

- **Server relative-path contract + safety**: `safePath()` now returns `null` when the resolved path escapes root; `/api/tree` returns `path` relative (`''` root) with absolute `root`; `/api/file` GET/PUT return relative `path`; added `GET /api/raw?path=` (image bytes, mime by extension, 2 MB cap, 403/404). `test/server-api.test.js` extended with `/api/raw` cases (200 + content-type, 404, 403). `npm test` → 7/7 pass.
- **UI fixes**: defined `loadState()` (fetch `/api/state`), restored missing `</script></body></html>`; relative-path refactor; `buildTreeRoot` resets `loadedDirs`; `expandDir` clears `.indent`; summary click → `setCurrentDir` updates path input + breadcrumb; file click → `setPathInputValue(root/rel)`; `fallbackToCurrent` keeps `Not found: <path>` visible after auto-open.
- **Address toolbar**: `#path-input` is now a `<textarea rows=1>` with auto width `len + 10` ch (36–200) and auto height from `scrollHeight`; re-sized on input and window resize.
- **Images**: `isImage()` + `openImage()` + `renderImage()`; read-only editor; `<img class="image-preview" src="/api/raw?path=...">` in the rightmost pane; `save()`/toolbar no-ops for images; state restore routes via `openFile` → `openImage`.
- **Bug analysis (VSCodeTestWS/chectl.tar.gz)**: the app resolved the clicked node correctly — `/Users/sri/VSCodeTestWS/chectl.tar.gz` does not exist; the file is `/Users/sri/chectl.tar.gz` (root level). It *appeared* nested due to `.file { padding-left: 44px }` vs summary `6px`. Fixed: all rows use `3px 6px`; nesting only via `.indent`. Also `.tar.gz` bypassed the binary guard (loaded 9 bytes "Not Found" into editor) — extended `BINARY_EXT`.
- **Initial auto-open**: prefers first markdown file, else first non-image/non-binary file (avoids binary alert on load).
- **Docs**: `AGENTS.md`, `docs/REQUIREMENTS.md`, `README.md` (project metadata), `docs/sdlc/01-requirements.md` addendum, tracker + this log.
- **Verification**: `npm test` 7/7 pass; DOM-harness simulation 28–30 checks pass; live-check on root `/Users/sri`: folder click → `/Users/sri/VSCodeTestWS`, child click → `/Users/sri/VSCodeTestWS/Java.toml`, clicking root `chectl.tar.gz` → alert (binary, not editable).

## Iteration 3 — 2026-12-19

- **Resizable panes**: layout switched from CSS grid to flexbox; added `.splitter` elements between tree/editor/preview with `pointerdown` drag sizing, `MIN=120px`, clamp against main width, `dblclick` reset, and `saveUiState` persistence (`treeWidth`, `rightWidth` restored in `initTree`). Verified visually via headless Chrome screenshot.
- **Large-file handling** (user report: "File too large" on some files):
  - Root cause: (a) extensionless/unknown binaries (e.g. `minikube-darwin-amd64`, `devspace`, `.pkg`, `.img`) fell through to `/api/file`, hit the 2MB read cap → 413 alert; (b) big text files had no path to view.
  - Server: binary sniff of first 8KB (`isBinaryBuffer`) → 415 `{binary:true}`; range reads via `offset`/`limit` with `readRange` + `utf8SafeLength`; 413 includes `{size, max}`; `/api/raw` cap → 25MB (`MAX_RAW`).
  - UI: `openChunked` (first 64KB, read-only), `loadMoreChunk` on editor scroll near bottom (appends + preserves scrollTop, updates status & preview), `chunkedFile` guards save/toolbar; `formatSize()` for status text; server-binary branch updates address bar + alert.
  - `BINARY_EXT` extended: pkg, img, msi, deb, rpm, apk, vmdk, vdi, ova, qcow2, wasm, pyc, epub, mobi.
- **Tests**: `test/server-api.test.js` extended: `blob.unknown` (NUL bytes) → 415; `big.txt` (2.25MB) → 413 with size/max; ranged chunk reads (content length, nextOffset, eof, empty at offset=size). `npm test` → 7/7 pass; DOM harness 35 checks pass (incl. chunked open/loadMore/save-noop).
- **Live verification**: `/api/file?path=che-patch.yaml&offset=0&limit=10` returns `{content:"kind: CheC", nextOffset:10}`; `minikube-darwin-amd64` → 415.
- **Docs**: AGENTS.md, docs/REQUIREMENTS.md, README.md, docs/sdlc/01-requirements.md addendum, tracker Iteration 3, this log.

## Iteration 4 — 2026-12-19

- Replaced binary alerts with in-pane message: added `var binaryFile = null` + `showBinaryMessage(path)`; editor becomes read-only and displays `Binary file: <path> … cannot be displayed as text`; address bar still shows the clicked file's full path; preview shows binary note via new `binaryFile` branch in `render()`; `save()`/`insertMarkdownAtCursor()` no-op while `binaryFile` set; `openFile` (extension branch + 415 `data.binary` branch) and `openChunked`/`openImage` handle the flag.
- Harness (sim9) 42 checks pass incl.: binary ext → message + no alert + address bar updated + preview note + save no-op; server-sniffed binary → message + no alert. Live check: clicking `/Users/sri/chectl.tar.gz` → address bar `/Users/sri/chectl.tar.gz`, editor message (98 chars), status `Binary file (not editable)`.
- Docs updated: AGENTS.md, docs/REQUIREMENTS.md, README.md, docs/sdlc/01-requirements.md addendum, tracker Iteration 4, this log.

## Docs reorganization — 2026-12-19

- Moved `sdlc/` → `docs/sdlc/`; updated all references (AGENTS.md, README.md, docs/REQUIREMENTS.md, docs/sdlc/*.md, .kilo/skills/markdown-explorer/SKILL.md).
- Added `docs/SPECIFICATION.md` — detailed ID-tagged specification reverse-engineered from the current code (SRV-*, UI-*, NFR-* requirements, decision tables, acceptance criteria, known limitations).
- `docs/REQUIREMENTS.md` rewritten from the current implementation (server endpoints/limits, UI flows, state schema, conventions).

## Requirements consolidation — 2026-12-19

- Cross-verified `docs/REQUIREMENTS.md` (reverse-engineered summary) against `docs/sdlc/01-requirements.md` (draft notes + addenda).
- Rewrote `docs/sdlc/01-requirements.md` as the single consolidated requirements document covering the current code (server endpoints/limits/sniff/range reads, UI layout/flows/state/paging/splitters), with a "Superseded draft notes" list for the stale items.
- Deleted `docs/REQUIREMENTS.md`; updated references in `AGENTS.md`, `README.md`, `docs/SPECIFICATION.md`, `.kilo/skills/markdown-explorer/SKILL.md`. Historical tracker/log rows mentioning the old file are left as-is.
