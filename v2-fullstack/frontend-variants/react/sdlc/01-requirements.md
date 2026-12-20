# 01-requirements.md — React Frontend Variant

Reverse-engineered functional/UI requirements for the **React frontend variant** of markdown-explorer. Consumes the shared API contract (`docs/URL-DESIGN.md`) served by any compatible backend (Express, Fastify, NestJS, or v2-fullstack reference).

## Overview

Browser-based markdown explorer / editor SPA built with **React** (vanilla React + ReactDOM via CDN, no build step). Three-pane layout: file tree (left), toolbar + textarea editor (middle), live preview (right). State persisted to `/api/state`.

## Running & configuration

- Serve static files from `frontend-variants/react/` on any static server (or `npx serve`).
- Point the React app at a running backend via `API_BASE` (default `http://localhost:8088`).
- Backend: any variant implementing `docs/URL-DESIGN.md` (Express, Fastify, NestJS, or v2-fullstack reference).

## UI requirements

### Layout & components (`React`)

- 3-pane grid: tree (fixed 280px, min 120px) | toolbar + editor | preview. Splitters resize tree pane; double-click resets.
- Header: title, `#btn-up` (←), path input, path-go button, breadcrumb nav, status, save button.
- Editor: `<textarea>`; `onInput` → debounced 150ms `render()`; `dirty` flag; Ctrl/Cmd+S saves; `beforeunload` confirm when dirty.
- Preview: `marked.parse` for markdown; `hljs.highlightElement` for non-chunked code blocks (skipped when `chunkedFile`); `language-mermaid` → mermaid; `drawio` → draw.io viewer via `GraphViewer.processElements()`; binary → note div; images → `` via `/api/raw`.
- Tree rows share base padding; nesting via `.indent` only. Lazy loading one level per expand; dirs marked `lazy`.
- Large text files (>2 MB): opened read-only in paged mode; first 64 KB chunk loads, scrolling near bottom loads next chunk; `hljs.highlightElement` skipped for chunked files.

### State & maps

- `current`, `dirty`, `chunkedFile` (`{ path, nextOffset, size, eof, loading }` or null), `binaryFile`, `CHUNK_SIZE = 65536`, `renderTimer`, `loadedDirs`, `curPath`, `rootPath`, `treeBase`.
- `EXT_ICON`, `EXT_LANG`, `FOLDER_OPEN`/`FOLDER_CLOSED`/`FILE_ICON`, `BINARY_EXT` (`txt: null`).
- Helpers: `extOf`, `isMarkdown`, `isImage`, `displayPath`, `normalizeRel`, `formatSize`, `escapeHtml`.

### API calls (`frontend/js/api.js` equivalents as React hooks/services)

- `fetchTree(path)` → GET `/api/tree?path=`
- `fetchFile(path)` → GET `/api/file?path=`
- `fetchChunk(path, offset, limit)` → GET `/api/file?path=&offset=&limit=`
- `putFile(path, content)` → PUT `/api/file?path=` (text/plain)
- `rawUrl(path)` → `/api/raw?path=`
- `loadState()` / `saveState(state)` → GET/PUT `/api/state`

## Non-functional requirements

- No build step (CDN React + @babel/standalone JSX transform in browser).
- Path traversal outside root rejected (403).
- Binary files never loaded into editor as editable text (read-only message; images render via `/api/raw`).
- Large files (>2 MB) paged read-only (first 64 KB, scroll loads next) to avoid blocking.
- Editor input debounced 150ms before preview re-render.

## Model allocation (Kilo free tier)

| Task | Model | Variant |
|---|---|---|
| Component implementation | Solar Mini 4.5 | medium |
| Debug / root cause | Nemotron 3 Ultra | medium / high |
| Architecture / contract alignment | INTELLECT-4 | high |
