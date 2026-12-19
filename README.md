# Markdown Explorer

Browser-based markdown explorer and editor served by a small Node HTTP server. Three-pane layout: file tree (left), toolbar + textarea editor (middle), live preview (right).

## Project metadata

| Field | Value |
|---|---|
| Name | `markdown-explorer` |
| Version | 1.0.0 |
| Description | Browser markdown explorer/editor: file tree left, toolbar editor middle, live preview right |
| License | MIT |
| Runtime | Node.js (built-in `http`, `fs`, `path` — no runtime dependencies) |
| Dev dependencies | `nodemon` (dev server / auto-restart) |
| CLI binary | `markdown-explorer` → `bin/markdown-explorer.js` |
| Default URL | http://localhost:8088 |
| Published files | `bin`, `public` |
| State file | `/tmp/markdown-explorer-state.json` |

## Features

- Lazy one-level file tree with directory expand/collapse
- Breadcrumb navigation (root labeled `Root`, full path visible, last segment `active`)
- Path input jump (Enter or **Go**) for folders and files, absolute or relative; the address bar auto-sizes to the full path (width `len + 10` ch, wraps to multiple lines when narrow) and mirrors every folder/file click
- Invalid-path fallback: shows current folder, lists its entries, renders first markdown file
- Save with 💾 button or Ctrl/Cmd+S, unsaved-changes confirm
- Live preview: marked.js + highlight.js, mermaid blocks, draw.io viewer, binary-file note
- Image preview: png/jpg/jpeg/gif/svg/bmp/webp/ico/avif render read-only in the rightmost preview pane via `/api/raw`
- Markdown toolbar: undo, bold, italic, strike, code, headings, lists, quote, code block, link, image, table, hr
- Binary files (archives, office docs, media, executables — e.g. pdf/docx/zip/tar/gz/…; plus images) are never editable: images render in the preview pane; other binaries show a read-only binary message in the middle editor pane (no alert) while the address bar keeps the file's full path
- Tree indentation: folder and file rows share the same base padding; nesting comes only from `.indent`
- Resizable panes: drag the splitters between tree / editor / preview (min 120px per pane, double-click resets); widths persisted in `/api/state`
- Large text files (>2 MB) open read-only in paged mode: first 64 KB page loads, scrolling near the bottom appends the next chunk (status shows loaded size)
- Server binary sniff (first 8 KB): extensionless/unknown binaries are rejected as `Binary file not editable` (415) instead of "too large"
- Path traversal blocked: requests outside the root return 403
- Editor input debounced at 150 ms before preview re-render
- Layout state (open file, expanded dirs, pane widths) persisted via `/api/state`

## Project layout

```
bin/markdown-explorer.js   Node HTTP server (CLI: [folder] [-p port])
public/index.html          Single-page UI (all styles inline in <style>)
start.sh / stop.sh         Lifecycle scripts
test/                      Unit + integration tests (node:test)
docs/SPECIFICATION.md      Detailed ID-tagged specification (reverse-engineered from code)
docs/sdlc/                 SDLC artifacts (01-requirements → analysis → design → tasks → log)
AGENTS.md                  Agent/project conventions
package.json               Manifest (scripts, bin, devDependencies)
```

## Running

```bash
npm start                                  # http://localhost:8088, root = cwd
./start.sh                                 # root = $PWD (launch dir)
MARKDOWN_EXPLORER_ROOT=/path ./start.sh    # explicit root
node bin/markdown-explorer.js [folder] [-p port]
./stop.sh                                  # stops start.sh or nodemon instance
```

Development mode (auto-restart on file changes):

```bash
npm run dev                                # nodemon bin/markdown-explorer.js
```

## HTTP API

| Endpoint | Method | Behavior |
|---|---|---|
| `/api/tree?path=` | GET | Lazy one-level listing → `{ path, root, children }`; `path` relative (`''` = root), `root` absolute |
| `/api/file?path=` | GET | Read file → `{ path, content }`; read cap 2 MB (413 with `size`/`max`); binary sniff → 415 `{ binary: true }`; `offset`/`limit` return a chunk `{ path, content, offset, nextOffset, size, eof }` |
| `/api/file?path=` | PUT | Save file body → `{ ok, path, bytes }`; write cap 10 MB |
| `/api/raw?path=` | GET | Raw bytes with image content-type; used by image preview (25 MB cap); 403 outside root |
| `/api/state` | GET/PUT | Read/persist `{ file, expanded, treeWidth, rightWidth }` |
| `/` | GET | Serves `public/index.html` |

Ignored names: dotfiles, `node_modules`, `.git`, `data`, `build`, `dist`, `target`, `.terraform`, `.kilo`, `*.tfstate*`.

## Testing

```bash
npm test                                   # node --test test/*.js
```

- `test/server-functions.test.js` — unit tests (`ignored`, `safePath`, `buildTree`, state)
- `test/server-api.test.js` — integration tests against a spawned server

## Conventions

- No comments in code unless asked
- UI polish stays in the `<style>` block of `public/index.html`; no external CSS build
- Binary extensions never reach the editor — alert instead
- Tree loading is lazy; dirs marked `lazy` load children on demand
- State saved/restored via `/api/state`
