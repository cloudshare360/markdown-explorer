# 03-design.md — Monaco Web Frontend Variant Design

High-level design of the Monaco Web variant. TypeScript + Monaco Editor + raw DOM workbench + Web Worker.

## Module map

```
index.html  → loads dist/bundle.js + monaco-editor/min css
dist/bundle.js (tsc output of src/)
├── common/api.ts        fetch wrappers
├── common/state.ts      central state
├── common/logic.ts      pure helpers
├── common/constants.ts  constants
├── browser/main.ts      entry, Monaco init, wiring
├── browser/tree.ts      lazy file tree
├── browser/editor.ts    Monaco editor wrapper
├── browser/preview.ts   marked + mermaid + draw.io
├── browser/toolbar.ts   markdown insertion
├── browser/address.ts   path nav
├── browser/splitter.ts  col-resize
└── browser/worker.ts    Web Worker background tasks
```

## Design decisions

1. **Monaco Editor as the editor core** — same engine as VS Code; provides model, cursor, selection, read-only, multiple cursors.
2. **TypeScript + tsc** — compile-time type safety, no framework runtime.
3. **Raw DOM workbench** — tree/toolbar/panes built with `document.createElement`, styled via CSS; no React/Vue virtual DOM overhead.
4. **Web Worker** — background file/search tasks off the main thread; communicates via `postMessage`.
5. **VS Code layering** — `common/` (env-agnostic) + `browser/` (DOM/Monaco/Web APIs).
6. **Shared API contract** — same `docs/URL-DESIGN.md` endpoints as all variants.

## Data flow (request)

```
client → browser/main.ts → common/api.ts → fetch → backend
  → safePath (403) → fs stat (404) → content logic → json (Cache-Control: no-store)
```

## Model allocation

| Task | Model | Variant |
|---|---|---|
| Component design | Solar Mini 4.5 | medium |
