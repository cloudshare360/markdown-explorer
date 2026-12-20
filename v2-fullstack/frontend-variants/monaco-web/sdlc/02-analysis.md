# 02-analysis.md — Monaco Web Frontend Variant Analysis

Analysis of the Monaco Web variant modules.

## Modules

### common/ (environment-agnostic)
- `api.ts` — `fetchTree`, `fetchFile`, `fetchChunk`, `putFile`, `rawUrl`, `loadState`, `saveState` (fetch wrappers to `/api/*`).
- `state.ts` — central state object (`current`, `dirty`, `chunkedFile`, `binaryFile`, etc.).
- `logic.ts` — `extOf`, `isMarkdown`, `isImage`, `displayPath`, `normalizeRel`, `formatSize`, `escapeHtml`.
- `constants.ts` — `CHUNK_SIZE`, `EXT_ICON`, `EXT_LANG`, `BINARY_EXT`, `MAX_READ`.

### browser/ (browser-only)
- `main.ts` — entry: create Monaco editor instance, wire panes, init splitters, register Ctrl+S / beforeunload.
- `tree.ts` — lazy file tree DOM (`<details>`/`<summary>` + `.file` rows), `fetchTree`, `markActive`.
- `editor.ts` — Monaco `editor.create()` wrapper, `onDidChangeModelContent` → dirty + debounce, read-only toggle, `getValue`/`setValue`.
- `preview.ts` — `marked.parse`, `hljs.highlightElement` (skip chunked), mermaid blocks, draw.io `GraphViewer.processElements()`, binary note, images.
- `toolbar.ts` — `data-cmd` buttons inserting markdown at cursor/selection (Monaco model edits).
- `address.ts` — path input, go button, breadcrumb nav, up button.
- `splitter.ts` — col-resize drag, double-click reset.
- `worker.ts` — Web Worker: background file listing/search tasks, posts results via `postMessage`.

## Data flow

```
User click → Tree → openFile(path) → common.api.fetchFile → backend /api/file
  → 413 → openChunked → fetchChunk (offset/limit) → Monaco model (read-only, skip hljs)
  → scroll near bottom → loadMoreChunk → append to model
Monaco edit → onDidChangeModelContent → debounce 150ms → Preview render()
Ctrl+S → putFile → backend PUT /api/file
State → GET/PUT /api/state
Worker → background tasks → postMessage → main thread
```

## Differences from v2-fullstack reference

- Monaco Editor replaces `<textarea>` (richer editing, cursor, selection, multiple cursors).
- TypeScript + `tsc` compile step (vs plain ES modules).
- Raw DOM workbench (vs no framework but DOM too — similar, but TS-typed).
- Web Worker for background tasks (new).
- No React/Vue/Angular — same "no framework" philosophy as reference.

## Model allocation

| Task | Model | Variant |
|---|---|---|
| Monaco + TS implementation | Solar Mini 4.5 | medium |
| Debug / root cause | Nemotron 3 Ultra | medium |
| Architecture / contract alignment | INTELLECT-4 | high |
