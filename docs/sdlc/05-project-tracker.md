# 05-project-tracker.md — Task statuses

Statuses: `pending` — not started, `in_progress` — actively working, `completed` — finished + tests pass, `blocked` — waiting on external factor.

## Task statuses

| ID | Description | Status | Owner | Notes |
|----|-----|--------|-------|-------|
| C1 | Fix root crash: `loadState()` called with `.then()` despite being synchronous | completed | agent | Applied in public/index.html |
| C2 | Fix root navigation dead in `openDir('')` | completed | agent | Early return at root |
| C3 | Fix `curPath` desync in `openFile()` | completed | agent | `curPath` synced with breadcrumb |
| C4 | Breadcrumb root labeled `Root`, full path visible, last segment `active`, header wraps | completed | agent | CSS + `renderCrumb` updated |
| C5 | Add **Go** button next to path input; shared `goToPath()` for Enter/Go | completed | agent | `#path-go` + `goToPath()` |
| C6 | Invalid-path fallback: show current folder, list files, render first markdown file | completed | agent | `fallbackToCurrent(badPath)` |
| T1 | Implement toolbar `data-cmd` button handlers (insert markdown at cursor/selection) | completed | agent | `snippetFor()` + `insertMarkdownAtCursor()` + click wiring |
| T2 | Remove redundant double `hljs.highlightElement` loop in `render()` | completed | agent | Second loop removed; branch-internal loop kept |
| T3 | Remove dead code (`fetchJSON`, `getState`, `stateToRestore`, `undoStack`) | completed | agent | All four removed; `openFile` reset line removed |
| T4 | Create test suite under `test/` so `npm test` runs unit + integration tests | completed | agent | 7/7 `npm test` pass |
| T5 | start.sh defaults root to the invocation directory (`$PWD`) | completed | agent | `start.sh` `ROOT="${MARKDOWN_EXPLORER_ROOT:-$PWD}"`; verified default and override |
| T6 | Server exposes absolute root path in `/api/tree` response (`root` field) | completed | agent | added `root` to tree JSON response; integration test asserts `data.root === tmpdir` |
| T7 | UI shows actual root location: tree root-label + breadcrumb title | completed | agent | `rootPath` var set in initTree; root label shows absolute path; crumb root title set |

## Verification summary

- `npm test` → 7 tests, 7 pass, 0 fail (unit + integration).
- Server starts normally (`node bin/markdown-explorer.js`), and module can be required without auto-listen (exports: `ignored`, `buildTree`, `safePath`, `loadState`, `saveState`).
- All tasks completed → end-to-end implementation loop closed.


## Iteration 2 — 2026-12-19

| ID | Task | Status | Owner | Notes |
|---|---|---|---|---|
| I2-1 | Server safePath containment check + relative-path API contract (`/api/tree`, `/api/file`) | completed | agent | 403 outside root; tests 7/7 |
| I2-2 | UI relative-path refactor (`curPath` relative, `''` = root; `displayPath` for absolute display) | completed | agent | `rootPath` = `data.root` |
| I2-3 | Fix missing `loadState()` definition and `</script></body></html>` tags in `index.html` | completed | agent | page was dead (script parse / ReferenceError) |
| I2-4 | Directory click/expand: reset `loadedDirs` on rebuild, clear `.indent` before render | completed | agent | avoids empty re-expand |
| I2-5 | Address bar mirrors clicks on folders (open/collapse) and files (full file path) | completed | agent | `setCurrentDir` + summary click listener |
| I2-6 | Path input auto-size: textarea, width `len + 10` ch, multi-line wrap, resize listener | completed | agent | `.image-preview` CSS added too |
| I2-7 | Image preview in rightmost pane via `/api/raw` | completed | agent | read-only; save no-op; integration tests added |
| I2-8 | Tree indentation fix: shared base padding; nesting via `.indent` only | completed | agent | root files previously at 44px looked nested |
| I2-9 | Extend `BINARY_EXT` (tar/gz/tgz/7z/rar/… + media/fonts/executables) | completed | agent | `.tar.gz` no longer opens in editor |
| I2-10 | Docs updated (`AGENTS.md`, `docs/REQUIREMENTS.md`, `README.md`, SDLC) | completed | agent | README project metadata added |

## Iteration 3 — 2026-12-19

| ID | Task | Status | Owner | Notes |
|---|---|---|---|---|
| I3-1 | Resizable pane splitters (`#split-left`, `#split-right`) with drag + double-click reset | completed | agent | min 120px; flexbox main |
| I3-2 | Persist pane widths in `/api/state` (`treeWidth`, `rightWidth`) | completed | agent | restore in `initTree` |
| I3-3 | Server binary content sniff (415 `{binary:true}`) for extensionless/unknown binaries | completed | agent | fixes misleading "File too large" |
| I3-4 | Range reads on `/api/file` (`offset`/`limit`, UTF-8-safe `nextOffset`, 413 carries `size`/`max`) | completed | agent | `readRange` + `utf8SafeLength` |
| I3-5 | UI paged mode for large text files: 64KB first page, scroll-to-load-more, read-only, status | completed | agent | `openChunked`, `loadMoreChunk`, scroll listener |
| I3-6 | `/api/raw` cap raised 2MB → 25MB; `BINARY_EXT` extended (pkg/img/msi/…) | completed | agent | large screenshots preview |
| I3-7 | Integration tests: binary sniff, 413 size/max, ranged chunks | completed | agent | `npm test` 7/7 |
| I3-8 | Docs updated (AGENTS, REQUIREMENTS, README, SDLC) | completed | agent | |

## Iteration 4 — 2026-12-19

| ID | Task | Status | Owner | Notes |
|---|---|---|---|---|
| I4-1 | Binary/unrenderable files: show read-only message in middle editor pane instead of alert | completed | agent | `showBinaryMessage()`; address bar keeps full file path |
| I4-2 | `binaryFile` guards (save, toolbar) + preview note + restore from state | completed | agent | no alert; status `Binary file (not editable)` |
| I4-3 | Docs updated (AGENTS, REQUIREMENTS, README, SDLC) | completed | agent | |
