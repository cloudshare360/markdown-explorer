# 04-detailed-design.md — Monaco Web Frontend Variant Detailed Design

Component/contract-level design.

## browser/main.ts

- `createMonacoEditor(container, value, language, readOnly)` → Monaco `editor.create()` with model.
- Wire: `onDidChangeModelContent` → `setDirty` + `setTimeout(render, 150)`.
- `Ctrl/Cmd+S` → `putFile(current, model.getValue())`.
- `beforeunload` → confirm if dirty.
- Init splitters (`#split-left`/`#split-right`), tree, editor, preview, toolbar, address.

## browser/editor.ts

- Expose `getValue()`, `setValue(value)`, `setReadOnly(bool)`, `focus()`.
- `onDidChangeModelContent` callback prop.

## browser/tree.ts

- `renderTree(container, path)` → fetch children, render `<details>`/`<summary>` + `.file` rows.
- Lazy: on expand, `fetchTree(path)`, mark loaded.
- Rows: shared base padding, `.indent` nesting.
- `markActive(path)` → highlight active row.

## browser/preview.ts

- `render(content, path)`:
  - image → `` via rawUrl
  - binaryFile → note div
  - markdown → `marked.parse` + `handleMermaid()`
  - drawio → `GraphViewer.processElements()` on `.mxgraph[data-mxgraph]`
  - binary ext → note
  - else code block + `hljs.highlightElement` (skip if `chunkedFile`)
- `handleMermaid()`: replace `pre code.language-mermaid` with `.mermaid` div, `mermaid.run()`.

## browser/worker.ts

- `self.onmessage` → handle `{ type: 'list', path }` or `{ type: 'search', path, query }`
- Perform background fetch/file ops, `postMessage(result)`.

## common/api.ts

- `fetchTree(path)` → GET `/api/tree?path=`
- `fetchFile(path)` → GET `/api/file?path=`
- `fetchChunk(path, offset, limit)` → GET `/api/file?path=&offset=&limit=`
- `putFile(path, content)` → PUT `/api/file?path=` (text/plain)
- `rawUrl(path)` → `/api/raw?path=`
- `loadState()` / `saveState(state)` → GET/PUT `/api/state`

## Error/status matrix

- 403 Forbidden path; 404 Not found; 413 File too large; 415 Binary not editable
- Status: "Editing (unsaved)", "Saved <time>", "Large file (N MB) — read-only, loaded N KB (scroll for more)"

## Model allocation

| Task | Model | Variant |
|---|---|---|
| Implementation | Solar Mini 4.5 | medium |
| Debug | Nemotron 3 Ultra | medium |
