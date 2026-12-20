# 03-design.md — Architecture & Design (reverse-engineered)

## System overview

```
┌────────────────────────── Browser ───────────────────────────┐
│  public/index.html (single page, vanilla JS, no framework)   │
│                                                              │
│  ┌─ Tree ──┐  ┌─ Mid ──────────────┐  ┌─ Preview ─────────┐  │
│  │ lazy    │  │ #toolbar (stubs)  │  │ marked.js         │  │
│  │ <details>│  │ #editor textarea  │  │ highlight.js      │  │
│  │ /summary│  │ debounced render  │  │ mermaid.js        │  │
│  └─────────┘  └───────────────────┘  │ drawio-viewer     │  │
│                                      └───────────────────┘  │
│         fetch() ⇄ /api/tree /api/file /api/state            │
└──────────────────────────────────────────────────────────────┘
                        │
┌──────────────────── Server (Node http) ─────────────────────┐
│ bin/markdown-explorer.js — pure Node built-ins, no deps     │
│ safePath() guard ⇄ fs.readdirSync/stat/readFile/writeFile   │
│ State: /tmp/markdown-explorer-state.json                    │
└─────────────────────────────────────────────────────────────┘
```

## Server design decisions (as built)

1. **Zero runtime dependencies** — `http`, `fs`, `path` only. Serves one static HTML file; all dynamics via JSON APIs.
2. **Path containment model** — a single `safePath()` choke point converts a relative path to absolute and verifies prefix `root + path.sep` (or exact root). Every endpoint calls it, so traversal is structurally impossible.
3. **Lazy, one-level tree** — `buildTree(abs, rel, true)` returns only direct children; the `lazy: true` flag on dirs tells the client that children load on demand. Keeps payloads small for large repos.
4. **Ignore-listing at listing time** — `ignored()` filters dotfiles, VCS/build dirs, terraform state; applied in `buildTree` so hidden content never reaches the wire.
5. **Size caps** — 2 MB read cap, 10 MB write cap, checked before reading/writing; oversized PUT destroys the request stream.
6. **State is server-side, path-keyed, global** — single JSON blob at `/tmp/…-state.json`, not scoped by root folder or port; last-writer-wins.
7. **Sync FS calls in request handlers** — `buildTree`/`safePath` use `readdirSync`/`statSync`; acceptable for a local single-user tool.

## Client design decisions (as built)

1. **State model**
   - `curPath` — current directory being viewed (`''` = root)
   - `current` — currently open file path or `null`
   - `dirty` — unsaved-changes flag driving confirm dialogs and `beforeunload`
   - `loadedDirs` — `{dirPath: boolean}` expansion cache used by lazy loading
   - `renderTimer` — 150 ms debounce between editor input and preview render
2. **Tree rendering** — native `<details>/<summary>` elements; the `toggle` event drives lazy load (`expandDir`) and icon swap; collapse clears the `loadedDirs` cache entry so re-expand refetches. Files are plain `div.file` rows with `data-path`.
3. **Breadcrumb contract** — `renderCrumb(p)` renders root segment labeled `Root` (click → `openDir('')`), then one segment per path component with a click handler `openDir(acc)` for the accumulated prefix; the last segment carries the `active` styling. Empty `p` renders root-only.
4. **Navigation entry points** (all funnel into `openDir`/`openFile`):
   - tree summary toggle → expand/collapse
   - tree file click → `openFile`
   - breadcrumb segment → `openDir(prefix)`
   - `←` up button → `openDir(parent)` (root when no `/`)
   - path input Enter or **Go** → `goToPath()`
   - invalid path → `fallbackToCurrent(badPath)`
5. **Invalid-path fallback design** — on not-found: set status, fetch the current folder's listing, render the first markdown child if any, and always finish with `openDir(curPath)` so the header and tree reflect the current folder.
6. **Editor safety** — binary extensions never reach the editor (`BINARY_EXT` guard in `openFile` and state restore); unsaved edits confirmed on file switch and `beforeunload`.
7. **Render pipeline** — markdown → marked + mermaid swap; other text → `<pre><code class="language-X">` + highlight.js; drawio → viewer container; binary → note div. Highlighting loop runs after every branch (redundant double-loop is benign).
8. **Persistence of UI state** — `saveUiState()` PUTs `{file: current, expanded: open summaries}` on every `openFile`; restored synchronously in `initTree()`.

## Root location default & display

- **Server default**: root = `process.cwd()` when no folder arg is passed (the directory where markdown-explorer is opened), matching macOS Finder / Windows Explorer opening at the opened location.
- **start.sh default**: `ROOT="${MARKDOWN_EXPLORER_ROOT:-$PWD}"` — defaults to the invocation directory unless `MARKDOWN_EXPLORER_ROOT` env var overrides it; passing a positional folder arg still wins (server-side).
- **Server API**: `/api/tree` response includes `root` — the absolute server root path — so the UI can show users which folder they're in.
- **UI**: tree root-label displays `data.root`; breadcrumb root segment (`Root`) carries `title` = absolute path for hover inspection.

## Known gaps (design debt)

- Toolbar `data-cmd` buttons are unimplemented stubs; `undoStack` is dead state.
- `render()` runs a duplicated highlight pass in all branches.
- `stateToRestore`, `fetchJSON`, `getState` are unused leftovers.
- No `test/` directory despite the `npm test` script.
- Server state file is global (`/tmp/markdown-explorer-state.json`), shared across roots/ports.
