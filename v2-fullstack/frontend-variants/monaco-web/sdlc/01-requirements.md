# 01-requirements.md — Monaco Web Frontend Variant (vscode.dev-style)

Reverse-engineered functional/UI requirements for the **Monaco Web frontend variant** of markdown-explorer, modeled on VS Code for the Web (vscode.dev) architecture. Consumes the shared API contract (`docs/URL-DESIGN.md`).

## Overview

Browser-based markdown explorer / editor built with **TypeScript + Monaco Editor** (the same editor core powering VS Code). No framework (React/Vue/Angular), no Electron — pure browser app with raw DOM + Monaco. Three-pane layout: file tree (left), Monaco editor (middle), live preview (right). State persisted to `/api/state`.

## Tech stack (vscode.dev-style)

| Layer | Technology | Role |
|---|---|---|
| Language | TypeScript | Core source, compiled to JS |
| Editor | Monaco Editor (npm) | Text editing core (file you're editing) — same as VS Code |
| DOM/UI | Vanilla TS + raw DOM | Workbench shell (tree, toolbar, panes, splitters) — no React/Vue |
| Markdown | marked (CDN/npm) | Markdown → HTML preview |
| Syntax highlight | highlight.js + Monaco languages | Code block highlighting |
| Diagrams | mermaid + draw.io viewer | Mermaid + draw.io rendering |
| Build | TypeScript compiler (tsc) | Compile `src/` → `dist/` |
| Background | Web Worker | File watch/search tasks off main thread |
| Styling | CSS (inline `<style>`) | 3-pane layout, no CSS build step |

## Architecture (VS Code `common`/`browser` split)

```
src/
├── common/           # environment-agnostic: api, state, logic, constants
│   ├── api.ts        # fetch wrappers to /api/* endpoints
│   ├── state.ts      # central state object
│   ├── logic.ts      # extOf, isMarkdown, isImage, formatSize, escapeHtml
│   └── constants.ts  # CHUNK_SIZE, EXT_LANG, BINARY_EXT, MAX_READ
├── browser/          # browser-only: DOM, Monaco, workers
│   ├── main.ts       # entry: wire up panes, init Monaco, splitters
│   ├── tree.ts       # lazy file tree DOM
│   ├── editor.ts     # Monaco editor wrapper
│   ├── preview.ts    # marked + mermaid + draw.io preview
│   ├── toolbar.ts    # markdown insertion buttons
│   ├── address.ts    # path input, breadcrumb, up button
│   ├── splitter.ts   # col-resize
│   └── worker.ts     # Web Worker for background tasks
index.html            # entry: loads dist/bundle.js + Monaco CSS
tsconfig.json
```

## Running & configuration

- `tsc` → compiles `src/` to `dist/`
- Serve `dist/` + `node_modules/monaco-editor/min/` on any static server (or the Express backend variant serving static)
- `API_BASE` points to backend (default `http://localhost:8088`)
- Backend: any variant implementing `docs/URL-DESIGN.md`

## UI requirements

### Layout (raw DOM, 3-pane grid)
- Tree (fixed 280px, min 120px) | Monaco editor | Preview. Splitters resize; double-click reset.
- Header: title, up button, path input, go button, breadcrumb nav, status, save.

### Editor (Monaco, replacing textarea)
- Monaco `editor.create()` with `model` for the file content.
- `onDidChangeModelContent` → set dirty + debounced 150ms `render()`.
- Ctrl/Cmd+S saves via `putFile`.
- `beforeunload` confirm when dirty.
- Read-only mode for chunked/binary/image files.

### Preview
- `marked.parse` for markdown; `hljs.highlightElement` for non-chunked code blocks (skipped when `chunkedFile`).
- `language-mermaid` → mermaid; `drawio` → draw.io viewer via `GraphViewer.processElements()`.
- Binary → note div; images → `` via `/api/raw`.

### Tree
- Lazy one-level expand; shared base padding + `.indent` nesting; `markActive`.

### Large files (>2 MB)
- Opened read-only in paged mode; first 64 KB chunk; scroll near bottom loads next; skip `hljs` for chunked.

## State & maps

- `current`, `dirty`, `chunkedFile`, `binaryFile`, `CHUNK_SIZE=65536`, `renderTimer`, `loadedDirs`, `curPath`, `rootPath`, `treeBase`.
- `EXT_ICON`, `EXT_LANG`, `BINARY_EXT` (`txt: null`).

## Non-functional requirements

- No framework; no Electron; browser-only.
- Path traversal outside root rejected (403).
- Binary files never editable; images via `/api/raw` read-only.
- Large files paged read-only.
- Editor input debounced 150ms.
- Web Worker for background file/search tasks (off main thread).

## Model allocation (Kilo free tier)

| Task | Model | Variant |
|---|---|---|
| Monaco + TS implementation | Solar Mini 4.5 | medium |
| Debug / root cause | Nemotron 3 Ultra | medium |
| Architecture / contract alignment | INTELLECT-4 | high |
| Web Worker / background | Solar Mini 4.5 | low |
