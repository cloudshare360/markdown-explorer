# 02-analysis.md — React Frontend Variant Analysis

Analysis of the React variant modules, derived from requirements and the shared API contract.

## Modules

### Bootstrap (`index.html`)
- Loads React, ReactDOM, @babel/standalone (JSX transform), marked, highlight.js, mermaid, draw.io viewer from CDN.
- `<div id="root">` mount point; `<script type="text/babel">` for React components.

### Components

- `App` — top-level: layout (tree | editor | preview), header wiring, splitter init, state providers.
- `Tree` — lazy folder expansion, `markActive`, `fetchTree` calls, renders `.file` / `.dir` rows with shared base padding + `.indent` nesting.
- `Editor` — textarea, `onInput` → setDirty + debounced 150ms render, Ctrl/Cmd+S, `beforeunload` confirm.
- `Preview` — `marked.parse`, `hljs.highlightElement` (skip when chunked), mermaid blocks, draw.io via `GraphViewer.processElements()`, binary note, images via `/api/raw`.
- `Toolbar` — `data-cmd` buttons inserting markdown at cursor/selection.
- `AddressBar` — path input, go button, breadcrumb nav, up button.
- `Splitter` — col-resize drag, double-click reset.

### Hooks / services (`api.js` equivalents)

- `useFetchTree(path)`, `useFetchFile(path)`, `useFetchChunk(path, offset, limit)`, `usePutFile(path, content)`, `useRawUrl(path)`, `useStateStore()` (GET/PUT `/api/state`).

### State

- `current`, `dirty`, `chunkedFile`, `binaryFile`, `CHUNK_SIZE=65536`, `renderTimer`, `loadedDirs`, `curPath`, `rootPath`, `treeBase`.
- `EXT_ICON`, `EXT_LANG`, `BINARY_EXT`, `isMarkdown`, `isImage`, `extOf`, `escapeHtml`, `formatSize`, `displayPath`.

## Data flow

```
User click → Tree → openFile(path) → fetchFile → backend /api/file
  → 413 → openChunked → fetchChunk (offset/limit) → Editor (read-only, skip hljs)
  → scroll near bottom → loadMoreChunk → append content
Editor input → debounce 150ms → Preview render()
Ctrl+S → putFile → backend PUT /api/file
State → GET/PUT /api/state
```

## Tests

- Unit: component rendering, API helpers, state transitions (Jest + React Testing Library via CDN or npm).
- E2E: Playwright against React frontend + Express backend pair.

## Model allocation

| Task | Model | Variant |
|---|---|---|
| Component implementation | Solar Mini 4.5 | medium |
| Debug / root cause | Nemotron 3 Ultra | medium |
