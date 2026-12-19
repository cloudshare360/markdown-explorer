# Markdown Explorer

Browser-based markdown explorer / editor served by a small Node HTTP server. Three-pane layout: file tree (left), toolbar + textarea editor (middle), live preview (right).

## Project layout

- `bin/markdown-explorer.js` — Node HTTP server. Endpoints: `GET /api/tree?path=...` (lazy, one level; response `{ path, root, children }` — `path` relative, `root` absolute), `GET /api/file?path=...` (raw text; binary content sniff → 415; `offset`/`limit` params return ranged chunks `{ content, offset, nextOffset, size, eof }`; default read cap 2MB → 413 `{ error, size, max }`), `PUT /api/file?path=...` (save, cap 10MB), `GET /api/raw?path=...` (raw bytes with image content-type, 25MB cap), `GET|PUT /api/state`. `safePath()` rejects traversal outside root (403). Serves `public/index.html` at `/`. State persisted to `/tmp/markdown-explorer-state.json`. Ignored dirs: `node_modules`, `.git`, `data`, `build`, `dist`, `target`, `.terraform`, `.kilo`, dotfiles, `*.tfstate*`.
- `public/index.html` — single-page UI: breadcrumb navigation (root labeled `Root`, full path visible, last segment `active`), path-input jump with a **Go** button next to it (textarea that auto-sizes to the path — width `len + 10` ch, wraps to multiple lines when the window is narrow), save (💾 / Ctrl+S), unsaved-changes confirm, marked.js + highlight.js rendering, mermaid and draw.io XML blocks, binary-file guard (archives/office/binaries like pdf/docx/zip/tar/gz/… are not editable — a read-only message is shown in the middle editor pane, no alert; address bar still shows the file's full path).
  - Images (png/jpg/jpeg/gif/svg/bmp/webp/ico/avif) are never loaded into the editor — they render in the rightmost preview pane via `<img src="/api/raw?path=...">` (read-only; save is a no-op).
  - Path input always mirrors the selection: clicking a folder (open or collapse) shows `root/folder`, clicking a file shows `root/folder/file`, clicking a breadcrumb/up/Go/invalid-path updates it too.
  - Invalid path (Enter/Go with a path that is not a folder or file, or outside the server root): show the current folder's path, list its files/folders, and render the first markdown file in the current folder if one exists (status line shows `Not found: <path>`).
  - Root navigation: `←` goes to root; breadcrumb root segment labeled `Root`.
  - Tree indentation: folder rows and file rows share the same base padding; nesting depth comes only from `.indent`, so root-level files align with root-level folders and children sit visibly deeper.
  - Resizable panes: `.splitter` bars (`#split-left`, `#split-right`) between tree/mid/right; drag to resize, min 120px per pane, double-click resets; widths persisted in `/api/state` (`treeWidth`, `rightWidth`).
  - Large text files (>2MB): opened read-only in paged mode — first 64KB chunk via `/api/file?offset=0&limit=65536`, scrolling the editor near the bottom loads the next chunk (`loadMoreChunk`); status shows `Large file (size) — read-only, loaded X (scroll for more)`; save/toolbar disabled while chunked.
  - Server-detected binaries (415 `{ binary: true }`, e.g. extensionless executables): same as extension-based binary — read-only message in the middle editor pane (`showBinaryMessage`), preview note, status `Binary file (not editable)`; address bar shows the clicked file's full path; save/toolbar are no-ops.
- `docs/sdlc/` — SDLC artifacts pipeline: `README.md` (update policy), `01-requirements.md` (single source of truth for functional/UI/server requirements), `02-analysis.md`, `03-design.md`, `04-tasks.md`, `05-project-tracker.md`, `06-execution-plan.md`, `07-implementation-log.md`. User inputs are evaluated against `docs/sdlc/01-requirements.md` first; downstream docs are derived from it.
- `docs/SPECIFICATION.md` — detailed ID-tagged specification (reverse-engineered from code; companion to `docs/sdlc/01-requirements.md`).
- `start.sh` / `stop.sh` — lifecycle scripts.
- `package.json` — package manifest (no runtime deps; server uses Node built-ins).

## Running

- `npm start` → `node bin/markdown-explorer.js` → http://localhost:8088 (root = cwd)
- `npm run dev` → `nodemon bin/markdown-explorer.js` (auto-restart on server file changes)
- `./start.sh` — same, defaults root to `$PWD` (the directory where `start.sh` is run); override via `MARKDOWN_EXPLORER_ROOT` env var
- `node bin/markdown-explorer.js [folder] [-p port]` — custom root/port
- `./stop.sh` — stop the pid-file server, nodemon dev server, or anything listening on port 8088

## Testing

- `npm test` → `node --test test/*` (unit + integration tests under `test/`)

## Conventions

- Do not add comments to code unless asked.
- Keep UI polish inside the `<style>` block of `public/index.html`; no external CSS build step.
- Binary extensions (`BINARY_EXT`) must never be loaded into the editor as editable text — show a read-only binary message in the middle editor pane instead (no alert); images render in the rightmost preview pane via `/api/raw` (read-only).
- Tree loading is lazy (one level per expand); dirs marked `lazy` load children on demand.
- Tree rows (folders and files) share the same base padding; nesting comes only from `.indent` (do not hard-code extra padding on `.file`).
- State (open file + expanded dirs) saved/restored via `/api/state`.
- Editor input debounced at 150ms before preview re-render.
